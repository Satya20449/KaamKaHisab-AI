import type { Language } from '../types.ts';
import en from '../../../shared/translations/en.json';
import hi from '../../../shared/translations/hi.json';
import te from '../../../shared/translations/te.json';
import or from '../../../shared/translations/or.json';
import bn from '../../../shared/translations/bn.json';
import ta from '../../../shared/translations/ta.json';
import kn from '../../../shared/translations/kn.json';
import ml from '../../../shared/translations/ml.json';
import mr from '../../../shared/translations/mr.json';
import gu from '../../../shared/translations/gu.json';
import pa from '../../../shared/translations/pa.json';
import ur from '../../../shared/translations/ur.json';
import as from '../../../shared/translations/as.json';
import sa from '../../../shared/translations/sa.json';

type TranslationFile = typeof en;
type LegacyUiCopy = {
  brand: string;
  officialTitle: string;
  tagline: string;
  nav: { home: string; assistant: string; assessment: string; evidence: string; analysis: string; complaint: string; reports: string };
  resetSession: string;
  startAssessmentBtn: string;
  tryDemoBtn: string;
  welcomeDesc: string;
  whoWeServeTitle: string;
  privacyTitle: string;
  privacyBody: string;
  micPromptTitle: string;
  micPromptSubtitle: string;
  speakNow: string;
  stopListening: string;
  listeningLabel: string;
  processingLabel: string;
  sendText: string;
  editTranscriptHint: string;
  ttsOn: string;
  ttsOff: string;
};

function toLegacy(t: TranslationFile): LegacyUiCopy {
  return {
    brand: t.common.brand,
    officialTitle: t.common.officialTitle,
    tagline: t.common.tagline,
    nav: t.nav,
    resetSession: t.common.clearSession,
    startAssessmentBtn: t.welcome.startAssessmentBtn,
    tryDemoBtn: t.welcome.tryDemoBtn,
    welcomeDesc: t.welcome.desc,
    whoWeServeTitle: t.welcome.whoWeServeTitle,
    privacyTitle: t.welcome.privacyTitle,
    privacyBody: t.welcome.privacyBody,
    micPromptTitle: t.welcome.micCardTitle,
    micPromptSubtitle: t.welcome.micCardSub,
    speakNow: t.voice.speakNow,
    stopListening: t.voice.stopListening,
    listeningLabel: t.voice.listeningLabel,
    processingLabel: t.voice.processingLabel,
    sendText: t.voice.sendText,
    editTranscriptHint: t.voice.editTranscriptHint,
    ttsOn: t.voice.ttsOn,
    ttsOff: t.voice.ttsOff,
  };
}

export const TRANSLATIONS: Record<Language, TranslationFile> = {
  en,
  hinglish: en,
  hi,
  te,
  or,
  bn,
  ta,
  kn,
  ml,
  mr,
  gu,
  pa,
  ur,
  as,
  sa,
};

export const UI_COPY: Record<Language, LegacyUiCopy> = {
  en: toLegacy(en),
  hinglish: toLegacy(en),
  hi: toLegacy(hi),
  te: toLegacy(te),
  or: toLegacy(or),
  bn: toLegacy(bn),
  ta: toLegacy(ta),
  kn: toLegacy(kn),
  ml: toLegacy(ml),
  mr: toLegacy(mr),
  gu: toLegacy(gu),
  pa: toLegacy(pa),
  ur: toLegacy(ur),
  as: toLegacy(as),
  sa: toLegacy(sa),
};
