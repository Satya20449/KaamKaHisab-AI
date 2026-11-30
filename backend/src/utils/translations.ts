import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import type { Language } from '../../../shared/types.js';
import { LANGUAGE_CODES, normalizeLanguage } from '../../../shared/languages.js';
import type { TranslationBundle } from '../../../shared/translations/types.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function resolveTranslationsDir(): string {
  const candidates = [
    path.resolve(__dirname, '../../../shared/translations'),
    path.resolve(__dirname, '../../../../shared/translations'),
    path.resolve(process.cwd(), 'shared/translations'),
    path.resolve(process.cwd(), '../shared/translations'),
  ];
  for (const dir of candidates) {
    if (fs.existsSync(path.join(dir, 'en.json'))) {
      return dir;
    }
  }
  throw new Error('Could not locate shared/translations directory.');
}

const cache = new Map<Language, TranslationBundle>();

export function getBackendTranslations(lang?: string): TranslationBundle {
  const normalized = normalizeLanguage(lang);
  const existing = cache.get(normalized);
  if (existing) return existing;

  const dir = resolveTranslationsDir();
  const filePath = path.join(dir, `${normalized}.json`);
  const fallbackPath = path.join(dir, 'en.json');
  const raw = fs.readFileSync(fs.existsSync(filePath) ? filePath : fallbackPath, 'utf-8');
  const parsed = JSON.parse(raw) as TranslationBundle;
  cache.set(normalized, parsed);
  return parsed;
}

export function preloadAllTranslations(): void {
  for (const code of LANGUAGE_CODES) {
    getBackendTranslations(code);
  }
}

export function tpl(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) =>
    vars[key] !== undefined ? String(vars[key]) : `{${key}}`
  );
}
