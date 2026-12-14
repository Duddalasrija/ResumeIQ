import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Target,
  UploadCloud,
  XCircle,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useApp } from '../context/AppContext';
import { jobMatchApi } from '../lib/api';

const DEMO_JOB_DESCRIPTION = `Software Engineer — Frontend & Full-Stack (New Grad / Early Career)
Location: San Jose, CA (Hybrid)

Responsibilities:
- Build responsive web interfaces using React, TypeScript, and modern CSS frameworks.
- Design and maintain RESTful backend APIs with Node.js, Express, and relational or NoSQL databases.
- Write automated unit and integration tests and participate in code reviews.
- Collaborate closely with product managers and designers to ship reliable features.

Required Qualifications:
- B.S. in Computer Science or related field, or equivalent practical project experience.
- Proficiency in TypeScript, JavaScript, React, and Node.js.
- Experience with SQL (PostgreSQL) or NoSQL databases and Git version control.
- Strong communication and problem-solving skills.

Preferred Qualifications:
- Exposure to Docker, CI/CD pipelines (GitHub Actions), or cloud platforms (AWS / GCP).
- Experience optimizing web performance or accessibility.`;

export const JobMatchView: React.FC = () => {
  const {
    activeReport,
    activeResumeText,
    activeJobMatch,
    jobMatches,
    createJobMatchRecord,
    setActiveJobMatch,
    setRoute,
  } = useApp();

  const [jobDescription, setJobDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!activeReport || !activeResumeText) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-10 text-center max-w-2xl mx-auto">
        <Target className="w-10 h-10 text-indigo-600 mx-auto mb-3" />
        <h2 className="text-lg font-bold text-slate-950">Upload a Resume First</h2>
        <p className="text-sm text-slate-600 mt-1 mb-6">
          To compare your qualifications against a job description, please upload and analyze a
          resume first.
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

  const handleAnalyzeMatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (jobDescription.trim().length < 30) {
      setError('Please paste a full job description (at least 30 characters).');
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const result = await jobMatchApi(activeResumeText, jobDescription);
      await createJobMatchRecord(activeReport.id, result);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Failed to analyze job compatibility. Please retry.'
      );
    } finally {
      setLoading(false);
    }
  };

  const currentMatch = activeJobMatch?.matchPayload || null;

  const comparisonChartData = currentMatch
    ? [
        {
          label: 'Matched',
          count: currentMatch.skillComparison.filter((s) => s.candidateStatus === 'Matched').length,
          fill: '#16A34A',
        },
        {
          label: 'Partial',
          count: currentMatch.skillComparison.filter((s) => s.candidateStatus === 'Partial').length,
          fill: '#D97706',
        },
        {
          label: 'Missing',
          count: currentMatch.skillComparison.filter((s) => s.candidateStatus === 'Missing').length,
          fill: '#DC2626',
        },
      ]
    : [];

  return (
    <div className="space-y-6">
      {/* Input Panel */}
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-lg font-bold text-slate-950">Job Description Match Analyzer</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Comparing against: <strong className="text-slate-800">{activeReport.fileName}</strong>
            </p>
          </div>
          <button
            type="button"
            onClick={() => setJobDescription(DEMO_JOB_DESCRIPTION)}
            className="px-3 py-1.5 rounded-lg border border-slate-200 bg-[#F8F9FC] hover:bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer"
          >
            Load Sample Job Description (Demo)
          </button>
        </div>

        <form onSubmit={handleAnalyzeMatch} className="space-y-4">
          <textarea
            value={jobDescription}
            onChange={(e) => setJobDescription(e.target.value)}
            rows={7}
            placeholder="Paste the complete job title, responsibilities, and required/preferred qualifications here..."
            className="w-full rounded-xl border border-slate-200 bg-[#F8F9FC] p-4 text-sm text-slate-800 leading-relaxed focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:bg-white"
          />

          {error && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 flex items-start gap-2 text-xs text-rose-800">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-4">
            {jobMatches.length > 0 && (
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-500">Saved comparisons:</span>
                <select
                  aria-label="Select previous job match"
                  value={activeJobMatch?.id || ''}
                  onChange={(e) => {
                    const found = jobMatches.find((m) => m.id === e.target.value);
                    if (found) setActiveJobMatch(found);
                  }}
                  className="text-xs font-medium border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white text-slate-700"
                >
                  {jobMatches.map((jm) => (
                    <option key={jm.id} value={jm.id}>
                      {jm.jobTitle} ({jm.compatibilityScore}%)
                    </option>
                  ))}
                </select>
              </div>
            )}

            <button
              type="submit"
              disabled={loading || jobDescription.trim().length < 30}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-sm font-semibold hover:from-indigo-700 hover:to-violet-700 disabled:opacity-60 transition-all cursor-pointer ml-auto"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Comparing Resume &amp; JD...
                </>
              ) : (
                'Analyze Job Compatibility'
              )}
            </button>
          </div>
        </form>
      </div>

      {/* Results */}
      {currentMatch && (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-center items-center text-center">
              <p className="text-xs font-semibold text-slate-500 mb-2">
                Estimated Job Compatibility
              </p>
              <div className="text-5xl font-extrabold font-mono tabular-nums text-indigo-600 my-2">
                {currentMatch.compatibilityScore}%
              </div>
              <p className="text-sm font-semibold text-slate-900 mt-1">
                {currentMatch.jobTitle}
              </p>
              <p className="text-xs text-slate-500 mt-2 leading-relaxed">
                Grounded strictly in your current resume—suggestions highlight existing truthful
                strengths and honest gaps.
              </p>
            </div>

            <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-6">
              <h3 className="text-base font-semibold text-slate-950 mb-1">
                Required vs. Candidate Skill Coverage
              </h3>
              <p className="text-xs text-slate-500 mb-4">
                Count of job description requirements matched, partially covered, or missing
              </p>
              <div className="h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={comparisonChartData} margin={{ top: 8, right: 16, left: -16, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                    <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#475569' }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748B' }} />
                    <Tooltip
                      contentStyle={{
                        borderRadius: '8px',
                        border: '1px solid #E2E8F0',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="count" name="Requirements" radius={[4, 4, 0, 0]} barSize={44}>
                      {comparisonChartData.map((entry, idx) => (
                        <Cell key={idx} fill={entry.fill} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Visual Skill Comparison Matrix */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 overflow-x-auto">
            <h3 className="text-base font-semibold text-slate-950 mb-4">
              Required Skills vs. Candidate Evidence
            </h3>
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-500">
                  <th className="py-2.5 pr-4 font-semibold">Requirement</th>
                  <th className="py-2.5 pr-4 font-semibold">Category</th>
                  <th className="py-2.5 pr-4 font-semibold">Priority</th>
                  <th className="py-2.5 pr-4 font-semibold">Status</th>
                  <th className="py-2.5 font-semibold">Evidence in Resume</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {currentMatch.skillComparison.map((row, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/70">
                    <td className="py-3 pr-4 font-medium text-slate-900">{row.skill}</td>
                    <td className="py-3 pr-4 text-xs text-slate-600">{row.category}</td>
                    <td className="py-3 pr-4 text-xs text-slate-600">{row.requiredImportance}</td>
                    <td className="py-3 pr-4">
                      <span
                        className={`inline-flex items-center gap-1 text-xs font-semibold ${
                          row.candidateStatus === 'Matched'
                            ? 'text-emerald-700'
                            : row.candidateStatus === 'Partial'
                              ? 'text-amber-700'
                              : 'text-rose-700'
                        }`}
                      >
                        {row.candidateStatus === 'Matched' && (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        )}
                        {row.candidateStatus === 'Missing' && <XCircle className="w-3.5 h-3.5" />}
                        {row.candidateStatus}
                      </span>
                    </td>
                    <td className="py-3 text-xs text-slate-600 leading-relaxed">
                      {row.evidenceInResume}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Skills & Keywords Breakdown */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <h3 className="text-base font-semibold text-slate-950">Skills Alignment</h3>
              <div>
                <p className="text-xs font-semibold text-emerald-700 mb-1">
                  Matching Technical Skills
                </p>
                <p className="text-sm text-slate-700">
                  {currentMatch.matchingTechnicalSkills.join(' · ') || 'None detected'}
                </p>
              </div>
              <div>
                <p className="text-xs font-semibold text-rose-700 mb-1">
                  Missing Technical Skills
                </p>
                <p className="text-sm text-slate-700">
                  {currentMatch.missingTechnicalSkills.join(' · ') || 'None'}
                </p>
              </div>
              <div className="pt-2 border-t border-slate-100">
                <p className="text-xs font-semibold text-emerald-700 mb-1">
                  Matching Soft Skills
                </p>
                <p className="text-sm text-slate-700">
                  {currentMatch.matchingSoftSkills.join(' · ') || 'None explicitly listed'}
                </p>
              </div>
              <div>
                <p className="text-xs font-semibold text-amber-700 mb-1">Missing Soft Skills</p>
                <p className="text-sm text-slate-700">
                  {currentMatch.missingSoftSkills.join(' · ') || 'None'}
                </p>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <h3 className="text-base font-semibold text-slate-950">Keywords &amp; Relevance</h3>
              <div>
                <p className="text-xs font-semibold text-emerald-700 mb-1">
                  Important Keywords Found
                </p>
                <p className="text-sm text-slate-700">
                  {currentMatch.keywordsFound.join(' · ') || 'None'}
                </p>
              </div>
              <div>
                <p className="text-xs font-semibold text-rose-700 mb-1">
                  Important Keywords Missing
                </p>
                <p className="text-sm text-slate-700">
                  {currentMatch.keywordsMissing.join(' · ') || 'None'}
                </p>
              </div>
              <div className="pt-2 border-t border-slate-100">
                <p className="text-xs font-semibold text-slate-700 mb-1">
                  Relevant Experience &amp; Projects
                </p>
                <ul className="space-y-1 text-xs text-slate-600">
                  {[...currentMatch.relevantExperience, ...currentMatch.relevantProjects].map(
                    (item, i) => (
                      <li key={i}>• {item}</li>
                    )
                  )}
                </ul>
              </div>
            </div>
          </div>

          {/* Alignment Suggestions */}
          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <h3 className="text-base font-semibold text-slate-950 mb-3">
              Suggestions to Improve Alignment (Truthful Framing)
            </h3>
            <ul className="space-y-2 text-sm text-slate-700">
              {currentMatch.alignmentSuggestions.map((sug, i) => (
                <li key={i} className="leading-relaxed">
                  • {sug}
                </li>
              ))}
            </ul>
          </div>
        </>
      )}
    </div>
  );
};
