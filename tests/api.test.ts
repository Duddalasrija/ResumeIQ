import assert from 'node:assert/strict';
import { once } from 'node:events';
import type { Server } from 'node:http';
import { after, before, test } from 'node:test';
import { Document, Packer, Paragraph } from 'docx';
import { jsPDF } from 'jspdf';
import { createApp } from '../server';

const resumeText = `Morgan Example
morgan@example.com | 555-010-4321
SUMMARY
Software engineer with Python, React, SQL, and collaboration experience.
EDUCATION
Example State University — Bachelor of Science in Computer Science — 2020-2024
SKILLS
Python, React, SQL, teamwork, communication
PROJECTS
Transit Planner (Python, React)
- Built a route planning service and documented the API.
EXPERIENCE
Software Engineer — Northwind Labs (2024-Present)
- Improved a reporting service using SQL and Python.
`;

let server: Server | undefined;
let baseUrl = '';
let pdfFixture: Uint8Array;
let docxFixture: Buffer;

before(async () => {
  const app = await createApp({ withFrontend: false });
  server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const address = server.address();
  assert.ok(address && typeof address !== 'string');
  baseUrl = `http://127.0.0.1:${address.port}`;

  const pdf = new jsPDF();
  pdf.text(resumeText.split('\n'), 40, 40);
  pdfFixture = new Uint8Array(pdf.output('arraybuffer'));

  docxFixture = await Packer.toBuffer(new Document({
    sections: [{ children: resumeText.split('\n').map((line) => new Paragraph(line)) }],
  }));
});

after(async () => {
  if (server?.listening) await new Promise<void>((resolve, reject) => server?.close((error) => error ? reject(error) : resolve()));
});

async function postJson<T>(path: string, body: unknown): Promise<{ status: number; data: T }> {
  const response = await fetch(`${baseUrl}${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  return { status: response.status, data: await response.json() as T };
}

async function postFile(path: string, bytes: Uint8Array, name: string, mime: string) {
  const form = new FormData();
  const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
  form.append('file', new Blob([buffer], { type: mime }), name);
  const response = await fetch(`${baseUrl}${path}`, { method: 'POST', body: form });
  return { status: response.status, data: await response.json() as Record<string, unknown> };
}

test('health and analyzer routes return expected results and reject invalid input', async () => {
  const health = await fetch(`${baseUrl}/api/health`);
  assert.equal(health.status, 200);
  assert.deepEqual(await health.json(), { ok: true, service: 'ResumeIQ API' });

  const valid = await postJson<Record<string, unknown>>('/api/analyze-resume', { resumeText });
  assert.equal(valid.status, 200);
  assert.equal((valid.data.projects as Array<{ name: string }>)[0].name, 'Transit Planner');
  assert.ok((valid.data.atsEvaluation as { overallScore: number }).overallScore >= 0);
  const invalid = await postJson<{ error: string }>('/api/analyze-resume', { resumeText: 'too short' });
  assert.equal(invalid.status, 400);
  assert.match(invalid.data.error, /too short/i);
});

test('all local analysis API workflows return meaningful payloads', async () => {
  const jd = 'Software Engineer. Required skills: Python, React, SQL, communication and teamwork. Build reporting applications and APIs.';
  const match = await postJson<{ compatibilityScore: number; relevantProjects: string[] }>('/api/job-match', { resumeText, jobDescription: jd });
  assert.equal(match.status, 200);
  assert.ok(match.data.compatibilityScore >= 0 && match.data.compatibilityScore <= 100);
  assert.ok(match.data.relevantProjects.some((item) => item.includes('Transit Planner')));

  const gaps = await postJson<{ existingSkills: string[]; missingSkills: string[] }>('/api/skill-gap', { resumeText, jobDescription: `${jd} Also require Kubernetes.` });
  assert.equal(gaps.status, 200);
  assert.ok(gaps.data.existingSkills.includes('Python'));
  assert.ok(gaps.data.missingSkills.includes('Kubernetes'));

  const prep = await postJson<{ questions: Array<{ contextFromResume: string }> }>('/api/interview-prep', { resumeText, jobDescription: jd });
  assert.equal(prep.status, 200);
  assert.ok(prep.data.questions.length > 0);
  assert.ok(prep.data.questions.some((item) => item.contextFromResume.includes('Transit Planner')));

  const feedback = await postJson<{ clarityScore: number; relevanceScore: number }>('/api/interview-feedback', {
    question: 'How did you use Python?',
    userAnswer: 'I used Python to build the transit route service, tested the endpoints, and documented decisions.',
    resumeText,
  });
  assert.equal(feedback.status, 200);
  assert.ok(feedback.data.clarityScore >= 0 && feedback.data.clarityScore <= 100);
  assert.ok(feedback.data.relevanceScore >= 0 && feedback.data.relevanceScore <= 100);

  const careers = await postJson<{ roles: unknown[] }>('/api/career-recommendations', { resumeText });
  assert.equal(careers.status, 200);
  assert.ok(careers.data.roles.length > 0);

  const improved = await postJson<{ improvedContent: string; explanation: string }>('/api/improve-section', {
    sectionType: 'Project Descriptions', originalContent: 'built a route planner.', resumeText,
  });
  assert.equal(improved.status, 200);
  assert.equal(improved.data.improvedContent, 'Built a route planner.');
  assert.match(improved.data.explanation, /Rule-based/);
});

test('PDF and DOCX upload routes extract text from generated documents', async () => {
  const pdf = await postFile('/api/parse-resume', pdfFixture, 'fixture.pdf', 'application/pdf');
  assert.equal(pdf.status, 200);
  assert.equal(pdf.data.extractionMethod, 'pdf-text');
  assert.match(String(pdf.data.text), /Transit Planner/);

  const docx = await postFile('/api/parse-resume', docxFixture, 'fixture.docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
  assert.equal(docx.status, 200);
  assert.equal(docx.data.extractionMethod, 'docx');
  assert.match(String(docx.data.text), /Transit Planner/);
});

test('upload route rejects empty, invalid, and image-only documents with client errors', async () => {
  const empty = await postFile('/api/parse-resume', new Uint8Array(), 'empty.pdf', 'application/pdf');
  assert.equal(empty.status, 400);

  const invalid = await postFile('/api/parse-resume', new TextEncoder().encode('not a PDF'), 'invalid.pdf', 'application/pdf');
  assert.equal(invalid.status, 400);

  const corruptPdf = await postFile('/api/parse-resume', new TextEncoder().encode('%PDF-but-corrupt'), 'corrupt.pdf', 'application/pdf');
  assert.equal(corruptPdf.status, 400);

  const corruptDocx = await postFile('/api/parse-resume', new TextEncoder().encode('PKnot a document'), 'corrupt.docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
  assert.equal(corruptDocx.status, 400);

  const blankPdf = new jsPDF();
  const scannedLike = await postFile('/api/parse-resume', new Uint8Array(blankPdf.output('arraybuffer')), 'image-only.pdf', 'application/pdf');
  assert.equal(scannedLike.status, 422);
  assert.match(String(scannedLike.data.error), /scanned|image-only/i);
});
