import React from 'react';
import {
  AlertTriangle,
  Award,
  Briefcase,
  CheckCircle2,
  Download,
  FileSearch,
  FolderGit2,
  GraduationCap,
  Mail,
  MapPin,
  PenTool,
  Phone,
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
import { downloadAnalysisPdfReport } from '../lib/exporters';

export const ResumeAnalyzerView: React.FC = () => {
  const { activeReport, activeJobMatch, setRoute } = useApp();

  if (!activeReport) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-10 text-center max-w-2xl mx-auto">
        <FileSearch className="w-10 h-10 text-indigo-600 mx-auto mb-3" />
        <h2 className="text-lg font-bold text-slate-950">No Resume Analyzed Yet</h2>
        <p className="text-sm text-slate-600 mt-1 mb-6">
          Upload a PDF or DOCX resume to inspect extracted sections, strengths, weaknesses, and
          actionable recommendations.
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

  const p = activeReport.analysisPayload;
  const chartData = p.areaEvaluations.map((a) => ({
    area: a.area.length > 18 ? a.area.slice(0, 17) + '…' : a.area,
    fullArea: a.area,
    score: a.score,
  }));

  return (
    <div className="space-y-6">
      {/* Header Summary Card */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div>
          <p className="text-xs font-medium text-indigo-600 mb-1">
            Local heuristic analysis · {activeReport.fileName}
          </p>
          <h2 className="text-2xl font-bold text-slate-950">
            {p.candidateName || 'Candidate Profile'}
          </h2>
          <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-slate-600">
            {p.contactDetails.email && (
              <span className="inline-flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-slate-400" />
                {p.contactDetails.email}
              </span>
            )}
            {p.contactDetails.phone && (
              <span className="inline-flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-slate-400" />
                {p.contactDetails.phone}
              </span>
            )}
            {p.contactDetails.location && (
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-slate-400" />
                {p.contactDetails.location}
              </span>
            )}
            {p.contactDetails.linkedin && <span>LinkedIn: {p.contactDetails.linkedin}</span>}
            {p.contactDetails.githubOrPortfolio && (
              <span>Portfolio: {p.contactDetails.githubOrPortfolio}</span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div className="px-4 py-2 rounded-lg bg-[#F8F9FC] border border-slate-200 text-center">
            <p className="text-[11px] text-slate-500">ATS Estimate</p>
            <p className="text-lg font-bold text-indigo-600 font-mono tabular-nums">
              {activeReport.atsScore}/100
            </p>
          </div>
          <button
            type="button"
            onClick={() => setRoute('improve')}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 cursor-pointer"
          >
            <PenTool className="w-3.5 h-3.5" />
            Improve Sections
          </button>
          <button
            type="button"
            onClick={() => downloadAnalysisPdfReport(activeReport, activeJobMatch)}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-slate-200 bg-white text-slate-800 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Download PDF
          </button>
        </div>
      </div>

      {/* 8-Area Evaluation Chart & List */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6">
          <h3 className="text-base font-semibold text-slate-950 mb-1">
            Eight-Area Quality Evaluation
          </h3>
          <p className="text-xs text-slate-500 mb-4">
            Scores out of 100 grounded strictly in your uploaded resume content
          </p>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData}
                layout="vertical"
                margin={{ top: 4, right: 16, left: 10, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748B' }} />
                <YAxis
                  dataKey="area"
                  type="category"
                  width={130}
                  tick={{ fontSize: 11, fill: '#334155' }}
                />
                <Tooltip
                  formatter={(value: unknown) => [`${value}/100`, 'Score']}
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid #E2E8F0',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="score" fill="#4F46E5" radius={[0, 4, 4, 0]} barSize={18} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6">
          <h3 className="text-base font-semibold text-slate-950 mb-4">Detailed Area Findings</h3>
          <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
            {p.areaEvaluations.map((ev, idx) => (
              <div
                key={idx}
                className="p-3.5 rounded-lg bg-[#F8F9FC] border border-slate-200/80"
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="text-sm font-semibold text-slate-900">{ev.area}</span>
                  <span
                    className={`text-xs font-mono font-semibold tabular-nums ${
                      ev.status === 'Strong'
                        ? 'text-emerald-700'
                        : ev.status === 'Good'
                          ? 'text-green-700'
                          : ev.status === 'Average' || ev.status === 'Needs Improvement' || ev.status === 'Needs Polish'
                            ? 'text-amber-700'
                            : 'text-rose-700'
                    }`}
                  >
                    {ev.score}/100 · {ev.status}
                  </span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">{ev.findings}</p>
                {!!ev.evidence?.length && <p className="mt-1 text-xs text-slate-500">Evidence: {ev.evidence.join(' · ')}</p>}
                {ev.recommendation && <p className="mt-1 text-xs font-medium text-indigo-700">Next: {ev.recommendation}</p>}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Strengths, Weaknesses, Missing Info, Actionable Suggestions */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <h3 className="text-base font-semibold text-slate-950 flex items-center gap-2 mb-3">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            Resume Strengths
          </h3>
          <ul className="space-y-2.5 text-sm text-slate-700">
            {p.strengths.map((s, i) => (
              <li key={i} className="leading-relaxed">
                • {s}
              </li>
            ))}
          </ul>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <h3 className="text-base font-semibold text-slate-950 flex items-center gap-2 mb-3">
            <AlertTriangle className="w-4 h-4 text-amber-600" />
            Weaknesses &amp; Gaps
          </h3>
          <ul className="space-y-2.5 text-sm text-slate-700">
            {p.weaknesses.map((w, i) => (
              <li key={i} className="leading-relaxed">
                • {w}
              </li>
            ))}
          </ul>
          {p.missingInformation.length > 0 && (
            <div className="mt-4 pt-4 border-t border-slate-100">
              <p className="text-xs font-semibold text-slate-800 mb-2">
                Not Detected in Extracted Text
              </p>
              <ul className="space-y-1.5 text-xs text-slate-600">
                {p.missingInformation.map((m, i) => (
                  <li key={i}>• {m}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      {/* Recommendations */}
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <h3 className="text-base font-semibold text-slate-950 mb-4">
          Improvement Recommendations &amp; Next Actions
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[...p.improvementRecommendations, ...p.actionableSuggestions].map((rec, i) => (
            <div
              key={i}
              className="p-3.5 rounded-lg bg-[#F8F9FC] border border-slate-200/80 text-sm text-slate-700 leading-relaxed"
            >
              <span className="font-mono text-xs font-semibold text-indigo-600 mr-2">
                {String(i + 1).padStart(2, '0')}.
              </span>
              {rec}
            </div>
          ))}
        </div>
      </div>

      {/* Parsed Resume Entities */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
        <h3 className="text-base font-semibold text-slate-950 border-b border-slate-100 pb-3">
          Extracted Resume Content
        </h3>

        {p.professionalSummary && (
          <div>
            <h4 className="text-xs font-semibold text-slate-500 mb-1.5">Professional Summary</h4>
            <p className="text-sm text-slate-800 leading-relaxed">{p.professionalSummary}</p>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <h4 className="text-xs font-semibold text-slate-500 mb-1.5">
              Technical Skills ({p.technicalSkills.length})
            </h4>
            <p className="text-sm text-slate-800 leading-relaxed">
              {p.technicalSkills.length ? p.technicalSkills.join(' · ') : 'None detected'}
            </p>
          </div>
          <div>
            <h4 className="text-xs font-semibold text-slate-500 mb-1.5">
              Soft Skills ({p.softSkills.length})
            </h4>
            <p className="text-sm text-slate-800 leading-relaxed">
              {p.softSkills.length ? p.softSkills.join(' · ') : 'None explicitly listed'}
            </p>
          </div>
        </div>

        {!!p.positionsOfResponsibility?.length && (
          <div>
            <h4 className="text-xs font-semibold text-slate-500 mb-2">Positions of Responsibility</h4>
            <ul className="space-y-1 text-xs text-slate-700">{p.positionsOfResponsibility.map((item, i) => <li key={i}>• {item.role}{item.company ? ` · ${item.company}` : ''}{item.duration ? ` · ${item.duration}` : ''}{item.highlights.length ? ` — ${item.highlights.join(' ')}` : ''}</li>)}</ul>
          </div>
        )}
        {!!p.publications?.length && (
          <div>
            <h4 className="text-xs font-semibold text-slate-500 mb-2">Publications &amp; Presentations</h4>
            <ul className="space-y-1 text-xs text-slate-700">{p.publications.map((item, i) => <li key={i}>• {item}</li>)}</ul>
          </div>
        )}
        {!!p.otherInformation?.length && (
          <div>
            <h4 className="text-xs font-semibold text-slate-500 mb-2">Other Information</h4>
            <ul className="space-y-1 text-xs text-slate-700">{p.otherInformation.map((item, i) => <li key={i}>• {item}</li>)}</ul>
          </div>
        )}
        {!!p.analysisNotes?.length && <p className="text-xs text-slate-500 border-t pt-3">{p.analysisNotes.join(' ')}</p>}

        {(p.workExperience.length > 0 || p.internships.length > 0) && (
          <div className="space-y-4">
            <h4 className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
              <Briefcase className="w-3.5 h-3.5" />
              Work &amp; Internship Experience
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[...p.workExperience, ...p.internships].map((exp, idx) => (
                <div key={idx} className="p-4 rounded-lg bg-[#F8F9FC] border border-slate-200/80">
                  <p className="text-sm font-semibold text-slate-900">
                    {exp.role} · {exp.company}
                  </p>
                  <p className="text-xs text-slate-500 mb-2">
                    {exp.duration}
                    {exp.location ? ` · ${exp.location}` : ''}
                  </p>
                  <ul className="space-y-1 text-xs text-slate-700">
                    {exp.highlights.map((h, hi) => (
                      <li key={hi}>• {h}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        )}

        {p.projects.length > 0 && (
          <div className="space-y-3">
            <h4 className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
              <FolderGit2 className="w-3.5 h-3.5" />
              Projects
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {p.projects.map((proj, idx) => (
                <div key={idx} className="p-4 rounded-lg bg-[#F8F9FC] border border-slate-200/80">
                  <p className="text-sm font-semibold text-slate-900">{proj.name}</p>
                  {proj.technologies.length > 0 && (
                    <p className="text-xs text-indigo-700 mt-0.5 mb-2">
                      {proj.technologies.join(' · ')}
                    </p>
                  )}
                  <ul className="space-y-1 text-xs text-slate-700">
                    {proj.highlights.map((h, hi) => (
                      <li key={hi}>• {h}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <h4 className="text-xs font-semibold text-slate-500 flex items-center gap-1.5 mb-2">
              <GraduationCap className="w-3.5 h-3.5" />
              Education
            </h4>
            {p.education.length > 0 ? (
              <div className="space-y-2">
                {p.education.map((ed, idx) => (
                  <div key={idx} className="text-sm text-slate-800">
                    <p className="font-semibold">
                      {ed.degree}
                      {ed.field ? ` in ${ed.field}` : ''}
                    </p>
                    <p className="text-xs text-slate-500">
                      {ed.institution} · {ed.duration}
                      {ed.gpaOrGrade ? ` · ${ed.gpaOrGrade}` : ''}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500">No education section found.</p>
            )}
          </div>

          <div>
            <h4 className="text-xs font-semibold text-slate-500 flex items-center gap-1.5 mb-2">
              <Award className="w-3.5 h-3.5" />
              Certifications &amp; Achievements
            </h4>
            {p.certifications.length + p.achievements.length > 0 ? (
              <ul className="space-y-1 text-xs text-slate-700">
                {[...p.certifications, ...p.achievements].map((item, idx) => (
                  <li key={idx}>• {item}</li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-slate-500">No certifications or achievements found.</p>
            )}
            {!!p.activities?.length && (
              <div className="mt-4">
                <h5 className="mb-2 text-xs font-semibold text-slate-500">Activities</h5>
                <ul className="space-y-1 text-xs text-slate-700">
                  {p.activities.map((item, idx) => <li key={idx}>• {item}</li>)}
                </ul>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
