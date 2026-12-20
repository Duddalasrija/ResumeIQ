import React, { useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Loader2,
  Sparkles,
  UploadCloud,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { skillGapApi } from '../lib/api';
import type { SkillGapPayload } from '../types/resume';

export const SkillGapView: React.FC = () => {
  const { activeReport, activeResumeText, setRoute } = useApp();
  const [jobDescription, setJobDescription] = useState('');
  const [result, setResult] = useState<SkillGapPayload | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!activeReport || !activeResumeText) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-10 text-center max-w-2xl mx-auto">
        <Sparkles className="w-10 h-10 text-indigo-600 mx-auto mb-3" />
        <h2 className="text-lg font-bold text-slate-950">Upload a Resume First</h2>
        <p className="text-sm text-slate-600 mt-1 mb-6">
          Analyze a resume so we can identify exact skill gaps against your target job
          description.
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

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    if (jobDescription.trim().length < 30) {
      setError('Please paste a target job description (at least 30 characters).');
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const data = await skillGapApi(activeResumeText, jobDescription);
      setResult(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to complete skill gap analysis.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <h2 className="text-lg font-bold text-slate-950">Skill Gap Analysis</h2>
        <p className="text-xs text-slate-500 mt-1 mb-4">
          Compare skill terms detected in your resume ({activeReport.fileName}) against a job description
          to prioritize learning steps.
        </p>

        <form onSubmit={handleAnalyze} className="space-y-4">
          <textarea
            rows={6}
            value={jobDescription}
            onChange={(e) => setJobDescription(e.target.value)}
            placeholder="Paste the job description you are preparing for..."
            className="w-full rounded-xl border border-slate-200 bg-[#F8F9FC] p-4 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:bg-white"
          />

          {error && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 flex items-start gap-2 text-xs text-rose-800">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading || jobDescription.trim().length < 30}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-sm font-semibold hover:from-indigo-700 hover:to-violet-700 disabled:opacity-60 cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Evaluating Skill Gaps...
              </>
            ) : (
              'Identify Skill Gaps & Learning Plan'
            )}
          </button>
        </form>
      </div>

      {result && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white border border-slate-200 rounded-xl p-6">
              <h3 className="text-sm font-semibold text-emerald-700 flex items-center gap-2 mb-3">
                <CheckCircle2 className="w-4 h-4" />
                Existing Skills ({result.existingSkills.length})
              </h3>
              <ul className="space-y-1.5 text-sm text-slate-700">
                {result.existingSkills.map((s, i) => (
                  <li key={i}>• {s}</li>
                ))}
              </ul>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-6">
              <h3 className="text-sm font-semibold text-amber-700 mb-3">
                Skills Needing Improvement ({result.skillsNeedingImprovement.length})
              </h3>
              <ul className="space-y-1.5 text-sm text-slate-700">
                {result.skillsNeedingImprovement.length > 0 ? (
                  result.skillsNeedingImprovement.map((s, i) => <li key={i}>• {s}</li>)
                ) : (
                  <li className="text-slate-500">None flagged.</li>
                )}
              </ul>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-6">
              <h3 className="text-sm font-semibold text-rose-700 mb-3">
                Missing Requirements ({result.missingSkills.length})
              </h3>
              <ul className="space-y-1.5 text-sm text-slate-700">
                {result.missingSkills.length > 0 ? (
                  result.missingSkills.map((s, i) => <li key={i}>• {s}</li>)
                ) : (
                  <li className="text-slate-500">All listed requirements appear covered.</li>
                )}
              </ul>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <h3 className="text-sm font-semibold text-slate-900 mb-3">Requirement Priority</h3>
            <p className="text-xs text-slate-500 mb-3">Priority is inferred from phrases such as “required” and “preferred”; unmarked technical requirements are treated as required. A phrase match does not prove proficiency.</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div><p className="font-semibold text-slate-800">Required · missing ({result.missingRequiredSkills?.length ?? 0})</p><p className="text-slate-600">{result.missingRequiredSkills?.join(' · ') || 'None detected'}</p></div>
              <div><p className="font-semibold text-slate-800">Preferred · missing ({result.missingPreferredSkills?.length ?? 0})</p><p className="text-slate-600">{result.missingPreferredSkills?.join(' · ') || 'None detected'}</p></div>
            </div>
          </div>

          {/* Learning Priorities */}
          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <h3 className="text-base font-semibold text-slate-950 mb-4">
              Suggested Learning Priorities
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {result.learningPriorities.map((lp, idx) => (
                <div
                  key={idx}
                  className="p-4 rounded-lg bg-[#F8F9FC] border border-slate-200/80"
                >
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className="text-sm font-semibold text-slate-900">{lp.skill}</span>
                    <span className="text-xs font-medium text-indigo-700">
                      {lp.level} · {lp.estimatedFocus}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">{lp.rationale}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Learning Resources */}
          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <h3 className="text-base font-semibold text-slate-950 flex items-center gap-2 mb-4">
              <BookOpen className="w-4 h-4 text-indigo-600" />
              Recommended Learning Resources
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {result.recommendedResources.map((res, idx) => (
                <div
                  key={idx}
                  className="p-4 rounded-lg bg-[#F8F9FC] border border-slate-200/80"
                >
                  <p className="text-xs font-semibold text-indigo-600">
                    {res.skill} · {res.resourceType}
                  </p>
                  <p className="text-sm font-semibold text-slate-900 mt-1">
                    {res.resourceTitle}
                  </p>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    {res.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
};
