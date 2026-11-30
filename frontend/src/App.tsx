import React, { useEffect, useState } from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';
import type { AppSection } from './types.ts';
import { useSession } from './hooks/useSession.ts';
import { Header } from './components/Header.tsx';
import { WelcomeScreen } from './components/WelcomeScreen.tsx';
import { VoiceAssistantView } from './components/VoiceAssistantView.tsx';
import { WageAssessmentView } from './components/WageAssessmentView.tsx';
import { EvidenceCentreView } from './components/EvidenceCentreView.tsx';
import { DisputeAnalysisView } from './components/DisputeAnalysisView.tsx';
import { ComplaintGeneratorView } from './components/ComplaintGeneratorView.tsx';
import { ReportsView } from './components/ReportsView.tsx';

export function App() {
  const {
    bundle,
    setBundle,
    language,
    changeLanguage,
    loading,
    error,
    startDemoMode,
    resetSession,
    refreshSession,
  } = useSession();
  const [activeSection, setActiveSection] = useState<AppSection>('home');

  useEffect(() => {
    const dir = language === 'ur' ? 'rtl' : 'ltr';
    document.documentElement.lang = language;
    document.documentElement.dir = dir;
  }, [language]);

  const handleStartAssessment = () => {
    setActiveSection('assistant');
  };

  const handleStartDemo = async () => {
    const demo = await startDemoMode();
    if (demo) {
      setActiveSection('assistant');
    }
  };

  const handleReset = async () => {
    await resetSession();
    setActiveSection('home');
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Header
        activeSection={activeSection}
        onNavigate={setActiveSection}
        language={language}
        onChangeLanguage={(lang) => void changeLanguage(lang)}
        onResetSession={() => void handleReset()}
        bundle={bundle}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-6 sm:py-8">
        {loading && !bundle ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-3">
            <RefreshCw className="w-8 h-8 text-teal-600 animate-spin mx-auto" />
            <p className="text-sm font-medium text-slate-700">
              Starting KaamKaHisab AI workspace...
            </p>
          </div>
        ) : error && !bundle ? (
          <div className="bg-rose-50 border border-rose-200 rounded-2xl p-6 text-center space-y-3">
            <AlertCircle className="w-8 h-8 text-rose-600 mx-auto" />
            <p className="text-sm font-semibold text-rose-900">{error}</p>
            <button
              type="button"
              onClick={() => void refreshSession()}
              className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold cursor-pointer"
            >
              Retry Connection
            </button>
          </div>
        ) : (
          <>
            {activeSection === 'home' && (
              <WelcomeScreen
                language={language}
                onChangeLanguage={(lang) => void changeLanguage(lang)}
                onStartAssessment={handleStartAssessment}
                onStartDemo={() => void handleStartDemo()}
              />
            )}

            {bundle && activeSection === 'assistant' && (
              <VoiceAssistantView
                bundle={bundle}
                onUpdateBundle={setBundle}
                language={language}
                onNavigate={setActiveSection}
              />
            )}

            {bundle && activeSection === 'assessment' && (
              <WageAssessmentView
                bundle={bundle}
                onUpdateBundle={setBundle}
                language={language}
              />
            )}

            {bundle && activeSection === 'evidence' && (
              <EvidenceCentreView
                bundle={bundle}
                onUpdateBundle={setBundle}
                language={language}
              />
            )}

            {bundle && activeSection === 'analysis' && (
              <DisputeAnalysisView
                bundle={bundle}
                onUpdateBundle={setBundle}
                language={language}
              />
            )}

            {bundle && activeSection === 'complaint' && (
              <ComplaintGeneratorView bundle={bundle} language={language} />
            )}

            {bundle && activeSection === 'reports' && (
              <ReportsView bundle={bundle} language={language} />
            )}
          </>
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white py-4 px-4 text-center text-xs text-slate-500">
        <p>
          <strong>KaamKaHisab AI</strong> by <strong>Team Phoenix</strong> • Scaler Build for Bharat Hackathon (Livelihoods &amp; Small Business) • Assistance &amp; preparation tool only, not legal advice.
        </p>
      </footer>
    </div>
  );
}

export default App;
