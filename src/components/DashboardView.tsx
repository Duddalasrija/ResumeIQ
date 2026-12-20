import React from 'react';
import {
  ArrowRight,
  Compass,
  Download,
  FileSearch,
  Target,
  UploadCloud,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useApp } from '../context/AppContext';
import { downloadAnalysisPdfReport } from '../lib/exporters';

export const DashboardView: React.FC = () => {
  const {
    profile,
    reports,
    jobMatches,
    activeReport,
    activeJobMatch,
    dataLoading,
    setRoute,
    selectReport,
  } = useApp();

  const totalAnalyzed = reports.length;
  const latestScore = reports[0]?.atsScore ?? null;
  const avgScore =
    reports.length > 0
      ? Math.round(reports.reduce((acc, r) => acc + r.atsScore, 0) / reports.length)
      : null;

  const chartData = [...reports]
    .slice(0, 10)
    .reverse()
    .map((r, idx) => ({
      name: `v${idx + 1}`,
      fileName: r.fileName,
      atsScore: r.atsScore,
      date: new Date(r.createdAtMs).toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
      }),
    }));

  const suggestions =
    activeReport?.analysisPayload.actionableSuggestions.slice(0, 4) || [];

  const detectedSkills =
    activeReport?.analysisPayload.technicalSkills.slice(0, 8) || [];

  if (dataLoading && reports.length === 0) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-20 bg-white border border-slate-200 rounded-xl" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 bg-white border border-slate-200 rounded-xl" />
          ))}
        </div>
        <div className="h-72 bg-white border border-slate-200 rounded-xl" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Welcome & Quick Actions */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div>
          <h2 className="text-2xl font-bold text-slate-950">
            Welcome back, {profile?.displayName || 'Candidate'}
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            {totalAnalyzed > 0
              ? `You have ${totalAnalyzed} resume ${totalAnalyzed === 1 ? 'analysis' : 'analyses'} saved. Inspect your ATS readiness or compare against a job description.`
              : 'Upload your first PDF or DOCX resume to unlock local feedback, ATS scoring, and job matching.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setRoute('upload')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-sm font-semibold hover:from-indigo-700 hover:to-violet-700 transition-all whitespace-nowrap cursor-pointer"
          >
            <UploadCloud className="w-4 h-4" />
            Upload Resume
          </button>
          <button
            type="button"
            onClick={() => setRoute('job-match')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-white border border-slate-200 text-slate-800 text-sm font-semibold hover:bg-slate-50 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Target className="w-4 h-4 text-indigo-600" />
            Compare with Job Description
          </button>
        </div>
      </div>

      {/* KPI Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Total Resumes Analyzed</p>
          <p className="text-3xl font-bold text-slate-950 font-mono tabular-nums mt-2">
            {totalAnalyzed}
          </p>
          <p className="text-xs text-slate-500 mt-1">Saved in your private history</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Latest ATS Score</p>
          <p className="text-3xl font-bold text-indigo-600 font-mono tabular-nums mt-2">
            {latestScore !== null ? `${latestScore}/100` : '—'}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {reports[0]?.fileName || 'No resume uploaded yet'}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Average Resume Score</p>
          <p className="text-3xl font-bold text-slate-950 font-mono tabular-nums mt-2">
            {avgScore !== null ? `${avgScore}/100` : '—'}
          </p>
          <p className="text-xs text-slate-500 mt-1">Across all analyzed versions</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Job Match Comparisons</p>
          <p className="text-3xl font-bold text-slate-950 font-mono tabular-nums mt-2">
            {jobMatches.length}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {jobMatches[0]
              ? `Latest: ${jobMatches[0].compatibilityScore}% match`
              : 'Run a match in Job Analyzer'}
          </p>
        </div>
      </div>

      {/* Chart + Improvement Suggestions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-semibold text-slate-950">ATS Score Progression</h3>
              <p className="text-xs text-slate-500">
                Heuristic ATS score trend across your uploaded resume versions
              </p>
            </div>
            {activeReport && (
              <button
                type="button"
                onClick={() => setRoute('ats')}
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 cursor-pointer"
              >
                Full ATS Breakdown
              </button>
            )}
          </div>

          {chartData.length > 0 ? (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="atsGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#4F46E5" stopOpacity={0.25} />
                      <stop offset="95%" stopColor="#4F46E5" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="date" tick={{ fontSize: 12, fill: '#64748B' }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: '#64748B' }} />
                  <Tooltip
                    contentStyle={{
                      borderRadius: '8px',
                      border: '1px solid #E2E8F0',
                      fontSize: '12px',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="atsScore"
                    name="ATS Score"
                    stroke="#4F46E5"
                    strokeWidth={2.5}
                    fill="url(#atsGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-64 rounded-lg bg-[#F8F9FC] border border-dashed border-slate-200 flex flex-col items-center justify-center p-6 text-center">
              <FileSearch className="w-8 h-8 text-slate-400 mb-2" />
              <p className="text-sm font-medium text-slate-700">No ATS score history yet</p>
              <p className="text-xs text-slate-500 mt-1 mb-4">
                Upload a resume to generate your first ATS compatibility breakdown.
              </p>
              <button
                type="button"
                onClick={() => setRoute('upload')}
                className="px-3.5 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 cursor-pointer"
              >
                Upload Resume
              </button>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-semibold text-slate-950">
                Priority Resume Suggestions
              </h3>
              <button
                type="button"
                onClick={() => setRoute('improve')}
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 cursor-pointer"
              >
                Improve Sections
              </button>
            </div>

            {suggestions.length > 0 ? (
              <ul className="space-y-3">
                {suggestions.map((item, i) => (
                  <li
                    key={i}
                    className="p-3 rounded-lg bg-[#F8F9FC] border border-slate-200/80 text-xs text-slate-700 leading-relaxed"
                  >
                    <span className="font-mono font-semibold text-indigo-600 mr-2">
                      0{i + 1}.
                    </span>
                    {item}
                  </li>
                ))}
              </ul>
            ) : (
              <div className="p-5 rounded-lg bg-[#F8F9FC] border border-slate-200/80 text-xs text-slate-500 leading-relaxed">
                Suggestions tailored to your actual resume content will appear here once you
                complete an analysis.
              </div>
            )}
          </div>

          {activeReport && (
            <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between">
              <span className="text-xs text-slate-500">
                Active: <strong className="text-slate-800">{activeReport.fileName}</strong>
              </span>
              <button
                type="button"
                onClick={() => downloadAnalysisPdfReport(activeReport, activeJobMatch)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-700 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Export PDF
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Recent History + Recommended Career Direction */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-semibold text-slate-950">Recent Analysis History</h3>
            <button
              type="button"
              onClick={() => setRoute('history')}
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 cursor-pointer"
            >
              View All
            </button>
          </div>

          {reports.length > 0 ? (
            <div className="divide-y divide-slate-100">
              {reports.slice(0, 5).map((rep) => (
                <div
                  key={rep.id}
                  className="py-3 flex items-center justify-between gap-4 hover:bg-slate-50/70 px-2 rounded-lg transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate">{rep.fileName}</p>
                    <p className="text-xs text-slate-500">
                      {rep.candidateName} · {rep.fileType.toUpperCase()} ·{' '}
                      {new Date(rep.createdAtMs).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-4 shrink-0">
                    <span className="font-mono tabular-nums text-sm font-semibold text-indigo-700">
                      {rep.atsScore}/100
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        selectReport(rep);
                        setRoute('analyzer');
                      }}
                      className="text-xs font-semibold text-slate-700 hover:text-indigo-600 cursor-pointer"
                    >
                      Open
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-500 py-4">
              No previous reports found. Upload a resume or create one in the Resume Builder to get
              started.
            </p>
          )}
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-semibold text-slate-950">
              Career &amp; Skills Snapshot
            </h3>
            <Compass className="w-4 h-4 text-indigo-600" />
          </div>

          {detectedSkills.length > 0 ? (
            <>
              <p className="text-xs text-slate-600 mb-3">
                Top technical skill phrases detected in your active resume:
              </p>
              <p className="text-sm text-slate-800 leading-relaxed mb-5">
                {detectedSkills.join(' · ')}
              </p>
            </>
          ) : (
            <p className="text-sm text-slate-500 mb-5">
              Analyze a resume to uncover fitting job roles, skill gaps, and tailored interview
              questions.
            </p>
          )}

          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => setRoute('careers')}
              className="w-full flex items-center justify-between px-4 py-2.5 rounded-lg bg-[#F8F9FC] border border-slate-200 hover:border-indigo-300 text-sm font-medium text-slate-800 transition-colors cursor-pointer"
            >
              <span>Explore Career Role Recommendations</span>
              <ArrowRight className="w-4 h-4 text-indigo-600" />
            </button>
            <button
              type="button"
              onClick={() => setRoute('interview')}
              className="w-full flex items-center justify-between px-4 py-2.5 rounded-lg bg-[#F8F9FC] border border-slate-200 hover:border-indigo-300 text-sm font-medium text-slate-800 transition-colors cursor-pointer"
            >
              <span>Practice Tailored Interview Questions</span>
              <ArrowRight className="w-4 h-4 text-indigo-600" />
            </button>
            <button
              type="button"
              onClick={() => setRoute('builder')}
              className="w-full flex items-center justify-between px-4 py-2.5 rounded-lg bg-[#F8F9FC] border border-slate-200 hover:border-indigo-300 text-sm font-medium text-slate-800 transition-colors cursor-pointer"
            >
              <span>Build New ATS-Friendly Resume</span>
              <ArrowRight className="w-4 h-4 text-indigo-600" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
