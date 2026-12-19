import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, signOut as fbSignOut, type User } from 'firebase/auth';
import { auth } from '../lib/firebase';
import {
  deleteAllUserSavedRecords,
  deleteResumeDraft,
  deleteResumeReport,
  ensureUserProfile,
  listImprovements,
  listJobMatches,
  listResumeDrafts,
  listUserReports,
  markImprovementApplied,
  saveImprovement,
  saveJobMatch,
  saveResumeDraft,
  saveResumeReport,
  updateUserProfile,
} from '../lib/firestoreService';
import type {
  AppRoute,
  BuilderResumeData,
  ImprovementRecord,
  JobMatchPayload,
  JobMatchRecord,
  ResumeAnalysisPayload,
  ResumeDraftRecord,
  ResumeReportRecord,
  ResumeTemplateId,
  UserProfile,
} from '../types/resume';

interface AppContextValue {
  route: AppRoute;
  setRoute: (r: AppRoute) => void;
  authReady: boolean;
  user: User | null;
  profile: UserProfile | null;
  dataLoading: boolean;
  dataError: string | null;
  reports: ResumeReportRecord[];
  jobMatches: JobMatchRecord[];
  improvements: ImprovementRecord[];
  drafts: ResumeDraftRecord[];
  activeReport: ResumeReportRecord | null;
  activeResumeText: string;
  activeJobMatch: JobMatchRecord | null;
  selectReport: (report: ResumeReportRecord, rawTextOverride?: string) => void;
  setActiveResumeText: (text: string) => void;
  setActiveJobMatch: (jm: JobMatchRecord | null) => void;
  createReportRecord: (params: {
    fileName: string;
    fileType: 'pdf' | 'docx' | 'builder';
    fileSize: number;
    extractedText: string;
    analysisPayload: ResumeAnalysisPayload;
  }) => Promise<ResumeReportRecord>;
  removeReportRecord: (reportId: string) => Promise<void>;
  createJobMatchRecord: (
    reportId: string,
    payload: JobMatchPayload
  ) => Promise<JobMatchRecord>;
  createImprovementRecord: (params: {
    reportId: string;
    section: string;
    originalContent: string;
    improvedContent: string;
    explanation: string;
    applied?: boolean;
  }) => Promise<ImprovementRecord>;
  toggleImprovementApplied: (id: string, applied: boolean) => Promise<void>;
  saveDraftRecord: (params: {
    id?: string;
    title: string;
    templateId: ResumeTemplateId;
    resumeData: BuilderResumeData;
  }) => Promise<ResumeDraftRecord>;
  removeDraftRecord: (draftId: string) => Promise<void>;
  saveProfileSettings: (
    updates: Pick<UserProfile, 'displayName' | 'targetRole' | 'experienceLevel' | 'storeResumeText'>
  ) => Promise<void>;
  purgeAllUserData: () => Promise<void>;
  refreshUserData: () => Promise<void>;
  logout: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function reconstructTextFromReport(report: ResumeReportRecord): string {
  if (report.extractedText && report.extractedText.trim().length > 40) {
    return report.extractedText;
  }
  const p = report.analysisPayload;
  const parts: string[] = [];
  if (p.candidateName) parts.push(p.candidateName);
  const contacts = [
    p.contactDetails?.email,
    p.contactDetails?.phone,
    p.contactDetails?.location,
    p.contactDetails?.linkedin,
    p.contactDetails?.githubOrPortfolio,
  ].filter(Boolean);
  if (contacts.length) parts.push(contacts.join(' | '));
  if (p.professionalSummary) parts.push(`SUMMARY\n${p.professionalSummary}`);
  if (p.technicalSkills.length) parts.push(`TECHNICAL SKILLS\n${p.technicalSkills.join(', ')}`);
  if (p.softSkills.length) parts.push(`SOFT SKILLS\n${p.softSkills.join(', ')}`);
  if (p.workExperience.length) {
    parts.push(
      'WORK EXPERIENCE\n' +
        p.workExperience
          .map((e) => `${e.role} at ${e.company} (${e.duration})\n${e.highlights.map((h) => `- ${h}`).join('\n')}`)
          .join('\n\n')
    );
  }
  if (p.internships.length) {
    parts.push(
      'INTERNSHIPS\n' +
        p.internships
          .map((e) => `${e.role} at ${e.company} (${e.duration})\n${e.highlights.map((h) => `- ${h}`).join('\n')}`)
          .join('\n\n')
    );
  }
  if (p.projects.length) {
    parts.push(
      'PROJECTS\n' +
        p.projects
          .map((pr) => `${pr.name} (${pr.technologies.join(', ')})\n${pr.highlights.map((h) => `- ${h}`).join('\n')}`)
          .join('\n\n')
    );
  }
  if (p.education.length) {
    parts.push(
      'EDUCATION\n' +
        p.education
          .map((ed) => `${ed.degree} ${ed.field} - ${ed.institution} (${ed.duration})`)
          .join('\n')
    );
  }
  if (p.certifications.length) parts.push(`CERTIFICATIONS\n${p.certifications.join('\n')}`);
  if (p.achievements.length) parts.push(`ACHIEVEMENTS\n${p.achievements.join('\n')}`);
  if (p.activities?.length) parts.push(`ACTIVITIES\n${p.activities.join('\n')}`);
  return parts.join('\n\n');
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [route, setRoute] = useState<AppRoute>('landing');
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [dataLoading, setDataLoading] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);

  const [reports, setReports] = useState<ResumeReportRecord[]>([]);
  const [jobMatches, setJobMatches] = useState<JobMatchRecord[]>([]);
  const [improvements, setImprovements] = useState<ImprovementRecord[]>([]);
  const [drafts, setDrafts] = useState<ResumeDraftRecord[]>([]);

  const [activeReport, setActiveReport] = useState<ResumeReportRecord | null>(null);
  const [activeResumeText, setActiveResumeText] = useState<string>('');
  const [activeJobMatch, setActiveJobMatch] = useState<JobMatchRecord | null>(null);
  const previousUid = useRef<string | null>(null);
  const loadRequest = useRef(0);

  const loadWorkspaceData = useCallback(async (firebaseUser: User) => {
    const requestId = ++loadRequest.current;
    setDataLoading(true);
    setDataError(null);
    try {
      const [userProf, userReports, userMatches, userImps, userDrafts] =
        await Promise.all([
          ensureUserProfile(firebaseUser),
          listUserReports(firebaseUser.uid),
          listJobMatches(firebaseUser.uid),
          listImprovements(firebaseUser.uid),
          listResumeDrafts(firebaseUser.uid),
        ]);

      if (requestId !== loadRequest.current || auth.currentUser?.uid !== firebaseUser.uid) return;

      setProfile(userProf);
      setReports(userReports);
      setJobMatches(userMatches);
      setImprovements(userImps);
      setDrafts(userDrafts);

      if (userReports.length > 0) {
        const latest = userReports[0];
        setActiveReport((prev) => prev || latest);
        setActiveResumeText((prev) => prev || reconstructTextFromReport(latest));
      }
      if (userMatches.length > 0) {
        setActiveJobMatch((prev) => prev || userMatches[0]);
      }
    } catch (err) {
      setDataError(
        err instanceof Error ? err.message : 'Unable to load your saved workspace.'
      );
    } finally {
      if (requestId === loadRequest.current) setDataLoading(false);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      const nextUid = fbUser?.uid ?? null;
      const changedUser = previousUid.current !== nextUid;
      previousUid.current = nextUid;
      if (changedUser) {
        loadRequest.current++;
        setProfile(null);
        setReports([]);
        setJobMatches([]);
        setImprovements([]);
        setDrafts([]);
        setActiveReport(null);
        setActiveResumeText('');
        setActiveJobMatch(null);
        setDataError(null);
      }
      setUser(fbUser);
      setAuthReady(true);
      if (fbUser && fbUser.emailVerified) {
        await loadWorkspaceData(fbUser);
        setRoute((curr) =>
          curr === 'landing' || curr === 'auth' ? 'dashboard' : curr
        );
      } else {
        setProfile(null);
        setReports([]);
        setJobMatches([]);
        setImprovements([]);
        setDrafts([]);
        setActiveReport(null);
        setActiveResumeText('');
        setActiveJobMatch(null);
        setDataLoading(false);
        setRoute(fbUser ? 'auth' : 'landing');
      }
    });
    return unsub;
  }, [loadWorkspaceData]);

  const selectReport = useCallback(
    (report: ResumeReportRecord, rawTextOverride?: string) => {
      setActiveReport(report);
      setActiveResumeText(rawTextOverride || reconstructTextFromReport(report));
      const matchingJob = jobMatches.find((jm) => jm.reportId === report.id) || null;
      setActiveJobMatch(matchingJob);
    },
    [jobMatches]
  );

  const createReportRecord = useCallback(
    async (params: {
      fileName: string;
      fileType: 'pdf' | 'docx' | 'builder';
      fileSize: number;
      extractedText: string;
      analysisPayload: ResumeAnalysisPayload;
    }) => {
      if (!user) throw new Error('Please sign in to save reports.');
      const saved = await saveResumeReport(user.uid, {
        fileName: params.fileName,
        fileType: params.fileType,
        fileSize: params.fileSize,
        storeText: Boolean(profile?.storeResumeText),
        extractedText: params.extractedText,
        analysisPayload: params.analysisPayload,
      });
      setReports((prev) => [saved, ...prev]);
      setActiveReport(saved);
      setActiveResumeText(params.extractedText);
      return saved;
    },
    [user, profile?.storeResumeText]
  );

  const removeReportRecord = useCallback(
    async (reportId: string) => {
      if (!user) throw new Error('Please sign in to delete reports.');
      await deleteResumeReport(user.uid, reportId);
      setReports((prev) => {
        const next = prev.filter((r) => r.id !== reportId);
        if (activeReport?.id === reportId) {
          const fallback = next[0] || null;
          setActiveReport(fallback);
          setActiveResumeText(fallback ? reconstructTextFromReport(fallback) : '');
          setActiveJobMatch(fallback ? jobMatches.find((match) => match.reportId === fallback.id) || null : null);
        }
        return next;
      });
      setJobMatches((prev) => prev.filter((match) => match.reportId !== reportId));
      setImprovements((prev) => prev.filter((item) => item.reportId !== reportId));
    },
    [activeReport?.id, jobMatches, user]
  );

  const createJobMatchRecord = useCallback(
    async (reportId: string, payload: JobMatchPayload) => {
      if (!user) throw new Error('Please sign in to save job matches.');
      const saved = await saveJobMatch(user.uid, {
        reportId,
        matchPayload: payload,
      });
      setJobMatches((prev) => [saved, ...prev]);
      setActiveJobMatch(saved);
      return saved;
    },
    [user]
  );

  const createImprovementRecord = useCallback(
    async (params: {
      reportId: string;
      section: string;
      originalContent: string;
      improvedContent: string;
      explanation: string;
      applied?: boolean;
    }) => {
      if (!user) throw new Error('Please sign in to save improvements.');
      const saved = await saveImprovement(user.uid, params);
      setImprovements((prev) => [saved, ...prev]);
      return saved;
    },
    [user]
  );

  const toggleImprovementApplied = useCallback(async (id: string, applied: boolean) => {
    await markImprovementApplied(id, applied);
    setImprovements((prev) =>
      prev.map((item) => (item.id === id ? { ...item, applied } : item))
    );
  }, []);

  const saveDraftRecord = useCallback(
    async (params: {
      id?: string;
      title: string;
      templateId: ResumeTemplateId;
      resumeData: BuilderResumeData;
    }) => {
      if (!user) throw new Error('Please sign in to save drafts.');
      const saved = await saveResumeDraft(user.uid, params);
      setDrafts((prev) => {
        const idx = prev.findIndex((d) => d.id === saved.id);
        if (idx >= 0) {
          const copy = [...prev];
          copy[idx] = saved;
          return copy.sort((a, b) => b.updatedAtMs - a.updatedAtMs);
        }
        return [saved, ...prev];
      });
      return saved;
    },
    [user]
  );

  const removeDraftRecord = useCallback(async (draftId: string) => {
    await deleteResumeDraft(draftId);
    setDrafts((prev) => prev.filter((d) => d.id !== draftId));
  }, []);

  const saveProfileSettings = useCallback(
    async (
      updates: Pick<
        UserProfile,
        'displayName' | 'targetRole' | 'experienceLevel' | 'storeResumeText'
      >
    ) => {
      if (!user) throw new Error('Not signed in.');
      await updateUserProfile(user.uid, updates);
      setProfile((prev) => (prev ? { ...prev, ...updates } : prev));
    },
    [user]
  );

  const purgeAllUserData = useCallback(async () => {
    if (!user) return;
    await deleteAllUserSavedRecords(user.uid);
    setReports([]);
    setJobMatches([]);
    setImprovements([]);
    setDrafts([]);
    setActiveReport(null);
    setActiveResumeText('');
    setActiveJobMatch(null);
  }, [user]);

  const refreshUserData = useCallback(async () => {
    if (user && user.emailVerified) {
      await loadWorkspaceData(user);
    }
  }, [user, loadWorkspaceData]);

  const logout = useCallback(async () => {
    await fbSignOut(auth);
    setRoute('landing');
  }, []);

  return (
    <AppContext.Provider
      value={{
        route,
        setRoute,
        authReady,
        user,
        profile,
        dataLoading,
        dataError,
        reports,
        jobMatches,
        improvements,
        drafts,
        activeReport,
        activeResumeText,
        activeJobMatch,
        selectReport,
        setActiveResumeText,
        setActiveJobMatch,
        createReportRecord,
        removeReportRecord,
        createJobMatchRecord,
        createImprovementRecord,
        toggleImprovementApplied,
        saveDraftRecord,
        removeDraftRecord,
        saveProfileSettings,
        purgeAllUserData,
        refreshUserData,
        logout,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
