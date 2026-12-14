import React, { useState } from 'react';
import {
  ArrowRight,
  Check,
  FileSearch,
  FileText,
  Layers,
  ShieldCheck,
  Target,
  TrendingUp,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

export const LandingPage: React.FC = () => {
  const { setRoute, user } = useApp();
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [blueprintImgFailed, setBlueprintImgFailed] = useState(false);

  const handlePrimaryCta = () => {
    if (user && user.emailVerified) {
      setRoute('dashboard');
    } else {
      setRoute('auth');
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F9FC] text-slate-900">
      {/* Top Bar Contract: 1-line brand wordmark — 4 concise links — 1 primary CTA */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="text-xl font-bold tracking-tight text-slate-950 whitespace-nowrap shrink-0"
          >
            Resume<span className="text-indigo-600">IQ</span>
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a
              href="#features"
              className="hover:text-slate-950 transition-colors whitespace-nowrap shrink-0"
            >
              Capabilities
            </a>
            <a
              href="#how-it-works"
              className="hover:text-slate-950 transition-colors whitespace-nowrap shrink-0"
            >
              How It Works
            </a>
            <a
              href="#benefits"
              className="hover:text-slate-950 transition-colors whitespace-nowrap shrink-0"
            >
              Who It Helps
            </a>
            <a
              href="#privacy"
              className="hover:text-slate-950 transition-colors whitespace-nowrap shrink-0"
            >
              Privacy
            </a>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={handlePrimaryCta}
              className="px-4 py-2 rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-sm font-semibold hover:from-indigo-700 hover:to-violet-700 transition-all shadow-sm whitespace-nowrap shrink-0 cursor-pointer"
            >
              {user && user.emailVerified ? 'Open Workspace' : 'Get Started'}
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section id="top" className="pt-14 pb-20 lg:pt-20 lg:pb-24 bg-gradient-to-b from-[#EEF0FB]/70 via-[#F8F9FC] to-[#F8F9FC]">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-sm font-medium text-indigo-700 mb-3">
                Resume Intelligence &amp; Career Readiness
              </p>
              <h1 className="text-[clamp(2.25rem,4vw,3.5rem)] font-extrabold tracking-tight text-slate-950 leading-[1.1] text-balance mb-5">
                Clear, honest feedback that gets your resume read.
              </h1>
              <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl mb-8">
                Upload a PDF or Word resume to inspect ATS readability, uncover structural gaps,
                compare directly against target job descriptions, and prepare grounded answers for
                technical and HR interviews—without fabricated claims.
              </p>
              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={handlePrimaryCta}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-sm font-semibold hover:from-indigo-700 hover:to-violet-700 transition-all shadow-sm whitespace-nowrap cursor-pointer"
                >
                  Analyze Your Resume
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setRoute('auth')}
                  className="px-5 py-3 rounded-lg bg-white border border-slate-200 text-slate-800 text-sm font-semibold hover:bg-slate-50 transition-colors whitespace-nowrap cursor-pointer"
                >
                  Sign In
                </button>
              </div>
              <div className="mt-8 pt-6 border-t border-slate-200/80 flex flex-wrap gap-x-6 gap-y-2 text-xs text-slate-500">
                <span>PDF &amp; DOCX text extraction</span>
                <span aria-hidden="true">·</span>
                <span>Scanned PDF OCR support</span>
                <span aria-hidden="true">·</span>
                <span>Zero invented qualifications</span>
              </div>
            </div>

            <div className="lg:col-span-6 flex">
              <div className="w-full rounded-2xl overflow-hidden border border-slate-200 bg-white shadow-sm">
                {!heroImgFailed ? (
                  <img
                    src="/src/assets/images/hero_resumeiq_workspace_1797239421981.jpg"
                    alt="ResumeIQ analytical workspace displaying resume scoring metrics and structured document review"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgFailed(true)}
                    className="w-full h-full min-h-[300px] lg:min-h-[400px] object-cover"
                  />
                ) : (
                  <div className="w-full h-full min-h-[360px] bg-gradient-to-br from-indigo-50 via-white to-violet-50 flex flex-col items-center justify-center p-8 text-center">
                    <FileSearch className="w-12 h-12 text-indigo-600 mb-3" />
                    <p className="font-semibold text-slate-900">ResumeIQ Workspace</p>
                    <p className="text-sm text-slate-500 mt-1">
                      Structured resume audit, ATS scoring, and job alignment
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* 4-column quantitative anchor strip below hero */}
          <div className="mt-14 grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-2xl font-bold text-slate-950 font-mono tabular-nums">8 Areas</p>
              <p className="text-sm text-slate-600 mt-1">
                Structure, grammar, skills, experience &amp; formatting audit
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-2xl font-bold text-slate-950 font-mono tabular-nums">0–100</p>
              <p className="text-sm text-slate-600 mt-1">
                Explainable ATS compatibility heuristic with category weights
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-2xl font-bold text-slate-950 font-mono tabular-nums">3 Templates</p>
              <p className="text-sm text-slate-600 mt-1">
                Clean ATS-friendly resume builder exporting PDF &amp; DOCX
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-2xl font-bold text-slate-950 font-mono tabular-nums">Private</p>
              <p className="text-sm text-slate-600 mt-1">
                Per-user Firestore isolation &amp; opt-in text retention
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Capabilities Asymmetric Grid */}
      <section id="features" className="py-20 bg-white border-y border-slate-200/80">
        <div className="max-w-7xl mx-auto px-6">
          <div className="max-w-2xl mb-12">
            <p className="text-sm font-medium text-indigo-600 mb-2">Core Capabilities</p>
            <h2 className="text-3xl font-bold tracking-tight text-slate-950 text-balance">
              Every tool needed from first draft to final interview
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="md:col-span-2 bg-[#F8F9FC] border border-slate-200 rounded-xl p-7">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-slate-950">
                  01. Deep Resume Audit &amp; Explainable ATS Checker
                </h3>
                <FileSearch className="w-5 h-5 text-indigo-600 shrink-0" />
              </div>
              <p className="text-sm text-slate-600 leading-relaxed mb-5">
                Extracts actual text from PDF and DOCX files—including OCR recovery for scanned
                PDFs—and evaluates eight concrete dimensions: structure, grammar, tone, skills
                presentation, experience bullets, projects, readability, and missing information.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs text-slate-700">
                <div className="bg-white border border-slate-200 rounded-lg p-3">
                  Transparent category weights summing to 100
                </div>
                <div className="bg-white border border-slate-200 rounded-lg p-3">
                  Strict factual grounding with zero invented skills
                </div>
                <div className="bg-white border border-slate-200 rounded-lg p-3">
                  One-click downloadable PDF analysis reports
                </div>
              </div>
            </div>

            <div className="bg-[#F8F9FC] border border-slate-200 rounded-xl p-7">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-slate-950">
                  02. Job Description Matcher
                </h3>
                <Target className="w-5 h-5 text-indigo-600 shrink-0" />
              </div>
              <p className="text-sm text-slate-600 leading-relaxed">
                Paste any target job posting to compare required technical skills, soft skills,
                keywords, and relevant projects side by side—never suggesting skills you do not
                have.
              </p>
            </div>

            <div className="bg-[#F8F9FC] border border-slate-200 rounded-xl p-7">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-slate-950">
                  03. Truthful Section Rewriter
                </h3>
                <TrendingUp className="w-5 h-5 text-indigo-600 shrink-0" />
              </div>
              <p className="text-sm text-slate-600 leading-relaxed">
                Refine summaries, work bullets, internships, and project descriptions using stronger
                action verbs while preserving every factual detail without fabricating metrics.
              </p>
            </div>

            <div className="bg-[#F8F9FC] border border-slate-200 rounded-xl p-7">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-slate-950">
                  04. ATS-Friendly Resume Builder
                </h3>
                <FileText className="w-5 h-5 text-indigo-600 shrink-0" />
              </div>
              <p className="text-sm text-slate-600 leading-relaxed">
                Build a clean resume from scratch across three single-column ATS-safe templates with
                instant preview and direct PDF and DOCX downloads.
              </p>
            </div>

            <div className="bg-[#F8F9FC] border border-slate-200 rounded-xl p-7">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-slate-950">
                  05. Skill Gap &amp; Interview Coach
                </h3>
                <Layers className="w-5 h-5 text-indigo-600 shrink-0" />
              </div>
              <p className="text-sm text-slate-600 leading-relaxed">
                Prioritize missing skills with learning resources, explore fitting career paths, and
                practice role-specific technical, HR, and project interview questions with AI
                feedback.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="py-20 bg-[#F8F9FC]">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-5">
              <div className="rounded-2xl overflow-hidden border border-slate-200 bg-white shadow-sm">
                {!blueprintImgFailed ? (
                  <img
                    src="/src/assets/images/feature_ats_blueprint_1797239422330.jpg"
                    alt="Clean architectural resume layout and structured blueprint sheets"
                    referrerPolicy="no-referrer"
                    onError={() => setBlueprintImgFailed(true)}
                    className="w-full h-auto object-cover aspect-[4/3]"
                  />
                ) : (
                  <div className="aspect-[4/3] bg-indigo-50 flex items-center justify-center p-8 text-center">
                    <p className="text-sm font-medium text-indigo-800">
                      Structured Resume &amp; ATS Blueprint
                    </p>
                  </div>
                )}
              </div>
            </div>

            <div className="lg:col-span-7">
              <p className="text-sm font-medium text-indigo-600 mb-2">Workflow</p>
              <h2 className="text-3xl font-bold tracking-tight text-slate-950 mb-8 text-balance">
                Three clear steps from upload to application-ready
              </h2>

              <div className="space-y-6">
                <div className="flex gap-4">
                  <span className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-700 font-mono text-sm font-semibold flex items-center justify-center shrink-0">
                    01
                  </span>
                  <div>
                    <h3 className="font-semibold text-slate-950">Upload and verify text extraction</h3>
                    <p className="text-sm text-slate-600 mt-1 leading-relaxed">
                      Drop your PDF or DOCX resume. Review the exact extracted text before analysis
                      so you know what automated hiring systems actually see.
                    </p>
                  </div>
                </div>

                <div className="flex gap-4">
                  <span className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-700 font-mono text-sm font-semibold flex items-center justify-center shrink-0">
                    02
                  </span>
                  <div>
                    <h3 className="font-semibold text-slate-950">Inspect ATS breakdown &amp; job fit</h3>
                    <p className="text-sm text-slate-600 mt-1 leading-relaxed">
                      See your category-by-category ATS estimate, missing sections, and keyword
                      alignment against specific job postings.
                    </p>
                  </div>
                </div>

                <div className="flex gap-4">
                  <span className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-700 font-mono text-sm font-semibold flex items-center justify-center shrink-0">
                    03
                  </span>
                  <div>
                    <h3 className="font-semibold text-slate-950">Refine, export, and prepare</h3>
                    <p className="text-sm text-slate-600 mt-1 leading-relaxed">
                      Polish wording with AI suggestions, export a clean PDF or DOCX resume, and
                      rehearse tailored interview answers with constructive scoring.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Benefits Section */}
      <section id="benefits" className="py-20 bg-white border-t border-slate-200/80">
        <div className="max-w-7xl mx-auto px-6">
          <div className="max-w-2xl mb-12">
            <p className="text-sm font-medium text-indigo-600 mb-2">Built For Every Stage</p>
            <h2 className="text-3xl font-bold tracking-tight text-slate-950 text-balance">
              Practical clarity for students, graduates, and experienced talent
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="border border-slate-200 rounded-xl p-6 bg-[#F8F9FC]">
              <h3 className="font-semibold text-slate-950 mb-2">Students &amp; Interns</h3>
              <p className="text-sm text-slate-600 leading-relaxed mb-4">
                Turn academic coursework and hackathons into clear, impact-focused project bullets
                while spotting missing technical fundamentals early.
              </p>
              <ul className="space-y-2 text-sm text-slate-700">
                <li className="flex items-start gap-2">
                  <Check className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                  <span>Internship &amp; project framing help</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                  <span>Beginner-friendly learning priorities</span>
                </li>
              </ul>
            </div>

            <div className="border border-slate-200 rounded-xl p-6 bg-[#F8F9FC]">
              <h3 className="font-semibold text-slate-950 mb-2">Fresh Graduates &amp; Job Seekers</h3>
              <p className="text-sm text-slate-600 leading-relaxed mb-4">
                Check ATS formatting compatibility, tailor your summary for entry-level roles, and
                practice answering recruiter and technical screening questions.
              </p>
              <ul className="space-y-2 text-sm text-slate-700">
                <li className="flex items-start gap-2">
                  <Check className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                  <span>Transparent ATS compatibility checklist</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                  <span>Mock interview Q&amp;A with answer scoring</span>
                </li>
              </ul>
            </div>

            <div className="border border-slate-200 rounded-xl p-6 bg-[#F8F9FC]">
              <h3 className="font-semibold text-slate-950 mb-2">Experienced Professionals</h3>
              <p className="text-sm text-slate-600 leading-relaxed mb-4">
                Benchmark senior resumes against specific role descriptions, track version scores
                over time, and export clean executive layouts.
              </p>
              <ul className="space-y-2 text-sm text-slate-700">
                <li className="flex items-start gap-2">
                  <Check className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                  <span>Version-by-version ATS score history</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                  <span>Downloadable PDF audit reports</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Privacy & CTA */}
      <section id="privacy" className="py-16 bg-[#EEF0FB]/60 border-t border-slate-200/80">
        <div className="max-w-5xl mx-auto px-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
          <div className="max-w-xl">
            <div className="inline-flex items-center gap-2 text-sm font-semibold text-indigo-700 mb-2">
              <ShieldCheck className="w-4 h-4" />
              Private by design
            </div>
            <h2 className="text-2xl font-bold text-slate-950 mb-2">
              Your resumes stay strictly in your own workspace
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Reports are isolated per authenticated account in Firestore. Raw resume text is not
              permanently stored unless you opt in from Settings, and you can delete individual
              reports or wipe all saved data at any time.
            </p>
          </div>
          <button
            type="button"
            onClick={handlePrimaryCta}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-sm font-semibold hover:from-indigo-700 hover:to-violet-700 transition-all shadow-sm whitespace-nowrap shrink-0 cursor-pointer"
          >
            Start Free Analysis
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </section>

      {/* Quiet Footer */}
      <footer className="bg-white border-t border-slate-200 py-10">
        <div className="max-w-7xl mx-auto px-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div>
            <p className="text-base font-bold text-slate-950">
              Resume<span className="text-indigo-600">IQ</span>
            </p>
            <p className="text-xs text-slate-500 mt-1">
              AI-Powered Resume Analyzer &amp; Career Readiness Platform
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-sm text-slate-600">
            <a href="#features" className="hover:text-slate-950 transition-colors">
              Capabilities
            </a>
            <a href="#how-it-works" className="hover:text-slate-950 transition-colors">
              How It Works
            </a>
            <a href="#benefits" className="hover:text-slate-950 transition-colors">
              Benefits
            </a>
            <a href="mailto:support@resumeiq.app" className="hover:text-slate-950 transition-colors">
              support@resumeiq.app
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
};
