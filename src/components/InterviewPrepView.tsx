import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Loader2,
  MessageSquareText,
  Send,
  UploadCloud,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { interviewFeedbackApi, interviewPrepApi } from '../lib/api';
import type {
  InterviewFeedbackPayload,
  InterviewQuestionItem,
} from '../types/resume';

type CategoryFilter = 'All' | 'Technical' | 'HR' | 'Project' | 'Skill';

export const InterviewPrepView: React.FC = () => {
  const { activeReport, activeResumeText, setRoute } = useApp();
  const [jobDescription, setJobDescription] = useState('');
  const [questions, setQuestions] = useState<InterviewQuestionItem[]>([]);
  const [filter, setFilter] = useState<CategoryFilter>('All');
  const [expandedAnswer, setExpandedAnswer] = useState<Record<string, boolean>>({});
  const [practiceAnswers, setPracticeAnswers] = useState<Record<string, string>>({});
  const [feedbackMap, setFeedbackMap] = useState<Record<string, InterviewFeedbackPayload>>({});
  const [feedbackLoading, setFeedbackLoading] = useState<Record<string, boolean>>({});
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [avatarFailed, setAvatarFailed] = useState(false);

  if (!activeReport || !activeResumeText) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-10 text-center max-w-2xl mx-auto">
        <MessageSquareText className="w-10 h-10 text-indigo-600 mx-auto mb-3" />
        <h2 className="text-lg font-bold text-slate-950">Upload a Resume First</h2>
        <p className="text-sm text-slate-600 mt-1 mb-6">
          Generate technical, HR, project, and skill-based interview questions tailored to your
          resume.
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

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setGenerating(true);
    try {
      const res = await interviewPrepApi(activeResumeText, jobDescription);
      setQuestions(res.questions);
      setExpandedAnswer({});
      setFeedbackMap({});
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to generate interview questions.'
      );
    } finally {
      setGenerating(false);
    }
  };

  const handleRequestFeedback = async (q: InterviewQuestionItem) => {
    const ans = (practiceAnswers[q.id] || '').trim();
    if (ans.length < 15) {
      setError('Please write a brief answer (at least 15 characters) before requesting feedback.');
      return;
    }
    setError(null);
    setFeedbackLoading((p) => ({ ...p, [q.id]: true }));
    try {
      const fb = await interviewFeedbackApi({
        question: q.question,
        userAnswer: ans,
        resumeText: activeResumeText,
        jobDescription,
      });
      setFeedbackMap((p) => ({ ...p, [q.id]: fb }));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to evaluate your answer. Please retry.'
      );
    } finally {
      setFeedbackLoading((p) => ({ ...p, [q.id]: false }));
    }
  };

  const visibleQuestions =
    filter === 'All' ? questions : questions.filter((q) => q.category === filter);

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4 mb-5">
          {!avatarFailed ? (
            <img
              src="/src/assets/images/avatar_career_coach_1797239420686.jpg"
              alt="Interview Coach"
              referrerPolicy="no-referrer"
              onError={() => setAvatarFailed(true)}
              className="w-12 h-12 rounded-full object-cover border border-slate-200 shrink-0"
            />
          ) : (
            <div className="w-12 h-12 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center shrink-0">
              <MessageSquareText className="w-5 h-5" />
            </div>
          )}
          <div>
            <h2 className="text-lg font-bold text-slate-950">
              AI Interview Preparation &amp; Practice Coach
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Grounded in <strong>{activeReport.fileName}</strong>. Optionally add a target job
              description for role-specific screening questions.
            </p>
          </div>
        </div>

        <form onSubmit={handleGenerate} className="space-y-4">
          <textarea
            rows={4}
            value={jobDescription}
            onChange={(e) => setJobDescription(e.target.value)}
            placeholder="Optional: Paste a target job description to tailor technical and behavioral questions..."
            className="w-full rounded-xl border border-slate-200 bg-[#F8F9FC] p-3.5 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:bg-white"
          />

          {error && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 flex items-start gap-2 text-xs text-rose-800">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={generating}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-sm font-semibold hover:from-indigo-700 hover:to-violet-700 disabled:opacity-60 cursor-pointer"
          >
            {generating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Generating Questions...
              </>
            ) : (
              'Generate Tailored Interview Questions'
            )}
          </button>
        </form>
      </div>

      {questions.length > 0 && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-base font-semibold text-slate-950">
              Practice Questions ({visibleQuestions.length})
            </h3>
            <div className="flex items-center gap-1 p-1 bg-white border border-slate-200 rounded-lg">
              {(['All', 'Technical', 'HR', 'Project', 'Skill'] as CategoryFilter[]).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setFilter(cat)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    filter === cat
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-600 hover:text-slate-950'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {visibleQuestions.map((q, idx) => {
            const showSuggested = Boolean(expandedAnswer[q.id]);
            const fb = feedbackMap[q.id];
            const isEvaluating = Boolean(feedbackLoading[q.id]);

            return (
              <div
                key={q.id}
                className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-medium text-indigo-600 mb-1">
                      Question {idx + 1} · {q.category}
                    </p>
                    <h4 className="text-base font-semibold text-slate-950">{q.question}</h4>
                    <p className="text-xs text-slate-500 mt-1">
                      Resume context: {q.contextFromResume}
                    </p>
                  </div>
                </div>

                {/* Practice Answer Box */}
                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-slate-700">
                    Your Practice Answer
                  </label>
                  <textarea
                    rows={3}
                    value={practiceAnswers[q.id] || ''}
                    onChange={(e) =>
                      setPracticeAnswers((p) => ({ ...p, [q.id]: e.target.value }))
                    }
                    placeholder="Draft how you would answer this question in an interview..."
                    className="w-full rounded-lg border border-slate-200 bg-[#F8F9FC] p-3 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:bg-white"
                  />
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedAnswer((p) => ({ ...p, [q.id]: !p[q.id] }))
                      }
                      className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-slate-950 cursor-pointer"
                    >
                      {showSuggested ? (
                        <>
                          <ChevronUp className="w-4 h-4" />
                          Hide Suggested Answer
                        </>
                      ) : (
                        <>
                          <ChevronDown className="w-4 h-4" />
                          View Suggested Answer &amp; Explanation
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      disabled={isEvaluating}
                      onClick={() => handleRequestFeedback(q)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 disabled:opacity-60 cursor-pointer"
                    >
                      {isEvaluating ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          Evaluating...
                        </>
                      ) : (
                        <>
                          <Send className="w-3.5 h-3.5" />
                          Get AI Feedback
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Suggested Answer */}
                {showSuggested && (
                  <div className="p-4 rounded-lg bg-[#EEF0FB]/60 border border-indigo-200 space-y-2">
                    <p className="text-xs font-semibold text-indigo-900">
                      Suggested Answer Framework
                    </p>
                    <p className="text-sm text-slate-800 leading-relaxed">{q.suggestedAnswer}</p>
                    <p className="text-xs text-slate-600 pt-1 border-t border-indigo-200/70">
                      <strong>Why interviewers ask this:</strong> {q.explanation}
                    </p>
                  </div>
                )}

                {/* Practice Feedback */}
                {fb && (
                  <div className="p-4 rounded-lg bg-[#F8F9FC] border border-slate-200 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <span className="text-xs font-semibold text-slate-900 inline-flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        Answer Evaluation
                      </span>
                      <span className="text-xs font-mono font-semibold tabular-nums text-indigo-700">
                        Clarity: {fb.clarityScore}/100 · Relevance: {fb.relevanceScore}/100
                      </span>
                    </div>
                    <p className="text-xs text-slate-700 leading-relaxed">
                      {fb.constructiveFeedback}
                    </p>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                      <div>
                        <p className="font-semibold text-emerald-700 mb-1">Strengths</p>
                        <ul className="space-y-1 text-slate-600">
                          {fb.strengths.map((s, si) => (
                            <li key={si}>• {s}</li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <p className="font-semibold text-amber-700 mb-1">To Improve</p>
                        <ul className="space-y-1 text-slate-600">
                          {fb.improvements.map((im, ii) => (
                            <li key={ii}>• {im}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                    <div className="pt-2 border-t border-slate-200">
                      <p className="text-xs font-semibold text-slate-800 mb-1">
                        Refined Example Version
                      </p>
                      <p className="text-xs text-slate-700 leading-relaxed">
                        {fb.refinedExampleAnswer}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
