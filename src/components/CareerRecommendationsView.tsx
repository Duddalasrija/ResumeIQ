import React, { useState } from 'react';
import {
  AlertCircle,
  Compass,
  Info,
  Loader2,
  UploadCloud,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { careerRecommendationsApi } from '../lib/api';
import type { CareerRecommendationsPayload } from '../types/resume';

export const CareerRecommendationsView: React.FC = () => {
  const { activeReport, activeResumeText, setRoute } = useApp();
  const [data, setData] = useState<CareerRecommendationsPayload | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!activeReport || !activeResumeText) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-10 text-center max-w-2xl mx-auto">
        <Compass className="w-10 h-10 text-indigo-600 mx-auto mb-3" />
        <h2 className="text-lg font-bold text-slate-950">Upload a Resume First</h2>
        <p className="text-sm text-slate-600 mt-1 mb-6">
          Upload and analyze your resume to see suitable career paths based on your education,
          projects, and experience.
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

  const handleGenerate = async () => {
    setError(null);
    setLoading(true);
    try {
      const res = await careerRecommendationsApi(activeResumeText);
      setData(res);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to generate career recommendations.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-950">Career Role Recommendations</h2>
          <p className="text-xs text-slate-600 mt-1">
            Explore realistic roles aligned with <strong>{activeReport.fileName}</strong> based on
            your documented skills, projects, and education.
          </p>
        </div>
        <button
          type="button"
          disabled={loading}
          onClick={handleGenerate}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-sm font-semibold hover:from-indigo-700 hover:to-violet-700 disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Analyzing Career Fit...
            </>
          ) : data ? (
            'Refresh Recommendations'
          ) : (
            'Generate Career Recommendations'
          )}
        </button>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 flex items-start gap-2.5 text-sm text-rose-800">
          <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {data && (
        <>
          <div className="p-4 rounded-xl bg-[#EEF0FB] border border-indigo-200 flex items-start gap-3">
            <Info className="w-5 h-5 text-indigo-600 shrink-0 mt-0.5" />
            <p className="text-xs sm:text-sm text-indigo-950 leading-relaxed">
              {data.disclaimer}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {data.roles.map((role, idx) => (
              <div
                key={idx}
                className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-medium text-indigo-600">{role.fitLevel}</p>
                    <h3 className="text-lg font-bold text-slate-950 mt-0.5">{role.jobTitle}</h3>
                  </div>
                </div>

                <p className="text-sm text-slate-700 leading-relaxed">{role.whyItMatches}</p>

                <div>
                  <p className="text-xs font-semibold text-emerald-700 mb-1">
                    Relevant Skill Terms Detected
                  </p>
                  <p className="text-xs text-slate-700 leading-relaxed">
                    {role.relevantSkills.join(' · ') || 'None specified'}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-semibold text-amber-700 mb-1">Skills to Develop</p>
                  <p className="text-xs text-slate-700 leading-relaxed">
                    {role.skillsToDevelop.join(' · ') || 'Continue deepening core stack'}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100">
                  <p className="text-xs font-semibold text-slate-800 mb-1.5">
                    Suggested Next Steps
                  </p>
                  <ul className="space-y-1 text-xs text-slate-600">
                    {role.suggestedNextSteps.map((step, si) => (
                      <li key={si}>• {step}</li>
                    ))}
                  </ul>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
};
