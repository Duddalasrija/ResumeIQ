import React from 'react';
import {
  AlertCircle,
  CheckCircle2,
  FileCheck2,
  Info,
  Lightbulb,
  UploadCloud,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useApp } from '../context/AppContext';

export const AtsScoreView: React.FC = () => {
  const { activeReport, setRoute } = useApp();

  if (!activeReport) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-10 text-center max-w-2xl mx-auto">
        <FileCheck2 className="w-10 h-10 text-indigo-600 mx-auto mb-3" />
        <h2 className="text-lg font-bold text-slate-950">No ATS Score Available Yet</h2>
        <p className="text-sm text-slate-600 mt-1 mb-6">
          Upload and analyze a resume to view an explainable ATS compatibility breakdown.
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

  const ats = activeReport.analysisPayload.atsEvaluation;
  const chartData = ats.categories.map((c) => ({
    name: c.category.length > 20 ? c.category.slice(0, 19) + '…' : c.category,
    percentage: c.maxScore > 0 ? Math.round((c.score / c.maxScore) * 100) : 0,
    score: c.score,
    maxScore: c.maxScore,
  }));

  const scoreTone =
    ats.overallScore >= 80
      ? 'text-emerald-700'
      : ats.overallScore >= 60
        ? 'text-indigo-700'
        : 'text-amber-700';

  return (
    <div className="space-y-6">
      {/* Transparent Heuristic Disclaimer */}
      <div className="p-4 rounded-xl bg-[#EEF0FB] border border-indigo-200 flex items-start gap-3">
        <Info className="w-5 h-5 text-indigo-600 shrink-0 mt-0.5" />
        <p className="text-xs sm:text-sm text-indigo-950 leading-relaxed">
          {ats.disclaimer ||
            'This ATS score is an explainable heuristic estimate designed to help improve formatting, headings, and keyword clarity. It is not an official score from any specific commercial ATS platform.'}
        </p>
      </div>

      {/* Overall Score + Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-6 flex flex-col items-center justify-center text-center">
          <p className="text-xs font-semibold text-slate-500 mb-3">
            Overall Heuristic ATS Score
          </p>
          <div className="w-36 h-36 rounded-full border-8 border-indigo-100 flex flex-col items-center justify-center bg-[#F8F9FC]">
            <span className={`text-4xl font-extrabold font-mono tabular-nums ${scoreTone}`}>
              {ats.overallScore}
            </span>
            <span className="text-xs text-slate-500 font-mono">out of 100</span>
          </div>
          <p className="text-sm font-semibold text-slate-900 mt-4">
            {activeReport.fileName}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {ats.overallScore >= 80
              ? 'Higher range on this local text heuristic'
              : ats.overallScore >= 60
                ? 'Mid-range heuristic result; review category evidence'
                : 'Lower range on this local text heuristic'}
          </p>
        </div>

        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-6">
          <h3 className="text-base font-semibold text-slate-950 mb-1">
            Category Score Breakdown (% of Category Max)
          </h3>
          <p className="text-xs text-slate-500 mb-4">
            Weighted rubric across 8 ATS compatibility dimensions
          </p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 16, left: -16, bottom: 24 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 10, fill: '#475569' }}
                  interval={0}
                  angle={-15}
                  textAnchor="end"
                  height={48}
                />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748B' }} />
                <Tooltip
                  formatter={(val: unknown) => [`${val}%`, 'Category Score']}
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid #E2E8F0',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="percentage" fill="#4F46E5" radius={[4, 4, 0, 0]} barSize={28} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Category Cards */}
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <h3 className="text-base font-semibold text-slate-950 mb-4">
          Category-by-Category Rubric
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {ats.categories.map((cat, idx) => {
            const pct = cat.maxScore > 0 ? Math.round((cat.score / cat.maxScore) * 100) : 0;
            return (
              <div
                key={idx}
                className="p-4 rounded-lg bg-[#F8F9FC] border border-slate-200/80"
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-sm font-semibold text-slate-900">{cat.category}</span>
                  <span className="text-sm font-mono font-bold tabular-nums text-indigo-700">
                    {cat.score} / {cat.maxScore}
                  </span>
                </div>
                <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden mb-2.5">
                  <div
                    className="h-full bg-indigo-600 rounded-full"
                    style={{ width: `${Math.min(100, pct)}%` }}
                  />
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">{cat.explanation}</p>
                {!!cat.evidence?.length && <p className="mt-2 text-xs text-slate-500"><strong>Evidence:</strong> {cat.evidence.join(' · ')}</p>}
                {!!cat.missing?.length && <p className="mt-1 text-xs text-amber-700"><strong>Not detected:</strong> {cat.missing.join(' · ')}</p>}
                {cat.recommendation && <p className="mt-1 text-xs font-medium text-indigo-700"><strong>Next:</strong> {cat.recommendation}</p>}
              </div>
            );
          })}
        </div>
      </div>

      {/* Strengths, Issues, Suggestions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <h3 className="text-sm font-semibold text-slate-950 flex items-center gap-2 mb-3">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            ATS Strengths
          </h3>
          <ul className="space-y-2 text-xs text-slate-700 leading-relaxed">
            {ats.strengths.map((s, i) => (
              <li key={i}>• {s}</li>
            ))}
          </ul>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <h3 className="text-sm font-semibold text-slate-950 flex items-center gap-2 mb-3">
            <AlertCircle className="w-4 h-4 text-rose-600" />
            Issues Affecting Score
          </h3>
          <ul className="space-y-2 text-xs text-slate-700 leading-relaxed">
            {ats.issues.length > 0 ? (
              ats.issues.map((issue, i) => <li key={i}>• {issue}</li>)
            ) : (
              <li>No issues were flagged by these limited text checks; this does not guarantee ATS compatibility.</li>
            )}
          </ul>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <h3 className="text-sm font-semibold text-slate-950 flex items-center gap-2 mb-3">
            <Lightbulb className="w-4 h-4 text-indigo-600" />
            Suggestions to Improve Score
          </h3>
          <ul className="space-y-2 text-xs text-slate-700 leading-relaxed">
            {ats.suggestions.map((sug, i) => (
              <li key={i}>• {sug}</li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
};
