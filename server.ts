import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import multer from 'multer';
import mammoth from 'mammoth';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MAX_FILE_BYTES = 8 * 1024 * 1024; // 8 MB
const MODEL_NAME = 'gemini-4-hydrogen';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw Object.assign(
      new Error('Gemini API key is not configured on the server.'),
      { statusCode: 500 }
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function withRetry<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isTransient =
        msg.includes('503') ||
        msg.includes('500') ||
        msg.includes('UNAVAILABLE') ||
        msg.includes('ETIMEDOUT') ||
        msg.includes('ECONNRESET');
      if (!isTransient || attempt === maxRetries) {
        throw err;
      }
      await new Promise((resolve) => setTimeout(resolve, 600 * Math.pow(2, attempt)));
    }
  }
  throw lastError;
}

function parseApiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  const statusFromObj =
    typeof err === 'object' && err !== null && 'statusCode' in err
      ? Number((err as { statusCode?: number }).statusCode)
      : undefined;

  if (raw.includes('API_KEY_INVALID') || raw.includes('PERMISSION_DENIED')) {
    return {
      status: 403,
      message:
        'AI service authentication failed. Please verify the GEMINI_API_KEY secret in Settings > Secrets.',
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return {
      status: 429,
      message:
        'AI request rate limit reached. Please wait a moment and try again.',
    };
  }
  if (statusFromObj && statusFromObj >= 400 && statusFromObj < 600) {
    return { status: statusFromObj, message: raw };
  }
  return {
    status: 502,
    message: raw || 'Failed to complete AI analysis. Please try again.',
  };
}

function sanitizeInputText(input: unknown, maxLen: number): string {
  if (typeof input !== 'string') return '';
  return input.replace(/\u0000/g, '').trim().slice(0, maxLen);
}

function countAlphaNum(text: string): number {
  return text.replace(/[^a-zA-Z0-9]/g, '').length;
}

function safeParseJson<T>(rawText: string | undefined): T {
  if (!rawText || !rawText.trim()) {
    throw new Error('AI returned an empty response. Please retry.');
  }
  const trimmed = rawText.trim();
  const cleaned = trimmed
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    throw new Error('AI returned an invalid structured format. Please retry.');
  }
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_FILE_BYTES,
    files: 1,
  },
});

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, service: 'ResumeIQ API' });
  });

  // 1. Parse uploaded PDF or DOCX resume (with Gemini OCR fallback for scanned PDFs)
  app.post(
    '/api/parse-resume',
    upload.single('file'),
    async (req: Request, res: Response) => {
      try {
        const file = req.file;
        if (!file) {
          return res.status(400).json({
            error: 'No file uploaded. Please select a PDF or DOCX resume.',
          });
        }

        const ext = path.extname(file.originalname).toLowerCase();
        const isPdf =
          ext === '.pdf' || file.mimetype === 'application/pdf';
        const isDocx =
          ext === '.docx' ||
          file.mimetype ===
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

        if (!isPdf && !isDocx) {
          return res.status(400).json({
            error: 'Unsupported file format. Only PDF (.pdf) and Word (.docx) resumes are supported.',
          });
        }

        if (file.size === 0 || file.buffer.length === 0) {
          return res.status(400).json({
            error: 'The uploaded file is empty. Please upload a valid resume.',
          });
        }

        // Magic byte verification
        if (isPdf) {
          const header = file.buffer.subarray(0, 5).toString('ascii');
          if (!header.startsWith('%PDF-')) {
            return res.status(400).json({
              error: 'The uploaded file does not appear to be a valid PDF document.',
            });
          }
        }
        if (isDocx) {
          const sig = file.buffer.subarray(0, 2).toString('ascii');
          if (sig !== 'PK') {
            return res.status(400).json({
              error: 'The uploaded file does not appear to be a valid DOCX document.',
            });
          }
        }

        let extractedText = '';
        let pageCount = 1;
        let extractionMethod: 'pdf-text' | 'pdf-ocr' | 'docx' = isPdf ? 'pdf-text' : 'docx';

        if (isDocx) {
          const result = await mammoth.extractRawText({ buffer: file.buffer });
          extractedText = (result.value || '').trim();
        } else {
          try {
            const loadingTask = pdfjsLib.getDocument({
              data: new Uint8Array(file.buffer),
              verbosity: 0,
              disableFontFace: true,
              useSystemFonts: true,
            });
            const pdfDoc = await loadingTask.promise;
            pageCount = pdfDoc.numPages || 1;
            const pageTexts: string[] = [];
            for (let pageNum = 1; pageNum <= pageCount; pageNum++) {
              const page = await pdfDoc.getPage(pageNum);
              const content = await page.getTextContent();
              let pageStr = '';
              for (const item of content.items) {
                if ('str' in item) {
                  pageStr += item.str + (item.hasEOL ? '\n' : ' ');
                }
              }
              pageTexts.push(pageStr.trim());
            }
            extractedText = pageTexts.filter(Boolean).join('\n\n').trim();
          } catch {
            extractedText = '';
          }

          // Fallback to Gemini multimodal OCR if PDF appears scanned or image-based
          if (countAlphaNum(extractedText) < 60) {
            try {
              const ai = getGeminiClient();
              const ocrResponse = await withRetry(() =>
                ai.models.generateContent({
                  model: MODEL_NAME,
                  contents: {
                    parts: [
                      {
                        inlineData: {
                          mimeType: 'application/pdf',
                          data: file.buffer.toString('base64'),
                        },
                      },
                      {
                        text:
                          'Transcribe ONLY the exact readable text visible in this resume PDF. Preserve headings and bullet structure. Do NOT invent, guess, or add any text that is not visible. If the document is blank, illegible, or contains no readable resume text, respond with exactly: UNREADABLE_DOCUMENT',
                      },
                    ],
                  },
                  config: {
                    thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
                  },
                })
              );
              const ocrText = (ocrResponse.text || '').trim();
              if (ocrText && ocrText !== 'UNREADABLE_DOCUMENT') {
                extractedText = ocrText;
                extractionMethod = 'pdf-ocr';
              }
            } catch (ocrErr) {
              if (countAlphaNum(extractedText) < 60) {
                const parsedErr = parseApiError(ocrErr);
                return res.status(422).json({
                  error:
                    'No selectable text could be found in this PDF (it may be scanned or image-only), and OCR extraction could not complete: ' +
                    parsedErr.message,
                });
              }
            }
          }
        }

        if (countAlphaNum(extractedText) < 50) {
          return res.status(422).json({
            error:
              'Could not extract meaningful resume text from this file. If it is a scanned PDF or image-based export, please upload a text-selectable PDF or DOCX document.',
          });
        }

        const normalized = extractedText.replace(/\r\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
        const words = normalized.split(/\s+/).filter(Boolean).length;

        return res.json({
          text: normalized.slice(0, 60000),
          pageCount,
          extractionMethod,
          wordCount: words,
          charCount: normalized.length,
        });
      } catch (err) {
        const { status, message } = parseApiError(err);
        return res.status(status).json({ error: message });
      }
    }
  );

  // 2. Comprehensive AI Resume Analysis + Explainable ATS Evaluation
  app.post('/api/analyze-resume', async (req: Request, res: Response) => {
    try {
      const resumeText = sanitizeInputText(req.body?.resumeText, 60000);
      const fileName = sanitizeInputText(req.body?.fileName, 200) || 'resume';
      if (countAlphaNum(resumeText) < 50) {
        return res.status(400).json({
          error: 'Resume content is empty or too short to analyze accurately.',
        });
      }

      const ai = getGeminiClient();
      const response = await withRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: `Analyze the following resume extracted from "${fileName}". Extract only facts directly present in the text and compute a transparent, explainable ATS compatibility evaluation.\n\nRESUME TEXT:\n${resumeText}`,
          config: {
            systemInstruction:
              'You are an expert technical recruiter, career strategist, and ATS specialist. STRICT GROUNDING RULE: Base every extracted field, skill, experience, project, and critique strictly on the provided resume text. NEVER invent qualifications, skills, metrics, companies, degrees, or achievements that are not in the text. If a section or contact detail is missing from the resume, return an empty string or empty array and note it under missingInformation. Evaluate all 8 required areas: (1) Resume structure, (2) Grammar and spelling, (3) Professional language, (4) Skills presentation, (5) Experience descriptions, (6) Project descriptions, (7) Formatting and readability, (8) Missing or incomplete sections. For ATS scoring, evaluate 8 categories summing clearly or weighted to 100: Resume Structure (max 15), Standard Section Headings (max 10), Keyword Relevance (max 15), Skills Alignment (max 15), Readability & Clarity (max 15), Contact Information (max 10), Formatting Compatibility (max 10), Education & Experience Completeness (max 10). The overallScore must equal the sum of the category scores (0-100). Always state in the disclaimer that this score is an explainable heuristic estimate and not an official score from any specific ATS platform.',
            responseMimeType: 'application/json',
            thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                candidateName: { type: Type.STRING },
                contactDetails: {
                  type: Type.OBJECT,
                  properties: {
                    email: { type: Type.STRING },
                    phone: { type: Type.STRING },
                    location: { type: Type.STRING },
                    linkedin: { type: Type.STRING },
                    githubOrPortfolio: { type: Type.STRING },
                  },
                  required: ['email', 'phone', 'location', 'linkedin', 'githubOrPortfolio'],
                },
                professionalSummary: { type: Type.STRING },
                education: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      institution: { type: Type.STRING },
                      degree: { type: Type.STRING },
                      field: { type: Type.STRING },
                      duration: { type: Type.STRING },
                      gpaOrGrade: { type: Type.STRING },
                    },
                    required: ['institution', 'degree', 'field', 'duration', 'gpaOrGrade'],
                  },
                },
                technicalSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
                softSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
                workExperience: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      role: { type: Type.STRING },
                      company: { type: Type.STRING },
                      duration: { type: Type.STRING },
                      location: { type: Type.STRING },
                      highlights: { type: Type.ARRAY, items: { type: Type.STRING } },
                    },
                    required: ['role', 'company', 'duration', 'location', 'highlights'],
                  },
                },
                internships: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      role: { type: Type.STRING },
                      company: { type: Type.STRING },
                      duration: { type: Type.STRING },
                      location: { type: Type.STRING },
                      highlights: { type: Type.ARRAY, items: { type: Type.STRING } },
                    },
                    required: ['role', 'company', 'duration', 'location', 'highlights'],
                  },
                },
                projects: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      name: { type: Type.STRING },
                      technologies: { type: Type.ARRAY, items: { type: Type.STRING } },
                      duration: { type: Type.STRING },
                      highlights: { type: Type.ARRAY, items: { type: Type.STRING } },
                    },
                    required: ['name', 'technologies', 'duration', 'highlights'],
                  },
                },
                certifications: { type: Type.ARRAY, items: { type: Type.STRING } },
                achievements: { type: Type.ARRAY, items: { type: Type.STRING } },
                areaEvaluations: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      area: { type: Type.STRING },
                      score: { type: Type.INTEGER },
                      status: { type: Type.STRING, enum: ['Strong', 'Needs Polish', 'Critical Gap'] },
                      findings: { type: Type.STRING },
                    },
                    required: ['area', 'score', 'status', 'findings'],
                  },
                },
                strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
                weaknesses: { type: Type.ARRAY, items: { type: Type.STRING } },
                missingInformation: { type: Type.ARRAY, items: { type: Type.STRING } },
                improvementRecommendations: { type: Type.ARRAY, items: { type: Type.STRING } },
                actionableSuggestions: { type: Type.ARRAY, items: { type: Type.STRING } },
                atsEvaluation: {
                  type: Type.OBJECT,
                  properties: {
                    overallScore: { type: Type.INTEGER },
                    disclaimer: { type: Type.STRING },
                    categories: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.OBJECT,
                        properties: {
                          category: { type: Type.STRING },
                          score: { type: Type.INTEGER },
                          maxScore: { type: Type.INTEGER },
                          explanation: { type: Type.STRING },
                        },
                        required: ['category', 'score', 'maxScore', 'explanation'],
                      },
                    },
                    strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
                    issues: { type: Type.ARRAY, items: { type: Type.STRING } },
                    suggestions: { type: Type.ARRAY, items: { type: Type.STRING } },
                  },
                  required: ['overallScore', 'disclaimer', 'categories', 'strengths', 'issues', 'suggestions'],
                },
              },
              required: [
                'candidateName',
                'contactDetails',
                'professionalSummary',
                'education',
                'technicalSkills',
                'softSkills',
                'workExperience',
                'internships',
                'projects',
                'certifications',
                'achievements',
                'areaEvaluations',
                'strengths',
                'weaknesses',
                'missingInformation',
                'improvementRecommendations',
                'actionableSuggestions',
                'atsEvaluation',
              ],
            },
          },
        })
      );

      const payload = safeParseJson(response.text);
      return res.json(payload);
    } catch (err) {
      const { status, message } = parseApiError(err);
      return res.status(status).json({ error: message });
    }
  });

  // 3. Job Description Matching
  app.post('/api/job-match', async (req: Request, res: Response) => {
    try {
      const resumeText = sanitizeInputText(req.body?.resumeText, 60000);
      const jobDescription = sanitizeInputText(req.body?.jobDescription, 25000);
      if (countAlphaNum(resumeText) < 50) {
        return res.status(400).json({ error: 'Valid resume content is required.' });
      }
      if (countAlphaNum(jobDescription) < 30) {
        return res.status(400).json({ error: 'Please provide a complete job description to compare.' });
      }

      const ai = getGeminiClient();
      const response = await withRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: `Compare the candidate's resume against the target job description.\n\nRESUME:\n${resumeText}\n\nJOB DESCRIPTION:\n${jobDescription}`,
          config: {
            systemInstruction:
              'You are an objective hiring calibration analyst. Compare the resume strictly against the job description. NEVER suggest adding skills, tools, or experience the candidate does not actually possess. Only recommend highlighting existing truthful experience, reframing transferable projects, or upskilling before applying for missing requirements.',
            responseMimeType: 'application/json',
            thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                jobTitle: { type: Type.STRING },
                compatibilityScore: { type: Type.INTEGER },
                matchingTechnicalSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
                missingTechnicalSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
                matchingSoftSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
                missingSoftSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
                relevantExperience: { type: Type.ARRAY, items: { type: Type.STRING } },
                relevantProjects: { type: Type.ARRAY, items: { type: Type.STRING } },
                keywordsFound: { type: Type.ARRAY, items: { type: Type.STRING } },
                keywordsMissing: { type: Type.ARRAY, items: { type: Type.STRING } },
                alignmentSuggestions: { type: Type.ARRAY, items: { type: Type.STRING } },
                skillComparison: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      skill: { type: Type.STRING },
                      category: { type: Type.STRING, enum: ['Technical', 'Soft', 'Domain'] },
                      requiredImportance: { type: Type.STRING, enum: ['Must Have', 'Preferred'] },
                      candidateStatus: { type: Type.STRING, enum: ['Matched', 'Partial', 'Missing'] },
                      evidenceInResume: { type: Type.STRING },
                    },
                    required: ['skill', 'category', 'requiredImportance', 'candidateStatus', 'evidenceInResume'],
                  },
                },
              },
              required: [
                'jobTitle',
                'compatibilityScore',
                'matchingTechnicalSkills',
                'missingTechnicalSkills',
                'matchingSoftSkills',
                'missingSoftSkills',
                'relevantExperience',
                'relevantProjects',
                'keywordsFound',
                'keywordsMissing',
                'alignmentSuggestions',
                'skillComparison',
              ],
            },
          },
        })
      );

      return res.json(safeParseJson(response.text));
    } catch (err) {
      const { status, message } = parseApiError(err);
      return res.status(status).json({ error: message });
    }
  });

  // 4. AI Resume Section Improvement
  app.post('/api/improve-section', async (req: Request, res: Response) => {
    try {
      const resumeText = sanitizeInputText(req.body?.resumeText, 60000);
      const sectionType = sanitizeInputText(req.body?.sectionType, 100);
      const originalContent = sanitizeInputText(req.body?.originalContent, 15000);
      const targetRole = sanitizeInputText(req.body?.targetRole, 120);

      if (!sectionType || countAlphaNum(originalContent) < 10) {
        return res.status(400).json({
          error: 'Please provide section text with enough detail to improve.',
        });
      }

      const ai = getGeminiClient();
      const response = await withRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: `Improve the "${sectionType}" section of this resume${targetRole ? ` for a target role of ${targetRole}` : ''}.\n\nORIGINAL SECTION CONTENT:\n${originalContent}\n\nFULL RESUME CONTEXT (for factual grounding only):\n${resumeText.slice(0, 15000)}`,
          config: {
            systemInstruction:
              'You are an executive resume writer. Rewrite the provided section using strong action verbs, crisp ATS-friendly phrasing, and clear structure. STRICT ANTI-FABRICATION RULE: NEVER invent metrics, percentages, dollar figures, team sizes, awards, dates, or responsibilities not present in the original content or resume context. If measurable impact is missing, keep language truthful and suggest where the candidate could add their own real metrics.',
            responseMimeType: 'application/json',
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                improvedContent: { type: Type.STRING },
                explanation: { type: Type.STRING },
                keyChanges: { type: Type.ARRAY, items: { type: Type.STRING } },
              },
              required: ['improvedContent', 'explanation', 'keyChanges'],
            },
          },
        })
      );

      return res.json(safeParseJson(response.text));
    } catch (err) {
      const { status, message } = parseApiError(err);
      return res.status(status).json({ error: message });
    }
  });

  // 5. Skill Gap Analysis
  app.post('/api/skill-gap', async (req: Request, res: Response) => {
    try {
      const resumeText = sanitizeInputText(req.body?.resumeText, 60000);
      const jobDescription = sanitizeInputText(req.body?.jobDescription, 25000);
      if (countAlphaNum(resumeText) < 50 || countAlphaNum(jobDescription) < 30) {
        return res.status(400).json({
          error: 'Both a resume and a job description are required for skill gap analysis.',
        });
      }

      const ai = getGeminiClient();
      const response = await withRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: `Perform a structured skill gap analysis comparing the resume to the job description.\n\nRESUME:\n${resumeText}\n\nJOB DESCRIPTION:\n${jobDescription}`,
          config: {
            systemInstruction:
              'Analyze the gap between the candidate skills in the resume and the job description requirements. Only classify a learning priority as Beginner, Intermediate, or Advanced when the evidence in the job description and resume clearly supports that tier; otherwise use "Unclassified". Recommend real, well-known learning pathways (official documentation, recognized courses, hands-on project ideas) without fabricating fake URLs.',
            responseMimeType: 'application/json',
            thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                existingSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
                missingSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
                skillsNeedingImprovement: { type: Type.ARRAY, items: { type: Type.STRING } },
                learningPriorities: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      skill: { type: Type.STRING },
                      level: {
                        type: Type.STRING,
                        enum: ['Beginner', 'Intermediate', 'Advanced', 'Unclassified'],
                      },
                      rationale: { type: Type.STRING },
                      estimatedFocus: { type: Type.STRING },
                    },
                    required: ['skill', 'level', 'rationale', 'estimatedFocus'],
                  },
                },
                recommendedResources: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      skill: { type: Type.STRING },
                      resourceTitle: { type: Type.STRING },
                      resourceType: { type: Type.STRING },
                      description: { type: Type.STRING },
                    },
                    required: ['skill', 'resourceTitle', 'resourceType', 'description'],
                  },
                },
              },
              required: [
                'existingSkills',
                'missingSkills',
                'skillsNeedingImprovement',
                'learningPriorities',
                'recommendedResources',
              ],
            },
          },
        })
      );

      return res.json(safeParseJson(response.text));
    } catch (err) {
      const { status, message } = parseApiError(err);
      return res.status(status).json({ error: message });
    }
  });

  // 6. Interview Preparation Question Generation
  app.post('/api/interview-prep', async (req: Request, res: Response) => {
    try {
      const resumeText = sanitizeInputText(req.body?.resumeText, 60000);
      const jobDescription = sanitizeInputText(req.body?.jobDescription, 25000);
      if (countAlphaNum(resumeText) < 50) {
        return res.status(400).json({ error: 'Valid resume content is required.' });
      }

      const ai = getGeminiClient();
      const response = await withRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: `Generate tailored interview preparation questions grounded in the candidate's resume${jobDescription ? ' and target job description' : ''}.\n\nRESUME:\n${resumeText}${jobDescription ? `\n\nTARGET JOB DESCRIPTION:\n${jobDescription}` : ''}`,
          config: {
            systemInstruction:
              'Generate 10 tailored interview questions covering all 4 categories: Technical (3), HR (2), Project (3), and Skill (2). Ground every question, contextFromResume, and suggestedAnswer strictly in the candidate resume and optional job description. Never invent projects or roles.',
            responseMimeType: 'application/json',
            thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                questions: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      id: { type: Type.STRING },
                      category: { type: Type.STRING, enum: ['Technical', 'HR', 'Project', 'Skill'] },
                      question: { type: Type.STRING },
                      contextFromResume: { type: Type.STRING },
                      suggestedAnswer: { type: Type.STRING },
                      explanation: { type: Type.STRING },
                    },
                    required: ['id', 'category', 'question', 'contextFromResume', 'suggestedAnswer', 'explanation'],
                  },
                },
              },
              required: ['questions'],
            },
          },
        })
      );

      return res.json(safeParseJson(response.text));
    } catch (err) {
      const { status, message } = parseApiError(err);
      return res.status(status).json({ error: message });
    }
  });

  // 7. Practice Interview Answer Feedback
  app.post('/api/interview-feedback', async (req: Request, res: Response) => {
    try {
      const question = sanitizeInputText(req.body?.question, 1000);
      const userAnswer = sanitizeInputText(req.body?.userAnswer, 8000);
      const resumeText = sanitizeInputText(req.body?.resumeText, 30000);
      const jobDescription = sanitizeInputText(req.body?.jobDescription, 15000);

      if (!question || countAlphaNum(userAnswer) < 10) {
        return res.status(400).json({
          error: 'Please enter a practice answer before requesting feedback.',
        });
      }

      const ai = getGeminiClient();
      const response = await withRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: `Evaluate this practice interview answer.\n\nQUESTION: ${question}\nCANDIDATE ANSWER: ${userAnswer}\n\nRESUME CONTEXT:\n${resumeText}${jobDescription ? `\n\nJOB DESCRIPTION:\n${jobDescription}` : ''}`,
          config: {
            systemInstruction:
              'You are a constructive interview coach. Evaluate the candidate answer for clarity (0-100) and relevance (0-100). Highlight genuine strengths, concrete improvements, and provide a refined example answer grounded strictly in facts from the candidate resume and answer.',
            responseMimeType: 'application/json',
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                clarityScore: { type: Type.INTEGER },
                relevanceScore: { type: Type.INTEGER },
                strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
                improvements: { type: Type.ARRAY, items: { type: Type.STRING } },
                constructiveFeedback: { type: Type.STRING },
                refinedExampleAnswer: { type: Type.STRING },
              },
              required: [
                'clarityScore',
                'relevanceScore',
                'strengths',
                'improvements',
                'constructiveFeedback',
                'refinedExampleAnswer',
              ],
            },
          },
        })
      );

      return res.json(safeParseJson(response.text));
    } catch (err) {
      const { status, message } = parseApiError(err);
      return res.status(status).json({ error: message });
    }
  });

  // 8. Career Role Recommendations
  app.post('/api/career-recommendations', async (req: Request, res: Response) => {
    try {
      const resumeText = sanitizeInputText(req.body?.resumeText, 60000);
      if (countAlphaNum(resumeText) < 50) {
        return res.status(400).json({ error: 'Valid resume content is required.' });
      }

      const ai = getGeminiClient();
      const response = await withRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: `Based strictly on the candidate's education, skills, projects, and experience below, recommend 5 suitable career roles.\n\nRESUME:\n${resumeText}`,
          config: {
            systemInstruction:
              'You are a thoughtful career advisor. Recommend 5 realistic career roles based solely on the candidate resume. Never claim the candidate is guaranteed to qualify for or receive any job; include an explicit disclaimer noting these are exploratory role alignments based on current resume evidence.',
            responseMimeType: 'application/json',
            thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                disclaimer: { type: Type.STRING },
                roles: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      jobTitle: { type: Type.STRING },
                      fitLevel: {
                        type: Type.STRING,
                        enum: ['Strong Alignment', 'Growing Fit', 'Stretch Opportunity'],
                      },
                      whyItMatches: { type: Type.STRING },
                      relevantSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
                      skillsToDevelop: { type: Type.ARRAY, items: { type: Type.STRING } },
                      suggestedNextSteps: { type: Type.ARRAY, items: { type: Type.STRING } },
                    },
                    required: [
                      'jobTitle',
                      'fitLevel',
                      'whyItMatches',
                      'relevantSkills',
                      'skillsToDevelop',
                      'suggestedNextSteps',
                    ],
                  },
                },
              },
              required: ['disclaimer', 'roles'],
            },
          },
        })
      );

      return res.json(safeParseJson(response.text));
    } catch (err) {
      const { status, message } = parseApiError(err);
      return res.status(status).json({ error: message });
    }
  });

  // Multer file-size error handler
  app.use((err: unknown, _req: Request, res: Response, next: NextFunction) => {
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(413).json({
          error: 'File exceeds the 8 MB maximum size limit. Please upload a smaller resume.',
        });
      }
      return res.status(400).json({ error: err.message });
    }
    return next(err);
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexPath = path.join(distDir, 'index.html');
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ResumeIQ server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start ResumeIQ server:', err);
  process.exit(1);
});
