import React, { useState } from 'react';
import {
  Briefcase,
  Compass,
  Download,
  FileCheck2,
  FilePlus2,
  FileSearch,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareText,
  PenTool,
  Settings,
  Sparkles,
  Target,
  UploadCloud,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { downloadAnalysisPdfReport } from '../lib/exporters';
import type { AppRoute } from '../types/resume';

interface NavItem {
  id: AppRoute;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'upload', label: 'Upload Resume', icon: UploadCloud },
  { id: 'analyzer', label: 'Resume Analyzer', icon: FileSearch },
  { id: 'ats', label: 'ATS Score Checker', icon: FileCheck2 },
  { id: 'job-match', label: 'Job Match Analyzer', icon: Target },
  { id: 'builder', label: 'Resume Builder', icon: FilePlus2 },
  { id: 'skill-gap', label: 'Skill Gap Analysis', icon: Sparkles },
  { id: 'interview', label: 'Interview Preparation', icon: MessageSquareText },
  { id: 'careers', label: 'Career Recommendations', icon: Compass },
  { id: 'history', label: 'Analysis History', icon: History },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    route,
    setRoute,
    user,
    profile,
    reports,
    activeReport,
    activeJobMatch,
    selectReport,
    logout,
  } = useApp();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const currentLabel =
    NAV_ITEMS.find((n) => n.id === route)?.label ||
    (route === 'improve' ? 'Resume Improvement' : 'Workspace');

  const handleNav = (id: AppRoute) => {
    setRoute(id);
    setMobileNavOpen(false);
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-slate-200">
      <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200 shrink-0">
        <button
          type="button"
          onClick={() => handleNav('dashboard')}
          className="text-xl font-bold tracking-tight text-slate-950 whitespace-nowrap cursor-pointer"
        >
          Resume<span className="text-indigo-600">IQ</span>
        </button>
        <button
          type="button"
          onClick={() => setMobileNavOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
          aria-label="Close navigation"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Workspace navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = route === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNav(item.id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                active
                  ? 'bg-indigo-50 text-indigo-700'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-950'
              }`}
            >
              <Icon
                className={`w-4 h-4 shrink-0 ${
                  active ? 'text-indigo-600' : 'text-slate-400'
                }`}
              />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => handleNav('improve')}
          className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
            route === 'improve'
              ? 'bg-indigo-50 text-indigo-700'
              : 'text-slate-600 hover:bg-slate-50 hover:text-slate-950'
          }`}
        >
          <PenTool
            className={`w-4 h-4 shrink-0 ${
              route === 'improve' ? 'text-indigo-600' : 'text-slate-400'
            }`}
          />
          <span className="truncate">AI Resume Improver</span>
        </button>
      </nav>

      <div className="p-3 border-t border-slate-200 space-y-2 shrink-0">
        <div className="flex items-center gap-3 px-2 py-1.5">
          {user?.photoURL ? (
            <img
              src={user.photoURL}
              alt={profile?.displayName || 'User avatar'}
              referrerPolicy="no-referrer"
              className="w-8 h-8 rounded-full object-cover border border-slate-200 shrink-0"
            />
          ) : (
            <div className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-700 text-xs font-bold flex items-center justify-center shrink-0">
              {(profile?.displayName || user?.email || 'U')[0].toUpperCase()}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-slate-900 truncate">
              {profile?.displayName || user?.displayName || 'Candidate'}
            </p>
            <p className="text-[11px] text-slate-500 truncate">{user?.email}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={logout}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F8F9FC] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileNavOpen(false)}
          />
          <div className="relative w-72 max-w-[85vw] h-full z-10">{sidebarContent}</div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-20 h-16 bg-white/95 backdrop-blur-sm border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-400 hidden sm:inline">Workspace</span>
              <span className="text-slate-300 hidden sm:inline">/</span>
              <h1 className="font-semibold text-slate-950 truncate">{currentLabel}</h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {reports.length > 0 && (
              <div className="hidden md:flex items-center gap-2">
                <Briefcase className="w-4 h-4 text-slate-400" />
                <select
                  aria-label="Select active resume report"
                  value={activeReport?.id || ''}
                  onChange={(e) => {
                    const found = reports.find((r) => r.id === e.target.value);
                    if (found) selectReport(found);
                  }}
                  className="max-w-[210px] text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                >
                  {reports.map((rep) => (
                    <option key={rep.id} value={rep.id}>
                      {rep.fileName} (ATS {rep.atsScore})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {activeReport && (
              <button
                type="button"
                onClick={() => downloadAnalysisPdfReport(activeReport, activeJobMatch)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Download Report
              </button>
            )}

            <button
              type="button"
              onClick={() => handleNav('upload')}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <UploadCloud className="w-3.5 h-3.5" />
              New Analysis
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
};
