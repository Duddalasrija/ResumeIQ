import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  Save,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { UserProfile } from '../types/resume';

export const SettingsView: React.FC = () => {
  const { user, profile, saveProfileSettings, purgeAllUserData } = useApp();

  const [displayName, setDisplayName] = useState(profile?.displayName || '');
  const [targetRole, setTargetRole] = useState(profile?.targetRole || '');
  const [experienceLevel, setExperienceLevel] = useState<UserProfile['experienceLevel']>(
    profile?.experienceLevel || 'graduate'
  );
  const [storeResumeText, setStoreResumeText] = useState(
    Boolean(profile?.storeResumeText)
  );
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [confirmPurge, setConfirmPurge] = useState(false);
  const [purging, setPurging] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    if (profile) {
      setDisplayName(profile.displayName);
      setTargetRole(profile.targetRole);
      setExperienceLevel(profile.experienceLevel);
      setStoreResumeText(profile.storeResumeText);
    }
  }, [profile]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedNotice(null);
    setActionError(null);
    try {
      await saveProfileSettings({
        displayName,
        targetRole,
        experienceLevel,
        storeResumeText,
      });
      setSavedNotice('Profile and privacy settings updated.');
      setTimeout(() => setSavedNotice(null), 2500);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to save settings. Please retry.');
    } finally {
      setSaving(false);
    }
  };

  const handlePurge = async () => {
    setPurging(true);
    setActionError(null);
    try {
      await purgeAllUserData();
      setConfirmPurge(false);
      setSavedNotice('All saved reports, matches, improvements, and drafts were deleted.');
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to delete saved data. Please retry.');
    } finally {
      setPurging(false);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <h2 className="text-lg font-bold text-slate-950">Profile &amp; Career Preferences</h2>
        <p className="text-xs text-slate-500 mt-1 mb-5">
          Signed in as <strong className="text-slate-800">{user?.email}</strong>
        </p>

        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Full Name
              </label>
              <input
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Experience Level
              </label>
              <select
                value={experienceLevel}
                onChange={(e) =>
                  setExperienceLevel(e.target.value as UserProfile['experienceLevel'])
                }
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
              >
                <option value="student">Student / Intern</option>
                <option value="graduate">Fresh Graduate / Entry Level</option>
                <option value="mid">Mid-Level Professional</option>
                <option value="senior">Senior / Lead Professional</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Default Target Role
            </label>
            <input
              type="text"
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
              placeholder="e.g., Full-Stack Software Engineer"
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
            />
          </div>

          <div className="p-4 rounded-xl bg-[#F8F9FC] border border-slate-200 flex items-start gap-3">
            <input
              id="storeResumeText"
              type="checkbox"
              checked={storeResumeText}
              onChange={(e) => setStoreResumeText(e.target.checked)}
              className="mt-1 h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
            <label htmlFor="storeResumeText" className="text-xs text-slate-700 leading-relaxed">
              <span className="font-semibold text-slate-900 flex items-center gap-1.5 mb-0.5">
                <ShieldCheck className="w-3.5 h-3.5 text-indigo-600" />
                Save extracted resume text in Firestore
              </span>
              Original PDF/DOCX files are never stored on our servers. By default, only your
              structured analysis report is saved. Enable this option only if you explicitly agree
              to persist extracted plain text across sessions.
            </label>
          </div>

          {actionError && (
            <div role="alert" className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800">{actionError}</div>
          )}
          {savedNotice && (
            <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center gap-2 text-xs text-emerald-800">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{savedNotice}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 disabled:opacity-60 cursor-pointer"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Save Settings
          </button>
        </form>
      </div>

      {/* Data Deletion */}
      <div className="bg-white border border-rose-200 rounded-xl p-6">
        <div className="flex items-start gap-3 mb-4">
          <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
          <div>
            <h3 className="text-base font-bold text-slate-950">Delete Saved Resume Data</h3>
            <p className="text-xs text-slate-600 mt-1 leading-relaxed">
              Permanently remove all saved resume reports, job match comparisons, improvement
              suggestions, and builder drafts from your Firestore workspace.
            </p>
          </div>
        </div>

        {!confirmPurge ? (
          <button
            type="button"
            onClick={() => setConfirmPurge(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-rose-300 text-rose-700 text-xs font-semibold hover:bg-rose-50 cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
            Delete All Saved Data
          </button>
        ) : (
          <div className="p-4 rounded-lg bg-rose-50 border border-rose-200 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-semibold text-rose-900">
              Confirm permanent deletion of all saved reports and drafts?
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setConfirmPurge(false)}
                className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-medium text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={purging}
                onClick={handlePurge}
                className="px-3.5 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700 disabled:opacity-60 cursor-pointer"
              >
                {purging ? 'Deleting...' : 'Confirm Delete'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
