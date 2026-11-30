import React from 'react';
import {
  FileText,
  Home,
  Languages,
  Mic,
  RotateCcw,
  Scale,
  ShieldCheck,
  Upload,
  Calculator,
  ClipboardCheck,
} from 'lucide-react';
import type { AppSection, Language, SessionBundle } from '../types.ts';
import { UI_COPY } from '../utils/i18n.ts';

interface HeaderProps {
  activeSection: AppSection;
  onNavigate: (sec: AppSection) => void;
  language: Language;
  onChangeLanguage: (lang: Language) => void;
  onResetSession: () => void;
  bundle: SessionBundle | null;
}

export const Header: React.FC<HeaderProps> = ({
  activeSection,
  onNavigate,
  language,
  onChangeLanguage,
  onResetSession,
  bundle,
}) => {
  const copy = UI_COPY[language];
  const navItems: Array<{ id: AppSection; label: string; icon: React.ReactNode }> = [
    { id: 'home', label: copy.nav.home, icon: <Home className="w-4 h-4" /> },
    { id: 'assistant', label: copy.nav.assistant, icon: <Mic className="w-4 h-4" /> },
    { id: 'assessment', label: copy.nav.assessment, icon: <Calculator className="w-4 h-4" /> },
    { id: 'evidence', label: copy.nav.evidence, icon: <Upload className="w-4 h-4" /> },
    { id: 'analysis', label: copy.nav.analysis, icon: <Scale className="w-4 h-4" /> },
    { id: 'complaint', label: copy.nav.complaint, icon: <FileText className="w-4 h-4" /> },
    { id: 'reports', label: copy.nav.reports, icon: <ClipboardCheck className="w-4 h-4" /> },
  ];

  return (
    <header className="sticky top-0 z-30 bg-[#0F294A] text-white shadow-md">
      <div className="max-w-7xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="flex items-center gap-2.5 text-left group cursor-pointer"
        >
          <div className="w-10 h-10 rounded-xl bg-teal-500/20 border border-teal-400/40 flex items-center justify-center">
            <ShieldCheck className="w-6 h-6 text-teal-300" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-lg tracking-tight">{copy.brand}</span>
              <span className="hidden sm:inline-block text-[10px] uppercase tracking-wider bg-teal-500/20 text-teal-200 px-2 py-0.5 rounded-full border border-teal-400/30">
                Team Phoenix
              </span>
            </div>
            <p className="text-[11px] text-slate-300 hidden md:block">
              Multilingual Wage Protection &amp; Dispute Intelligence
            </p>
          </div>
        </button>

        <div className="flex items-center gap-2 flex-wrap">
          {bundle && (
            <span
              className={`hidden lg:inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full border ${
                bundle.session.aiStatus.providerConfigured
                  ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-200'
                  : 'bg-slate-800/80 border-slate-600 text-slate-200'
              }`}
              title={bundle.session.aiStatus.notice}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  bundle.session.aiStatus.providerConfigured ? 'bg-emerald-400' : 'bg-amber-400'
                }`}
              />
              {bundle.session.aiStatus.providerConfigured
                ? `AI: ${bundle.session.aiStatus.providerName.toUpperCase()}`
                : 'Local Mode (No API Key)'}
            </span>
          )}

          {/* Language Toggle */}
          <div
            className="inline-flex items-center bg-slate-800/90 rounded-lg p-0.5 border border-slate-600"
            role="group"
            aria-label="Language selector"
          >
            <span className="px-2 text-slate-300 hidden sm:inline">
              <Languages className="w-3.5 h-3.5" />
            </span>
            <button
              type="button"
              onClick={() => onChangeLanguage('en')}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition cursor-pointer ${
                language === 'en'
                  ? 'bg-teal-500 text-white shadow-sm'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => onChangeLanguage('hinglish')}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition cursor-pointer ${
                language === 'hinglish'
                  ? 'bg-teal-500 text-white shadow-sm'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Hinglish
            </button>
          </div>

          <button
            type="button"
            onClick={onResetSession}
            className="inline-flex items-center gap-1.5 text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 px-3 py-1.5 rounded-lg border border-slate-600 transition cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{copy.resetSession}</span>
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <nav className="bg-[#143560] border-t border-slate-700/60 overflow-x-auto">
        <div className="max-w-7xl mx-auto px-4 flex items-center gap-1 py-1.5">
          {navItems.map((item) => {
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium whitespace-nowrap transition cursor-pointer ${
                  active
                    ? 'bg-white text-[#0F294A] shadow-sm'
                    : 'text-slate-200 hover:bg-white/10'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Demo Banner if Active */}
      {bundle?.session.isDemoMode && (
        <div className="bg-amber-500 text-slate-950 px-4 py-1.5 text-xs font-semibold text-center">
          {bundle.session.demoBannerText}
        </div>
      )}
    </header>
  );
};
