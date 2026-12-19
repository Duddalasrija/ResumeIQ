import React, { useState } from 'react';
import {
  Download,
  ExternalLink,
  History,
  Trash2,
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

export const HistoryView: React.FC = () => {
  const {
    reports,
    jobMatches,
    activeReport,
    selectReport,
    removeReportRecord,
    setRoute,
  } = useApp();

  const [compareA, setCompareA] = useState<string>(reports[0]?.id || '');
  const [compareB, setCompareB] = useState<string>(reports[1]?.id || '');
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const repA = reports.find((r) => r.id === compareA) || reports[0] || null;
  const repB = reports.find((r) => r.id === compareB) || reports[1] || null;

  const comparisonData =
    repA && repB
      ? repA.analysisPayload.atsEvaluation.categories.map((cat, idx) => ({
          category:
            cat.category.length > 16 ? cat.category.slice(0, 15) + '…' : cat.category,
          versionA: cat.maxScore > 0 ? Math.round((cat.score / cat.maxScore) * 100) : 0,
          versionB:
            repB.analysisPayload.atsEvaluation.categories[idx]?.maxScore > 0
              ? Math.round(
                  (repB.analysisPayload.atsEvaluation.categories[idx].score /
                    repB.analysisPayload.atsEvaluation.categories[idx].maxScore) *
                    100
                )
              : 0,
        }))
      : [];

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    setDeleteError(null);
    try {
      await removeReportRecord(id);
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : 'Unable to delete this report. Please retry.');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-950">Analysis History</h2>
          <p className="text-xs text-slate-500 mt-1">
            Review past resume versions, compare ATS scores, export PDFs, or remove old records.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setRoute('upload')}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 cursor-pointer"
        >
          <UploadCloud className="w-4 h-4" />
          Upload New Version
        </button>
      </div>

      {deleteError && <div role="alert" className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800">{deleteError}</div>}

      {/* Version Comparison */}
      {reports.length >= 2 && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-semibold text-slate-950">
                Compare Previous ATS Scores
              </h3>
              <p className="text-xs text-slate-500">
                Side-by-side category comparison (% of max category weight)
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <select
                value={repA?.id || ''}
                onChange={(e) => setCompareA(e.target.value)}
                aria-label="Compare version A"
                className="text-xs border border-slate-200 rounded-lg px-2.5 py-1.5 bg-[#F8F9FC]"
              >
                {reports.map((r) => (
                  <option key={r.id} value={r.id}>
                    A: {r.fileName} ({r.atsScore})
                  </option>
                ))}
              </select>
              <select
                value={repB?.id || ''}
                onChange={(e) => setCompareB(e.target.value)}
                aria-label="Compare version B"
                className="text-xs border border-slate-200 rounded-lg px-2.5 py-1.5 bg-[#F8F9FC]"
              >
                {reports.map((r) => (
                  <option key={r.id} value={r.id}>
                    B: {r.fileName} ({r.atsScore})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {repA && repB && (
            <>
              <div className="flex flex-wrap items-center gap-6 text-xs">
                <span>
                  Version A: <strong className="font-mono">{repA.atsScore}/100</strong>
                </span>
                <span>
                  Version B: <strong className="font-mono">{repB.atsScore}/100</strong>
                </span>
                <span className="font-mono font-semibold text-indigo-700">
                  Difference: {repA.atsScore - repB.atsScore >= 0 ? '+' : ''}
                  {repA.atsScore - repB.atsScore} pts
                </span>
              </div>

              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={comparisonData}
                    margin={{ top: 8, right: 16, left: -16, bottom: 20 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                    <XAxis
                      dataKey="category"
                      tick={{ fontSize: 10, fill: '#475569' }}
                      interval={0}
                      angle={-15}
                      textAnchor="end"
                      height={45}
                    />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748B' }} />
                    <Tooltip
                      contentStyle={{
                        borderRadius: '8px',
                        border: '1px solid #E2E8F0',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="versionA" name={repA.fileName} fill="#4F46E5" radius={[3, 3, 0, 0]} />
                    <Bar dataKey="versionB" name={repB.fileName} fill="#94A3B8" radius={[3, 3, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </>
          )}
        </div>
      )}

      {/* Saved Reports Table */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 overflow-x-auto">
        {reports.length > 0 ? (
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500">
                <th className="py-2.5 pr-4 font-semibold">Resume File</th>
                <th className="py-2.5 pr-4 font-semibold">Candidate</th>
                <th className="py-2.5 pr-4 font-semibold">Date</th>
                <th className="py-2.5 pr-4 font-semibold">ATS Score</th>
                <th className="py-2.5 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {reports.map((rep) => {
                const linkedJob = jobMatches.find((jm) => jm.reportId === rep.id) || null;
                const isActive = activeReport?.id === rep.id;
                return (
                  <tr
                    key={rep.id}
                    className={isActive ? 'bg-indigo-50/40' : 'hover:bg-slate-50/70'}
                  >
                    <td className="py-3 pr-4">
                      <p className="font-medium text-slate-900">{rep.fileName}</p>
                      <p className="text-[11px] text-slate-500">
                        {rep.fileType.toUpperCase()} ·{' '}
                        {rep.extractedTextStored ? 'Text stored' : 'Summary only'}
                      </p>
                    </td>
                    <td className="py-3 pr-4 text-xs text-slate-700">{rep.candidateName}</td>
                    <td className="py-3 pr-4 text-xs text-slate-600 font-mono tabular-nums">
                      {new Date(rep.createdAtMs).toLocaleDateString()}
                    </td>
                    <td className="py-3 pr-4 font-mono font-bold tabular-nums text-indigo-700">
                      {rep.atsScore}/100
                    </td>
                    <td className="py-3 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            selectReport(rep);
                            setRoute('analyzer');
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          Open
                        </button>
                        <button
                          type="button"
                          onClick={() => downloadAnalysisPdfReport(rep, linkedJob)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                          aria-label="Download PDF report"
                        >
                          <Download className="w-3.5 h-3.5" />
                          PDF
                        </button>
                        <button
                          type="button"
                          disabled={deletingId === rep.id}
                          onClick={() => handleDelete(rep.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-rose-200 bg-white text-xs font-medium text-rose-600 hover:bg-rose-50 disabled:opacity-50 cursor-pointer"
                          aria-label="Delete report"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : (
          <div className="py-10 text-center">
            <History className="w-9 h-9 text-slate-400 mx-auto mb-2" />
            <p className="text-sm font-medium text-slate-700">No analysis history yet</p>
            <p className="text-xs text-slate-500 mt-1">
              Reports you generate will be saved privately to your account.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
