import 'dotenv/config';
import express, { type Express, type NextFunction, type Request, type Response } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { extractDocxText, extractPdfText } from './src/lib/documentParsing.ts';
import { analyzeResumeLocally, analyzeSkillGapLocally, evaluateInterviewLocally, improveSectionLocally, matchJobLocally, prepareInterviewLocally, recommendCareersLocally } from './src/lib/localAnalysis.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MAX_FILE_BYTES = 8 * 1024 * 1024; // 8 MB
function parseApiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  const statusFromObj =
    typeof err === 'object' && err !== null && 'statusCode' in err
      ? Number((err as { statusCode?: number }).statusCode)
      : undefined;

  if (statusFromObj && statusFromObj >= 400 && statusFromObj < 600) {
    return { status: statusFromObj, message: raw };
  }
  return {
    status: 502,
    message: raw || 'The request could not be completed. Please try again.',
  };
}

function sanitizeInputText(input: unknown, maxLen: number): string {
  if (typeof input !== 'string') return '';
  return input.replace(/\u0000/g, '').trim().slice(0, maxLen);
}

function countAlphaNum(text: string): number {
  return text.replace(/[^a-zA-Z0-9]/g, '').length;
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_FILE_BYTES,
    files: 1,
  },
});

export async function createApp(options: { withFrontend?: boolean } = {}): Promise<Express> {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, service: 'ResumeIQ API' });
  });

  // 1. Parse uploaded PDF or DOCX resume. Scanned PDFs receive an explicit local-only error.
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
        const extractionMethod: 'pdf-text' | 'docx' = isPdf ? 'pdf-text' : 'docx';

        if (isPdf) {
          let pdfParseFailed = false;
          try {
            const parsed = await extractPdfText(new Uint8Array(file.buffer));
            extractedText = parsed.text;
            pageCount = parsed.pageCount;
          } catch {
            pdfParseFailed = true;
          }
          if (pdfParseFailed) {
            return res.status(400).json({ error: 'The uploaded file has a PDF signature but could not be parsed as a valid PDF document.' });
          }

          // Scanned PDFs need local OCR; fail clearly when no selectable text exists.
          if (countAlphaNum(extractedText) < 60) {
            return res.status(422).json({
              error: 'This PDF appears to be scanned or image-only. Local OCR is not available in this build; please upload a text-selectable PDF or DOCX.',
            });
          }
        } else {
          try {
            const parsed = await extractDocxText(new Uint8Array(file.buffer));
            extractedText = parsed.text;
          } catch {
            return res.status(400).json({ error: 'The uploaded file has a DOCX signature but could not be parsed as a valid Word document.' });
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

  // Local, deterministic alternatives. No external model or API key is required.
  app.post('/api/analyze-resume', (req: Request, res: Response) => {
    const resumeText = sanitizeInputText(req.body?.resumeText, 60000);
    if (countAlphaNum(resumeText) < 50) return res.status(400).json({ error: 'Resume content is empty or too short to analyze accurately.' });
    return res.json(analyzeResumeLocally(resumeText));
  });

  app.post('/api/job-match', (req: Request, res: Response) => {
    const resumeText = sanitizeInputText(req.body?.resumeText, 60000);
    const jobDescription = sanitizeInputText(req.body?.jobDescription, 25000);
    if (countAlphaNum(resumeText) < 50) return res.status(400).json({ error: 'Valid resume content is required.' });
    if (countAlphaNum(jobDescription) < 30) return res.status(400).json({ error: 'Please provide a complete job description to compare.' });
    return res.json(matchJobLocally(resumeText, jobDescription));
  });

  app.post('/api/improve-section', (req: Request, res: Response) => {
    const sectionType = sanitizeInputText(req.body?.sectionType, 100);
    const originalContent = sanitizeInputText(req.body?.originalContent, 15000);
    if (!sectionType || countAlphaNum(originalContent) < 10) return res.status(400).json({ error: 'Please provide section text with enough detail to improve.' });
    return res.json(improveSectionLocally(originalContent, sectionType));
  });

  app.post('/api/skill-gap', (req: Request, res: Response) => {
    const resumeText = sanitizeInputText(req.body?.resumeText, 60000);
    const jobDescription = sanitizeInputText(req.body?.jobDescription, 25000);
    if (countAlphaNum(resumeText) < 50 || countAlphaNum(jobDescription) < 30) return res.status(400).json({ error: 'Both a resume and a job description are required for skill gap analysis.' });
    return res.json(analyzeSkillGapLocally(resumeText, jobDescription));
  });

  app.post('/api/interview-prep', (req: Request, res: Response) => {
    const resumeText = sanitizeInputText(req.body?.resumeText, 60000);
    const jobDescription = sanitizeInputText(req.body?.jobDescription, 25000);
    if (countAlphaNum(resumeText) < 50) return res.status(400).json({ error: 'Valid resume content is required.' });
    return res.json(prepareInterviewLocally(resumeText, jobDescription));
  });

  app.post('/api/interview-feedback', (req: Request, res: Response) => {
    const question = sanitizeInputText(req.body?.question, 1000);
    const userAnswer = sanitizeInputText(req.body?.userAnswer, 8000);
    const resumeText = sanitizeInputText(req.body?.resumeText, 30000);
    if (!question || countAlphaNum(userAnswer) < 10) return res.status(400).json({ error: 'Please enter a practice answer before requesting feedback.' });
    return res.json(evaluateInterviewLocally(question, userAnswer, resumeText));
  });

  app.post('/api/career-recommendations', (req: Request, res: Response) => {
    const resumeText = sanitizeInputText(req.body?.resumeText, 60000);
    if (countAlphaNum(resumeText) < 50) return res.status(400).json({ error: 'Valid resume content is required.' });
    return res.json(recommendCareersLocally(resumeText));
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

  if (options.withFrontend !== false) {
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
  }
  return app;
}

async function startServer() {
  const app = await createApp();
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ResumeIQ server listening on http://0.0.0.0:${PORT}`);
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  startServer().catch((err) => {
    console.error('Failed to start ResumeIQ server:', err);
    process.exit(1);
  });
}
