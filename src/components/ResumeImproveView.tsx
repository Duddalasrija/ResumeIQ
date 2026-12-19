import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  Loader2,
  PenTool,
  Sparkles,
  UploadCloud,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { improveSectionApi } from '../lib/api';

const SECTIONS = [
  'Professional Summary',
  'Career Objective',
  'Work Experience Descriptions',
  'Internship Descriptions',
  'Project Descriptions',
  'Skills Section',
  'Achievement Descriptions',
] as const;

export const ResumeImproveView: React.FC = () => {
  const {
    activeReport,
    activeResumeText,
    profile,
    improvements,
    createImprovementRecord,
    toggleImprovementApplied,
    setActiveResumeText,
    setRoute,
  } = useApp();

  const [section, setSection] = useState<string>(SECTIONS[0]);
  const [originalContent, setOriginalContent] = useState('');
  const [targetRole, setTargetRole] = useState(profile?.targetRole || '');
  const [improvedResult, setImprovedResult] = useState<{
    id?: string;
    improvedContent: string;
    explanation: string;
    keyChanges: string[];
    applied?: boolean;
  } | null>(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!activeReport) return;
    const p = activeReport.analysisPayload;
    let prefill = '';
    if (section === 'Professional Summary' || section === 'Career Objective') {
      prefill = p.professionalSummary || '';
    } else if (section === 'Work Experience Descriptions') {
      prefill = p.workExperience
        .map((e) => `${e.role} — ${e.company}\n${e.highlights.map((h) => `- ${h}`).join('\n')}`)
        .join('\n\n');
    } else if (section === 'Internship Descriptions') {
      prefill = p.internships
        .map((e) => `${e.role} — ${e.company}\n${e.highlights.map((h) => `- ${h}`).join('\n')}`)
        .join('\n\n');
    } else if (section === 'Project Descriptions') {
      prefill = p.projects
        .map((pr) => `${pr.name} (${pr.technologies.join(', ')})\n${pr.highlights.map((h) => `- ${h}`).join('\n')}`)
        .join('\n\n');
    } else if (section === 'Skills Section') {
      prefill = `Technical Skills: ${p.technicalSkills.join(', ')}\nSoft Skills: ${p.softSkills.join(', ')}`;
    } else if (section === 'Achievement Descriptions') {
      prefill = p.achievements.join('\n');
    }
    setOriginalContent(prefill);
    setImprovedResult(null);
  }, [section, activeReport]);

  if (!activeReport) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-10 text-center max-w-2xl mx-auto">
        <PenTool className="w-10 h-10 text-indigo-600 mx-auto mb-3" />
        <h2 className="text-lg font-bold text-slate-950">Upload a Resume to Improve Sections</h2>
        <p className="text-sm text-slate-600 mt-1 mb-6">
          Analyze a resume first to prepare transparent, rule-based formatting suggestions from
          your existing content.
        </p>
        <button
          type="button"
          onClick={() => setRoute('upload')}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 cursor-pointer"
        >
          <UploadCloud className="w-4 h-4" />
          Upload Resume
        </button>
      </div>
    );
  }

  const handleImprove = async (e: React.FormEvent) => {
    e.preventDefault();
    if (originalContent.trim().length < 15) {
      setError('Please enter or paste the section content you want to improve.');
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const res = await improveSectionApi({
        resumeText: activeResumeText,
        sectionType: section,
        originalContent,
        targetRole,
      });
      const saved = await createImprovementRecord({
        reportId: activeReport.id,
        section,
        originalContent,
        improvedContent: res.improvedContent,
        explanation: res.explanation,
        applied: false,
      });
      setImprovedResult({
        id: saved.id,
        improvedContent: res.improvedContent,
        explanation: res.explanation,
        keyChanges: res.keyChanges,
        applied: false,
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to generate improvement. Please retry.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!improvedResult) return;
    await navigator.clipboard.writeText(improvedResult.improvedContent);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleApply = async () => {
    if (!improvedResult) return;
    if (improvedResult.id) {
      await toggleImprovementApplied(improvedResult.id, true);
    }
    if (originalContent && activeResumeText.includes(originalContent.trim())) {
      setActiveResumeText(
        activeResumeText.replace(originalContent.trim(), improvedResult.improvedContent)
      );
    } else {
      setActiveResumeText(
        `${activeResumeText}\n\n[${section} - Updated]\n${improvedResult.improvedContent}`
      );
    }
    setOriginalContent(improvedResult.improvedContent);
    setImprovedResult((prev) => (prev ? { ...prev, applied: true } : prev));
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <h2 className="text-lg font-bold text-slate-950">Resume Section Suggestions</h2>
        <p className="text-xs text-slate-500 mt-1 mb-5">
          Apply local formatting and capitalization suggestions. Your wording and facts stay close
          to the text you provide; review the result before using it.
        </p>

        <form onSubmit={handleImprove} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Section to Improve
              </label>
              <select
                value={section}
                onChange={(e) => setSection(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
              >
                {SECTIONS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Target Role (Optional)
              </label>
              <input
                type="text"
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
                placeholder="e.g., Frontend Engineer, Data Analyst"
                className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Original Content
            </label>
            <textarea
              value={originalContent}
              onChange={(e) => setOriginalContent(e.target.value)}
              rows={6}
              placeholder="Paste or edit the section content you want refined..."
              className="w-full rounded-xl border border-slate-200 bg-[#F8F9FC] p-3.5 text-sm text-slate-800 leading-relaxed focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:bg-white"
            />
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 flex items-start gap-2 text-xs text-rose-800">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading || originalContent.trim().length < 15}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-sm font-semibold hover:from-indigo-700 hover:to-violet-700 disabled:opacity-60 transition-all cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Refining Section...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                Apply Local Suggestions
              </>
            )}
          </button>
        </form>
      </div>

      {/* Side-by-side comparison */}
      {improvedResult && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-base font-semibold text-slate-950">
              Comparison &amp; Explanation
            </h3>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    Copy
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={handleApply}
                disabled={improvedResult.applied}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 disabled:bg-emerald-600 transition-colors cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                {improvedResult.applied ? 'Applied to Session' : 'Apply Changes'}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-[#F8F9FC] border border-slate-200">
              <p className="text-xs font-semibold text-slate-500 mb-2">Original Content</p>
              <p className="text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">
                {originalContent}
              </p>
            </div>
            <div className="p-4 rounded-xl bg-indigo-50/40 border border-indigo-200">
              <p className="text-xs font-semibold text-indigo-700 mb-2">Rule-Based Suggested Content</p>
              <p className="text-sm text-slate-900 whitespace-pre-wrap leading-relaxed">
                {improvedResult.improvedContent}
              </p>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[#F8F9FC] border border-slate-200">
            <p className="text-xs font-semibold text-slate-800 mb-1.5">
              Why This Improves Your Resume
            </p>
            <p className="text-xs text-slate-600 leading-relaxed mb-2">
              {improvedResult.explanation}
            </p>
            <ul className="space-y-1 text-xs text-slate-700">
              {improvedResult.keyChanges.map((kc, i) => (
                <li key={i}>• {kc}</li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* Saved Improvement History */}
      {improvements.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <h3 className="text-base font-semibold text-slate-950 mb-4">
            Saved Improvement History
          </h3>
          <div className="space-y-3">
            {improvements.slice(0, 6).map((imp) => (
              <div
                key={imp.id}
                className="p-4 rounded-lg bg-[#F8F9FC] border border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-indigo-700">
                    {imp.section} · {imp.applied ? 'Applied' : 'Draft'}
                  </p>
                  <p className="text-xs text-slate-700 mt-1 line-clamp-2">
                    {imp.improvedContent}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => navigator.clipboard.writeText(imp.improvedContent)}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 shrink-0 cursor-pointer"
                >
                  Copy Rewrite
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
