import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  FileText,
  Loader2,
  RefreshCw,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  analyzeResumeApi,
  uploadAndParseResume,
  type ParsedResumeResponse,
} from '../lib/api';

const MAX_BYTES = 8 * 1024 * 1024;

const DEMO_SAMPLE_RESUME = `Jordan Patel
San Jose, CA | jordan.patel@example.com | (408) 555-0192 | linkedin.com/in/jordanpatel-dev | github.com/jordanpatel

PROFESSIONAL SUMMARY
Computer Science graduate and Software Engineering Intern with hands-on experience building full-stack React, TypeScript, and Node.js applications, designing REST APIs, and writing automated tests.

EDUCATION
San Jose State University — B.S. in Computer Science (Aug 2022 – May 2026)
GPA: 3.72 / 4.00 | Relevant Coursework: Data Structures, Algorithms, Database Systems, Software Engineering

TECHNICAL SKILLS
Languages: TypeScript, JavaScript, Python, Java, SQL
Frameworks & Libraries: React, Node.js, Express, Tailwind CSS, Next.js
Databases & Cloud: PostgreSQL, Firebase Firestore, Docker, Git, GitHub Actions

EXPERIENCE
Software Engineering Intern — CloudScale Analytics (Jun 2025 – Aug 2025)
- Built reusable React dashboard components and integrated REST endpoints for customer usage reporting.
- Reduced client bundle overhead by removing redundant chart dependencies and optimizing table pagination.
- Collaborated in weekly sprint reviews and wrote unit tests using Vitest.

PROJECTS
Campus Study Matcher (React, TypeScript, Express, PostgreSQL)
- Designed database schema and REST API endpoints for matching students by course schedule.
- Implemented input validation and authentication checks across protected routes.

Expense Ledger CLI & Web Viewer (Python, FastAPI, SQLite)
- Parsed CSV bank statements into categorized monthly summaries with exportable reports.

CERTIFICATIONS
AWS Certified Cloud Practitioner (2025)`;

export const ResumeUploadView: React.FC = () => {
  const { createReportRecord, setRoute } = useApp();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [dragActive, setDragActive] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [parsing, setParsing] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [parsedResult, setParsedResult] = useState<ParsedResumeResponse | null>(null);
  const [extractedText, setExtractedText] = useState('');
  const [fileNameLabel, setFileNameLabel] = useState('');
  const [fileTypeLabel, setFileTypeLabel] = useState<'pdf' | 'docx'>('pdf');
  const [fileSizeBytes, setFileSizeBytes] = useState(0);
  const [isDemoSample, setIsDemoSample] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const validateAndParseFile = async (file: File) => {
    setError(null);
    setParsedResult(null);
    setIsDemoSample(false);

    const ext = file.name.split('.').pop()?.toLowerCase();
    const isPdf = ext === 'pdf' || file.type === 'application/pdf';
    const isDocx =
      ext === 'docx' ||
      file.type ===
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

    if (!isPdf && !isDocx) {
      setError('Unsupported format. Please upload a PDF (.pdf) or Word (.docx) file.');
      return;
    }
    if (file.size === 0) {
      setError('The selected file is empty. Please choose a valid resume document.');
      return;
    }
    if (file.size > MAX_BYTES) {
      setError('File size exceeds the 8 MB limit. Please upload a smaller file.');
      return;
    }

    setSelectedFile(file);
    setFileNameLabel(file.name);
    setFileTypeLabel(isPdf ? 'pdf' : 'docx');
    setFileSizeBytes(file.size);
    setUploadProgress(5);
    setParsing(true);

    try {
      const parsed = await uploadAndParseResume(file, (pct) => setUploadProgress(pct));
      setParsedResult(parsed);
      setExtractedText(parsed.text);
    } catch (err) {
      setSelectedFile(null);
      setExtractedText('');
      setUploadProgress(0);
      setError(
        err instanceof Error
          ? err.message
          : 'Failed to extract text from this document.'
      );
    } finally {
      setParsing(false);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) void validateAndParseFile(file);
  };

  const handleClear = () => {
    setSelectedFile(null);
    setParsedResult(null);
    setExtractedText('');
    setFileNameLabel('');
    setUploadProgress(0);
    setIsDemoSample(false);
    setError(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleLoadDemo = () => {
    setError(null);
    setSelectedFile(null);
    setIsDemoSample(true);
    setFileNameLabel('Sample_Candidate_Resume_Demo.pdf');
    setFileTypeLabel('pdf');
    setFileSizeBytes(DEMO_SAMPLE_RESUME.length);
    setExtractedText(DEMO_SAMPLE_RESUME);
    setParsedResult({
      text: DEMO_SAMPLE_RESUME,
      pageCount: 1,
      extractionMethod: 'pdf-text',
      wordCount: DEMO_SAMPLE_RESUME.split(/\s+/).length,
      charCount: DEMO_SAMPLE_RESUME.length,
    });
    setUploadProgress(100);
  };

  const handleRunAnalysis = async () => {
    if (!extractedText || extractedText.trim().length < 50) {
      setError('Cannot run AI analysis on empty or unreadable resume text.');
      return;
    }
    setError(null);
    setAnalyzing(true);
    try {
      const analysis = await analyzeResumeApi(
        extractedText,
        fileNameLabel || 'Uploaded_Resume'
      );
      await createReportRecord({
        fileName: fileNameLabel || 'Uploaded_Resume',
        fileType: fileTypeLabel,
        fileSize: fileSizeBytes,
        extractedText,
        analysisPayload: analysis,
      });
      setRoute('analyzer');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'AI analysis could not be completed. Please retry.'
      );
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h2 className="text-xl font-bold text-slate-950">Upload Resume</h2>
            <p className="text-sm text-slate-600 mt-1">
              Upload a PDF or DOCX resume (max 8 MB). Scanned PDFs are processed with OCR when
              possible.
            </p>
          </div>
          <button
            type="button"
            onClick={handleLoadDemo}
            disabled={parsing || analyzing}
            className="px-3.5 py-2 rounded-lg border border-slate-200 bg-[#F8F9FC] hover:bg-slate-100 text-xs font-semibold text-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Load Demo Resume Sample
          </button>
        </div>

        {/* Dropzone */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={handleDrop}
          className={`border-2 border-dashed rounded-xl p-8 text-center transition-colors ${
            dragActive
              ? 'border-indigo-500 bg-indigo-50/50'
              : 'border-slate-300 bg-[#F8F9FC]'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void validateAndParseFile(file);
            }}
          />

          <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto mb-4">
            <UploadCloud className="w-6 h-6" />
          </div>
          <p className="text-sm font-semibold text-slate-900">
            Drag and drop your PDF or DOCX resume here
          </p>
          <p className="text-xs text-slate-500 mt-1 mb-5">
            Supports selectable PDFs, Word (.docx), and OCR recovery for scanned PDFs up to 8 MB
          </p>

          <button
            type="button"
            disabled={parsing || analyzing}
            onClick={() => fileInputRef.current?.click()}
            className="px-5 py-2.5 rounded-lg bg-white border border-slate-300 text-slate-800 text-sm font-semibold hover:bg-slate-50 transition-colors disabled:opacity-60 cursor-pointer"
          >
            Browse Files
          </button>
        </div>

        {/* Progress Indicator */}
        {parsing && (
          <div className="mt-5 p-4 rounded-xl bg-indigo-50/60 border border-indigo-200">
            <div className="flex items-center justify-between text-xs font-medium text-indigo-900 mb-2">
              <span className="inline-flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-indigo-600" />
                Uploading &amp; extracting resume text...
              </span>
              <span className="font-mono tabular-nums">{uploadProgress}%</span>
            </div>
            <div className="w-full h-2 bg-indigo-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-indigo-600 transition-all duration-200"
                style={{ width: `${uploadProgress}%` }}
              />
            </div>
          </div>
        )}

        {/* Error Display */}
        {error && (
          <div className="mt-5 p-4 rounded-xl bg-rose-50 border border-rose-200 flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            <div className="text-sm text-rose-900">
              <p className="font-semibold">Unable to process document</p>
              <p className="text-xs text-rose-800 mt-1 leading-relaxed">{error}</p>
            </div>
          </div>
        )}

        {/* Extracted Preview */}
        {parsedResult && !parsing && (
          <div className="mt-6 border border-slate-200 rounded-xl overflow-hidden">
            <div className="bg-[#F8F9FC] px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 truncate">
                    {fileNameLabel}
                    {isDemoSample && (
                      <span className="ml-2 text-xs font-normal text-indigo-600">
                        (Demo Sample Data)
                      </span>
                    )}
                  </p>
                  <p className="text-xs text-slate-500 font-mono tabular-nums">
                    Method: {parsedResult.extractionMethod} · {parsedResult.wordCount} words ·{' '}
                    {Math.max(1, Math.round(fileSizeBytes / 1024))} KB
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={analyzing}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Replace
                </button>
                <button
                  type="button"
                  onClick={handleClear}
                  disabled={analyzing}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-200 bg-white text-xs font-medium text-rose-600 hover:bg-rose-50 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Remove
                </button>
              </div>
            </div>

            <div className="p-5 bg-white">
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5 text-slate-400" />
                  Extracted Resume Text Preview
                </label>
                <span className="text-[11px] text-slate-400">
                  Verify accuracy before running AI analysis
                </span>
              </div>
              <textarea
                value={extractedText}
                onChange={(e) => setExtractedText(e.target.value)}
                rows={12}
                className="w-full rounded-lg border border-slate-200 bg-[#F8F9FC] p-3.5 text-xs font-mono text-slate-800 leading-relaxed focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
              />

              <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
                <p className="text-xs text-slate-500">
                  {selectedFile
                    ? 'Your original PDF/DOCX file is processed in memory and not stored permanently.'
                    : 'Sample resume loaded for demonstration.'}
                </p>

                <button
                  type="button"
                  disabled={analyzing || extractedText.trim().length < 50}
                  onClick={handleRunAnalysis}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-sm font-semibold hover:from-indigo-700 hover:to-violet-700 disabled:opacity-60 transition-all shadow-sm cursor-pointer"
                >
                  {analyzing ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Analyzing with AI...
                    </>
                  ) : (
                    'Analyze Resume & Check ATS'
                  )}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
