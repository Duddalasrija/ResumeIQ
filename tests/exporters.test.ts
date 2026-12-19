import assert from 'node:assert/strict';
import test from 'node:test';
import { extractDocxText, extractPdfText } from '../src/lib/documentParsing';
import { analyzeResumeLocally } from '../src/lib/localAnalysis';
import {
  createAnalysisPdfReport,
  createBuilderDocx,
  createBuilderPdf,
} from '../src/lib/exporters';
import type { BuilderResumeData, ResumeReportRecord } from '../src/types/resume';

const builderData: BuilderResumeData = {
  personalDetails: {
    fullName: 'Ada Example', email: 'ada@example.test', phone: '555-010-1111',
    location: 'Example City', linkedin: 'linkedin.com/in/ada', portfolio: 'ada.example.test',
  },
  careerObjective: 'Software engineer focused on dependable web applications.',
  education: [{ institution: 'Example University', degree: 'B.S.', field: 'Computer Science', duration: '2020-2024', gpaOrGrade: '3.9/4.0' }],
  skills: { technical: ['TypeScript', 'React'], soft: ['communication'] },
  projects: [{ name: 'Transit Planner', technologies: ['TypeScript', 'React'], duration: '2023', highlights: ['Built a route planner.', 'Added accessible trip filters.'] }],
  internships: [{ role: 'Software Intern', company: 'Northwind Labs', duration: 'Summer 2023', location: 'Remote', highlights: ['Tested a reporting dashboard.'] }],
  workExperience: [{ role: 'Engineer', company: 'Contoso', duration: '2024-Present', location: 'Example City', highlights: ['Maintained a web service.'] }],
  certifications: ['Cloud Fundamentals Certificate'],
  achievements: ['Dean’s List, 2022'],
  activities: ['Member — Example Computing Society'],
  languages: ['English — Fluent'],
};

function textReport(): ResumeReportRecord {
  const resumeText = `Ada Example\nada@example.test\nSUMMARY\nSoftware engineer with TypeScript, React, and SQL experience.\nEDUCATION\nExample University — B.S. Computer Science — 2020-2024\nPROJECTS\nTransit Planner\n- Built a route planner.`;
  const analysisPayload = analyzeResumeLocally(resumeText);
  return {
    id: 'report-1', userId: 'user-1', fileName: 'Ada_Resume.pdf', fileType: 'pdf', fileSize: 1024,
    atsScore: analysisPayload.atsEvaluation.overallScore, candidateName: analysisPayload.candidateName,
    extractedTextStored: true, extractedText: resumeText, analysisPayload, createdAtMs: 1_700_000_000_000,
    updatedAtMs: 1_700_000_000_000,
  };
}

test('builder PDF, DOCX, and analysis PDF exports retain resume content and section labels', async () => {
  const pdfBytes = createBuilderPdf(builderData, 'modern');
  const pdf = await extractPdfText(pdfBytes);
  assert.match(pdf.text, /Ada Example/);
  assert.match(pdf.text, /Transit Planner/);
  assert.match(pdf.text, /route planner/);
  assert.match(pdf.text, /Example Computing Society/);
  assert.match(pdf.text, /CERTIFICATIONS/);

  const docxBlob = await createBuilderDocx(builderData);
  const docx = await extractDocxText(new Uint8Array(await docxBlob.arrayBuffer()));
  assert.match(docx.text, /Ada Example/);
  assert.match(docx.text, /Transit Planner/);
  assert.match(docx.text, /accessible trip filters/);
  assert.match(docx.text, /Cloud Fundamentals Certificate/);
  assert.match(docx.text, /Example Computing Society/);

  const reportPdf = await extractPdfText(createAnalysisPdfReport(textReport()));
  assert.match(reportPdf.text, /ResumeIQ Analysis Report/);
  assert.match(reportPdf.text, /Estimated ATS Score/);
  assert.match(reportPdf.text, /Ada Example/);
  assert.match(reportPdf.text, /Transit Planner/);
});
