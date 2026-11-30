import React from 'react';
import {
  ArrowRight,
  Calculator,
  FileCheck,
  HardHat,
  Mic,
  PlayCircle,
  ShieldAlert,
  Sparkles,
  Sprout,
  Truck,
  Wrench,
} from 'lucide-react';
import type { Language } from '../types.ts';
import { UI_COPY } from '../utils/i18n.ts';

interface WelcomeScreenProps {
  language: Language;
  onChangeLanguage: (lang: Language) => void;
  onStartAssessment: () => void;
  onStartDemo: () => void;
}

export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({
  language,
  onChangeLanguage,
  onStartAssessment,
  onStartDemo,
}) => {
  const copy = UI_COPY[language];

  const workerGroups =
    language === 'hinglish'
      ? [
          { icon: <HardHat className="w-5 h-5 text-amber-600" />, label: 'Construction Mazdoor' },
          { icon: <Sprout className="w-5 h-5 text-emerald-600" />, label: 'Kheti Mazdoor' },
          { icon: <Truck className="w-5 h-5 text-blue-600" />, label: 'Pravasi & Loading Workers' },
          { icon: <Wrench className="w-5 h-5 text-teal-600" />, label: 'Daily-Wage & Contract Staff' },
        ]
      : [
          { icon: <HardHat className="w-5 h-5 text-amber-600" />, label: 'Construction Workers' },
          { icon: <Sprout className="w-5 h-5 text-emerald-600" />, label: 'Agricultural Labourers' },
          { icon: <Truck className="w-5 h-5 text-blue-600" />, label: 'Migrant & Daily-Wage Workers' },
          { icon: <Wrench className="w-5 h-5 text-teal-600" />, label: 'Temporary Contract Workers' },
        ];

  return (
    <div className="space-y-8">
      {/* Hero Section */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0F294A] via-[#143764] to-[#0D4A54] text-white p-6 sm:p-10 shadow-xl">
        <div className="grid lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-5">
            <div className="inline-flex items-center gap-2 bg-white/10 border border-white/20 rounded-full px-3.5 py-1 text-xs font-medium text-teal-200">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Scaler Build for Bharat Hackathon • Livelihoods &amp; Small Business</span>
            </div>

            <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight leading-tight">
              {copy.officialTitle}
            </h1>

            <p className="text-lg sm:text-xl font-semibold text-teal-300">
              “{copy.tagline}”
            </p>

            <p className="text-sm sm:text-base text-slate-200 leading-relaxed max-w-2xl">
              {copy.welcomeDesc}
            </p>

            {/* Language Selector Pill */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <span className="text-xs uppercase tracking-wider text-slate-300 font-semibold">
                {language === 'hinglish' ? 'Bhasha Chunein:' : 'Choose Language:'}
              </span>
              <div className="inline-flex rounded-xl bg-slate-900/50 p-1 border border-white/15">
                <button
                  type="button"
                  onClick={() => onChangeLanguage('en')}
                  className={`px-3.5 py-1.5 rounded-lg text-sm font-semibold transition cursor-pointer ${
                    language === 'en'
                      ? 'bg-teal-500 text-white shadow'
                      : 'text-slate-200 hover:text-white'
                  }`}
                >
                  English
                </button>
                <button
                  type="button"
                  onClick={() => onChangeLanguage('hinglish')}
                  className={`px-3.5 py-1.5 rounded-lg text-sm font-semibold transition cursor-pointer ${
                    language === 'hinglish'
                      ? 'bg-teal-500 text-white shadow'
                      : 'text-slate-200 hover:text-white'
                  }`}
                >
                  Hinglish (Roman Hindi)
                </button>
              </div>
            </div>

            {/* Primary CTAs */}
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                type="button"
                onClick={onStartAssessment}
                className="inline-flex items-center gap-2.5 bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold px-6 py-3.5 rounded-xl shadow-lg transition transform hover:-translate-y-0.5 cursor-pointer text-sm sm:text-base"
              >
                <Mic className="w-5 h-5" />
                <span>{copy.startAssessmentBtn}</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={onStartDemo}
                className="inline-flex items-center gap-2 bg-white/10 hover:bg-white/20 text-white font-semibold px-5 py-3.5 rounded-xl border border-white/25 transition cursor-pointer text-sm"
              >
                <PlayCircle className="w-5 h-5 text-amber-300" />
                <span>{copy.tryDemoBtn}</span>
              </button>
            </div>
          </div>

          {/* Interactive Voice-First Visual Card */}
          <div className="lg:col-span-5">
            <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl p-6 text-center space-y-5">
              <div className="relative inline-flex items-center justify-center">
                <span className="absolute w-28 h-28 rounded-full bg-teal-400/25 mic-pulse-ring" />
                <button
                  type="button"
                  onClick={onStartAssessment}
                  aria-label={copy.startAssessmentBtn}
                  className="relative w-24 h-24 rounded-full bg-gradient-to-br from-teal-400 to-emerald-500 text-slate-950 flex items-center justify-center shadow-xl hover:scale-105 transition cursor-pointer"
                >
                  <Mic className="w-10 h-10" />
                </button>
              </div>

              <div className="flex items-center justify-center gap-1.5 h-8" aria-hidden="true">
                {[0, 150, 300, 450, 200, 350, 100].map((delay, idx) => (
                  <span
                    key={idx}
                    className="w-1.5 bg-teal-300 rounded-full voice-wave-bar"
                    style={{ animationDelay: `${delay}ms` }}
                  />
                ))}
              </div>

              <div className="space-y-1">
                <h2 className="font-bold text-lg text-white">{copy.micPromptTitle}</h2>
                <p className="text-xs text-slate-200 leading-relaxed">
                  {language === 'hinglish'
                    ? '“Mera naam Ramesh hai, maine 26 din ₹600 roz pe kaam kiya, sirf ₹10,000 mile hain.”'
                    : '“My name is Ramesh. I worked 26 days at ₹600 per day, and received only ₹10,000.”'}
                </p>
              </div>

              <div className="grid grid-cols-3 gap-2 pt-2 text-[11px] text-slate-200">
                <div className="bg-slate-900/40 rounded-lg p-2 border border-white/10">
                  <Mic className="w-4 h-4 mx-auto mb-1 text-teal-300" />
                  <span>Voice Q&amp;A</span>
                </div>
                <div className="bg-slate-900/40 rounded-lg p-2 border border-white/10">
                  <Calculator className="w-4 h-4 mx-auto mb-1 text-amber-300" />
                  <span>Exact Math</span>
                </div>
                <div className="bg-slate-900/40 rounded-lg p-2 border border-white/10">
                  <FileCheck className="w-4 h-4 mx-auto mb-1 text-emerald-300" />
                  <span>PDF &amp; Draft</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Target Workers + Privacy Cards */}
      <div className="grid md:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
          <h3 className="font-bold text-slate-900 text-lg">{copy.whoWeServeTitle}</h3>
          <div className="grid grid-cols-2 gap-3">
            {workerGroups.map((g, i) => (
              <div
                key={i}
                className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200/80"
              >
                {g.icon}
                <span className="text-sm font-medium text-slate-800">{g.label}</span>
              </div>
            ))}
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            {language === 'hinglish'
              ? 'KaamKaHisab AI aapko bina kisi paid API ke browser voice, local OCR aur step-by-step hisab deta hai.'
              : 'Works completely offline-capable for calculations and local OCR without requiring paid AI API keys.'}
          </p>
        </div>

        <div className="bg-amber-50/80 rounded-2xl border border-amber-200 p-6 shadow-sm space-y-3">
          <div className="flex items-center gap-2.5 text-amber-900">
            <ShieldAlert className="w-5 h-5 text-amber-700 shrink-0" />
            <h3 className="font-bold text-lg">{copy.privacyTitle}</h3>
          </div>
          <p className="text-sm text-amber-950/90 leading-relaxed">{copy.privacyBody}</p>
          <ul className="text-xs text-amber-900 space-y-1.5 list-disc pl-4">
            <li>
              {language === 'hinglish'
                ? 'Upload kiye gaye documents turant "verified proof" nahi maane jaate — aap har value check aur edit kar sakte hain.'
                : 'Uploaded documents are clearly marked as unverified until reviewed and confirmed by you.'}
            </li>
            <li>
              {language === 'hinglish'
                ? 'Upar "Session Saaf Karein" button se aap apna poora data turant delete kar sakte hain.'
                : 'Use "Clear Session" in the top bar anytime to erase your session data and uploaded files.'}
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
};
