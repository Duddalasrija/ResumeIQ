import type {
  CareerRecommendationsPayload,
  ImprovementSuggestionResult,
  InterviewFeedbackPayload,
  InterviewPrepPayload,
  JobMatchPayload,
  ResumeAnalysisPayload,
  SkillGapPayload,
} from '../types/resume';

export interface ParsedResumeResponse {
  text: string;
  pageCount: number;
  extractionMethod: 'pdf-text' | 'pdf-ocr' | 'docx';
  wordCount: number;
  charCount: number;
}

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(
      typeof data?.error === 'string'
        ? data.error
        : `Request failed with status ${res.status}`
    );
  }
  return data as T;
}

export function uploadAndParseResume(
  file: File,
  onProgress?: (percent: number) => void
): Promise<ParsedResumeResponse> {
  return new Promise((resolve, reject) => {
    const formData = new FormData();
    formData.append('file', file);

    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/api/parse-resume', true);

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) {
        const pct = Math.min(85, Math.round((event.loaded / event.total) * 85));
        onProgress(pct);
      }
    };

    xhr.onload = () => {
      if (onProgress) onProgress(100);
      let parsed: Record<string, unknown> = {};
      try {
        parsed = JSON.parse(xhr.responseText || '{}');
      } catch {
        parsed = {};
      }
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(parsed as unknown as ParsedResumeResponse);
      } else {
        reject(
          new Error(
            typeof parsed.error === 'string'
              ? parsed.error
              : `Could not extract text (HTTP ${xhr.status}).`
          )
        );
      }
    };

    xhr.onerror = () => {
      reject(new Error('Network error while uploading resume. Please try again.'));
    };

    xhr.send(formData);
  });
}

export function analyzeResumeApi(
  resumeText: string,
  fileName: string
): Promise<ResumeAnalysisPayload> {
  return postJson<ResumeAnalysisPayload>('/api/analyze-resume', {
    resumeText,
    fileName,
  });
}

export function jobMatchApi(
  resumeText: string,
  jobDescription: string
): Promise<JobMatchPayload> {
  return postJson<JobMatchPayload>('/api/job-match', {
    resumeText,
    jobDescription,
  });
}

export function improveSectionApi(params: {
  resumeText: string;
  sectionType: string;
  originalContent: string;
  targetRole?: string;
}): Promise<ImprovementSuggestionResult> {
  return postJson<ImprovementSuggestionResult>('/api/improve-section', params);
}

export function skillGapApi(
  resumeText: string,
  jobDescription: string
): Promise<SkillGapPayload> {
  return postJson<SkillGapPayload>('/api/skill-gap', {
    resumeText,
    jobDescription,
  });
}

export function interviewPrepApi(
  resumeText: string,
  jobDescription?: string
): Promise<InterviewPrepPayload> {
  return postJson<InterviewPrepPayload>('/api/interview-prep', {
    resumeText,
    jobDescription,
  });
}

export function interviewFeedbackApi(params: {
  question: string;
  userAnswer: string;
  resumeText: string;
  jobDescription?: string;
}): Promise<InterviewFeedbackPayload> {
  return postJson<InterviewFeedbackPayload>('/api/interview-feedback', params);
}

export function careerRecommendationsApi(
  resumeText: string
): Promise<CareerRecommendationsPayload> {
  return postJson<CareerRecommendationsPayload>('/api/career-recommendations', {
    resumeText,
  });
}
