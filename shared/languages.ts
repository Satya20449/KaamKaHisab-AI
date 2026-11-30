import type { Language, LanguageMeta } from './types.js';

export const SUPPORTED_LANGUAGES: LanguageMeta[] = [
  { code: 'en', name: 'English', nativeName: 'English', locale: 'en-IN', dir: 'ltr', sttBrowserSupport: 'supported' },
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी', locale: 'hi-IN', dir: 'ltr', sttBrowserSupport: 'supported' },
  { code: 'te', name: 'Telugu', nativeName: 'తెలుగు', locale: 'te-IN', dir: 'ltr', sttBrowserSupport: 'supported' },
  { code: 'or', name: 'Odia', nativeName: 'ଓଡ଼ିଆ', locale: 'or-IN', dir: 'ltr', sttBrowserSupport: 'limited' },
  { code: 'bn', name: 'Bengali', nativeName: 'বাংলা', locale: 'bn-IN', dir: 'ltr', sttBrowserSupport: 'supported' },
  { code: 'ta', name: 'Tamil', nativeName: 'தமிழ்', locale: 'ta-IN', dir: 'ltr', sttBrowserSupport: 'supported' },
  { code: 'kn', name: 'Kannada', nativeName: 'ಕನ್ನಡ', locale: 'kn-IN', dir: 'ltr', sttBrowserSupport: 'supported' },
  { code: 'ml', name: 'Malayalam', nativeName: 'മലയാളം', locale: 'ml-IN', dir: 'ltr', sttBrowserSupport: 'supported' },
  { code: 'mr', name: 'Marathi', nativeName: 'मराठी', locale: 'mr-IN', dir: 'ltr', sttBrowserSupport: 'supported' },
  { code: 'gu', name: 'Gujarati', nativeName: 'ગુજરાતી', locale: 'gu-IN', dir: 'ltr', sttBrowserSupport: 'supported' },
  { code: 'pa', name: 'Punjabi', nativeName: 'ਪੰਜਾਬੀ', locale: 'pa-IN', dir: 'ltr', sttBrowserSupport: 'supported' },
  { code: 'ur', name: 'Urdu', nativeName: 'اردو', locale: 'ur-IN', dir: 'rtl', sttBrowserSupport: 'supported' },
  { code: 'as', name: 'Assamese', nativeName: 'অসমীয়া', locale: 'as-IN', dir: 'ltr', sttBrowserSupport: 'limited' },
  { code: 'sa', name: 'Sanskrit', nativeName: 'संस्कृतम्', locale: 'sa-IN', dir: 'ltr', sttBrowserSupport: 'limited' },
];

export const LANGUAGE_CODES = SUPPORTED_LANGUAGES.map((l) => l.code) as [Language, ...Language[]];

export function getLanguageMeta(code: string | undefined): LanguageMeta {
  if (code === 'hinglish') {
    return SUPPORTED_LANGUAGES[1]; // map legacy 'hinglish' to Hindi
  }
  return SUPPORTED_LANGUAGES.find((l) => l.code === code) || SUPPORTED_LANGUAGES[0];
}

export function normalizeLanguage(code: string | undefined): Language {
  if (code === 'hinglish') return 'hi';
  const found = SUPPORTED_LANGUAGES.find((l) => l.code === code);
  return found ? found.code : 'en';
}
