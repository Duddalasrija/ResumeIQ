/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LandingPage } from './components/LandingPage';
import { AuthView } from './components/AuthView';
import { AppShell } from './components/AppShell';
import { DashboardView } from './components/DashboardView';
import { ResumeUploadView } from './components/ResumeUploadView';
import { ResumeAnalyzerView } from './components/ResumeAnalyzerView';
import { AtsScoreView } from './components/AtsScoreView';
import { JobMatchView } from './components/JobMatchView';
import { ResumeImproveView } from './components/ResumeImproveView';
import { ResumeBuilderView } from './components/ResumeBuilderView';
import { SkillGapView } from './components/SkillGapView';
import { InterviewPrepView } from './components/InterviewPrepView';
import { CareerRecommendationsView } from './components/CareerRecommendationsView';
import { HistoryView } from './components/HistoryView';
import { SettingsView } from './components/SettingsView';

function MainRouter() {
  const { route, authReady, user } = useApp();

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F8F9FC] flex items-center justify-center">
        <div className="text-center space-y-2">
          <p className="text-xl font-bold text-slate-950">
            Resume<span className="text-indigo-600">IQ</span>
          </p>
          <p className="text-xs text-slate-500">Loading workspace...</p>
        </div>
      </div>
    );
  }

  if (route === 'landing') {
    return <LandingPage />;
  }

  if (route === 'auth' || !user || !user.emailVerified) {
    return <AuthView />;
  }

  return (
    <AppShell>
      {route === 'dashboard' && <DashboardView />}
      {route === 'upload' && <ResumeUploadView />}
      {route === 'analyzer' && <ResumeAnalyzerView />}
      {route === 'ats' && <AtsScoreView />}
      {route === 'job-match' && <JobMatchView />}
      {route === 'improve' && <ResumeImproveView />}
      {route === 'builder' && <ResumeBuilderView />}
      {route === 'skill-gap' && <SkillGapView />}
      {route === 'interview' && <InterviewPrepView />}
      {route === 'careers' && <CareerRecommendationsView />}
      {route === 'history' && <HistoryView />}
      {route === 'settings' && <SettingsView />}
    </AppShell>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <MainRouter />
      </AppProvider>
    </ErrorBoundary>
  );
}
