import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from './firebase';
import type {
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

function toMillis(val: unknown): number {
  if (val instanceof Timestamp) return val.toMillis();
  if (typeof val === 'object' && val !== null && 'toMillis' in val) {
    const fn = (val as { toMillis: () => number }).toMillis;
    return typeof fn === 'function' ? fn() : Date.now();
  }
  if (typeof val === 'number') return val;
  return Date.now();
}

function generateId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

export async function ensureUserProfile(user: User): Promise<UserProfile> {
  const path = `users/${user.uid}`;
  try {
    const ref = doc(db, 'users', user.uid);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data();
      return {
        uid: String(data.uid || user.uid),
        displayName: String(data.displayName || user.displayName || 'Candidate'),
        email: String(data.email || user.email || ''),
        photoURL: data.photoURL ? String(data.photoURL) : user.photoURL || '',
        targetRole: String(data.targetRole || ''),
        experienceLevel:
          (data.experienceLevel as UserProfile['experienceLevel']) || 'graduate',
        storeResumeText: Boolean(data.storeResumeText),
        createdAt: data.createdAt,
        updatedAt: data.updatedAt,
      };
    }

    const newProfile = {
      uid: user.uid,
      displayName: (user.displayName || user.email?.split('@')[0] || 'Candidate').slice(0, 120),
      email: (user.email || '').slice(0, 200),
      photoURL: (user.photoURL || '').slice(0, 500),
      targetRole: '',
      experienceLevel: 'graduate' as const,
      storeResumeText: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    await setDoc(ref, newProfile);
    return newProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateUserProfile(
  uid: string,
  updates: Pick<UserProfile, 'displayName' | 'targetRole' | 'experienceLevel' | 'storeResumeText'>
): Promise<void> {
  const path = `users/${uid}`;
  try {
    const ref = doc(db, 'users', uid);
    await updateDoc(ref, {
      displayName: updates.displayName.trim().slice(0, 120) || 'Candidate',
      targetRole: updates.targetRole.trim().slice(0, 120),
      experienceLevel: updates.experienceLevel,
      storeResumeText: Boolean(updates.storeResumeText),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function saveResumeReport(
  uid: string,
  params: {
    fileName: string;
    fileType: 'pdf' | 'docx' | 'builder';
    fileSize: number;
    storeText: boolean;
    extractedText?: string;
    analysisPayload: ResumeAnalysisPayload;
  }
): Promise<ResumeReportRecord> {
  const reportId = generateId('rep');
  const path = `reports/${reportId}`;
  try {
    const clampedScore = Math.max(
      0,
      Math.min(100, Math.round(params.analysisPayload.atsEvaluation.overallScore || 0))
    );
    const shouldStoreText = Boolean(params.storeText && params.extractedText);
    const docBody: Record<string, unknown> = {
      userId: uid,
      fileName: params.fileName.slice(0, 200),
      fileType: params.fileType,
      fileSize: Math.max(0, Math.round(params.fileSize)),
      atsScore: clampedScore,
      candidateName: (params.analysisPayload.candidateName || 'Candidate').slice(0, 150),
      extractedTextStored: shouldStoreText,
      analysisPayload: params.analysisPayload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (shouldStoreText && params.extractedText) {
      docBody.extractedText = params.extractedText.slice(0, 48000);
    }

    await setDoc(doc(db, 'reports', reportId), docBody);
    const now = Date.now();
    return {
      id: reportId,
      userId: uid,
      fileName: docBody.fileName as string,
      fileType: params.fileType,
      fileSize: docBody.fileSize as number,
      atsScore: clampedScore,
      candidateName: docBody.candidateName as string,
      extractedTextStored: shouldStoreText,
      extractedText: shouldStoreText ? (docBody.extractedText as string) : undefined,
      analysisPayload: params.analysisPayload,
      createdAtMs: now,
      updatedAtMs: now,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function listUserReports(uid: string): Promise<ResumeReportRecord[]> {
  const path = 'reports';
  try {
    const q = query(
      collection(db, 'reports'),
      where('userId', '==', uid),
      limit(50)
    );
    const snap = await getDocs(q);
    const records: ResumeReportRecord[] = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        userId: String(data.userId),
        fileName: String(data.fileName || 'Resume'),
        fileType: (data.fileType as ResumeReportRecord['fileType']) || 'pdf',
        fileSize: Number(data.fileSize || 0),
        atsScore: Number(data.atsScore || 0),
        candidateName: String(data.candidateName || 'Candidate'),
        extractedTextStored: Boolean(data.extractedTextStored),
        extractedText: typeof data.extractedText === 'string' ? data.extractedText : undefined,
        analysisPayload: data.analysisPayload as ResumeAnalysisPayload,
        createdAtMs: toMillis(data.createdAt),
        updatedAtMs: toMillis(data.updatedAt),
      };
    });
    return records.sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function deleteResumeReport(uid: string, reportId: string): Promise<void> {
  const path = `reports/${reportId}`;
  try {
    const reportRef = doc(db, 'reports', reportId);
    const report = await getDoc(reportRef);
    if (!report.exists() || report.data().userId !== uid) return;

    for (const collectionName of ['jobMatches', 'improvements']) {
      while (true) {
        const related = query(
          collection(db, collectionName),
          where('userId', '==', uid),
          where('reportId', '==', reportId),
          limit(450)
        );
        const snapshot = await getDocs(related);
        if (snapshot.empty) break;
        const batch = writeBatch(db);
        snapshot.docs.forEach((item) => batch.delete(item.ref));
        await batch.commit();
      }
    }
    await deleteDoc(reportRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveJobMatch(
  uid: string,
  params: {
    reportId: string;
    matchPayload: JobMatchPayload;
  }
): Promise<JobMatchRecord> {
  const matchId = generateId('jm');
  const path = `jobMatches/${matchId}`;
  try {
    const score = Math.max(
      0,
      Math.min(100, Math.round(params.matchPayload.compatibilityScore || 0))
    );
    const jobTitle = (params.matchPayload.jobTitle || 'Target Role').slice(0, 160);
    await setDoc(doc(db, 'jobMatches', matchId), {
      userId: uid,
      reportId: params.reportId,
      jobTitle,
      compatibilityScore: score,
      matchPayload: params.matchPayload,
      createdAt: serverTimestamp(),
    });
    return {
      id: matchId,
      userId: uid,
      reportId: params.reportId,
      jobTitle,
      compatibilityScore: score,
      matchPayload: params.matchPayload,
      createdAtMs: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function listJobMatches(uid: string): Promise<JobMatchRecord[]> {
  const path = 'jobMatches';
  try {
    const q = query(
      collection(db, 'jobMatches'),
      where('userId', '==', uid),
      limit(30)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          userId: String(data.userId),
          reportId: String(data.reportId),
          jobTitle: String(data.jobTitle || 'Role'),
          compatibilityScore: Number(data.compatibilityScore || 0),
          matchPayload: data.matchPayload as JobMatchPayload,
          createdAtMs: toMillis(data.createdAt),
        };
      })
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveImprovement(
  uid: string,
  params: {
    reportId: string;
    section: string;
    originalContent: string;
    improvedContent: string;
    explanation: string;
    applied?: boolean;
  }
): Promise<ImprovementRecord> {
  const impId = generateId('imp');
  const path = `improvements/${impId}`;
  try {
    const applied = Boolean(params.applied);
    await setDoc(doc(db, 'improvements', impId), {
      userId: uid,
      reportId: params.reportId,
      section: params.section.slice(0, 80),
      originalContent: params.originalContent.slice(0, 15000),
      improvedContent: params.improvedContent.slice(0, 15000),
      explanation: params.explanation.slice(0, 5000),
      applied,
      createdAt: serverTimestamp(),
    });
    return {
      id: impId,
      userId: uid,
      reportId: params.reportId,
      section: params.section.slice(0, 80),
      originalContent: params.originalContent.slice(0, 15000),
      improvedContent: params.improvedContent.slice(0, 15000),
      explanation: params.explanation.slice(0, 5000),
      applied,
      createdAtMs: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function listImprovements(uid: string): Promise<ImprovementRecord[]> {
  const path = 'improvements';
  try {
    const q = query(
      collection(db, 'improvements'),
      where('userId', '==', uid),
      limit(30)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          userId: String(data.userId),
          reportId: String(data.reportId),
          section: String(data.section || ''),
          originalContent: String(data.originalContent || ''),
          improvedContent: String(data.improvedContent || ''),
          explanation: String(data.explanation || ''),
          applied: Boolean(data.applied),
          createdAtMs: toMillis(data.createdAt),
        };
      })
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function markImprovementApplied(impId: string, applied: boolean): Promise<void> {
  const path = `improvements/${impId}`;
  try {
    await updateDoc(doc(db, 'improvements', impId), { applied });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function saveResumeDraft(
  uid: string,
  params: {
    id?: string;
    title: string;
    templateId: ResumeTemplateId;
    resumeData: BuilderResumeData;
  }
): Promise<ResumeDraftRecord> {
  const draftId = params.id || generateId('drf');
  const path = `resumeDrafts/${draftId}`;
  const isUpdate = Boolean(params.id);
  try {
    if (isUpdate) {
      await updateDoc(doc(db, 'resumeDrafts', draftId), {
        title: params.title.slice(0, 150),
        templateId: params.templateId,
        resumeData: params.resumeData,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'resumeDrafts', draftId), {
        userId: uid,
        title: params.title.slice(0, 150),
        templateId: params.templateId,
        resumeData: params.resumeData,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    const now = Date.now();
    return {
      id: draftId,
      userId: uid,
      title: params.title.slice(0, 150),
      templateId: params.templateId,
      resumeData: params.resumeData,
      createdAtMs: now,
      updatedAtMs: now,
    };
  } catch (error) {
    handleFirestoreError(
      error,
      isUpdate ? OperationType.UPDATE : OperationType.CREATE,
      path
    );
  }
}

export async function listResumeDrafts(uid: string): Promise<ResumeDraftRecord[]> {
  const path = 'resumeDrafts';
  try {
    const q = query(
      collection(db, 'resumeDrafts'),
      where('userId', '==', uid),
      limit(30)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          userId: String(data.userId),
          title: String(data.title || 'Untitled Resume'),
          templateId: (data.templateId as ResumeTemplateId) || 'executive',
          resumeData: data.resumeData as BuilderResumeData,
          createdAtMs: toMillis(data.createdAt),
          updatedAtMs: toMillis(data.updatedAt),
        };
      })
      .sort((a, b) => b.updatedAtMs - a.updatedAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function deleteResumeDraft(draftId: string): Promise<void> {
  const path = `resumeDrafts/${draftId}`;
  try {
    await deleteDoc(doc(db, 'resumeDrafts', draftId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function deleteAllUserSavedRecords(uid: string): Promise<void> {
  const collections = ['reports', 'jobMatches', 'improvements', 'resumeDrafts'];
  for (const colName of collections) {
    // Stay below Firestore's 500-write batch maximum and repeat until the
    // user-owned query is empty. The ownership filter is required by rules.
    while (true) {
      try {
        const q = query(collection(db, colName), where('userId', '==', uid), limit(450));
        const snap = await getDocs(q);
        if (snap.empty) break;
        const batch = writeBatch(db);
        snap.docs.forEach((d) => batch.delete(d.ref));
        await batch.commit();
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, colName);
      }
    }
  }
}
