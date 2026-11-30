import type { Language, SessionState } from '../../../shared/types.js';
import type { AppConfig } from '../config.js';
import { getLanguageMeta } from '../../../shared/languages.js';

function matchesSelectedLanguageScript(text: string, language: Language): boolean {
  const scriptPatterns: Partial<Record<Language, RegExp>> = {
    hi: /[\u0900-\u097F]/,
    mr: /[\u0900-\u097F]/,
    sa: /[\u0900-\u097F]/,
    te: /[\u0C00-\u0C7F]/,
    or: /[\u0B00-\u0B7F]/,
    bn: /[\u0980-\u09FF]/,
    as: /[\u0980-\u09FF]/,
    ta: /[\u0B80-\u0BFF]/,
    kn: /[\u0C80-\u0CFF]/,
    ml: /[\u0D00-\u0D7F]/,
    gu: /[\u0A80-\u0AFF]/,
    pa: /[\u0A00-\u0A7F]/,
    ur: /[\u0600-\u06FF]/,
  };
  const pattern = scriptPatterns[language];
  return !pattern || pattern.test(text);
}

/**
 * Optional backend-only LLM phrasing helper.
 * Never touches wage calculations (which are 100% deterministic).
 * Returns null gracefully whenever no API key is configured or if an external call fails.
 */
export async function generateOptionalConversationalPolish(
  cfg: AppConfig,
  session: SessionState,
  deterministicReply: string,
  userUtterance: string,
  locale = getLanguageMeta(session.language).locale,
  languageInstruction?: string
): Promise<string | null> {
  if (cfg.aiProvider === 'none') {
    return null;
  }

  const languageMeta = getLanguageMeta(session.language);
  const langLabel = session.language === 'hinglish'
    ? 'Hinglish (Hindi in Roman script)'
    : `${languageMeta.name} (${languageMeta.nativeName})`;
  const mandatoryLanguageRule = languageInstruction ||
    `MANDATORY LANGUAGE RULE: The user's selected language is ${languageMeta.name} and locale is ${locale}. You MUST write your entire response in this language. Every question, follow-up, greeting, confirmation, explanation and recommendation must use this language. NEVER answer in English unless English is selected.`;
  const systemPrompt = [
    'You are KaamKaHisab AI, a respectful wage-dispute preparation assistant.',
    mandatoryLanguageRule,
    `Write every response only in ${langLabel}, using its normal script.`,
    'Never switch to English unless English is the selected language. Preserve exact amounts and facts from the given reply; do not add legal advice or invent facts.',
  ].join(' ');
  const prompt = [
    mandatoryLanguageRule,
    `Rewrite the deterministic assistant reply concisely (maximum 3 short sentences) in natural ${langLabel}.`,
    `Worker said: "${userUtterance}"`,
    `Deterministic reply to preserve: "${deterministicReply}"`,
  ].join('\n');

  try {
    if (cfg.aiProvider === 'gemini' && cfg.geminiApiKey) {
      const model = cfg.aiModel || 'gemini-2.0-flash';
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(cfg.geminiApiKey)}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.2, maxOutputTokens: 200 },
        }),
        signal: AbortSignal.timeout(8000),
      });
      if (!res.ok) return null;
      const json = (await res.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      const text = json?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
      return text && matchesSelectedLanguageScript(text, session.language) ? text : null;
    }

    if (cfg.aiProvider === 'openai' && cfg.openaiApiKey) {
      const model = cfg.aiModel || 'gpt-4o-mini';
      const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${cfg.openaiApiKey}`,
        },
        body: JSON.stringify({
          model,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: prompt },
          ],
          temperature: 0.2,
          max_tokens: 200,
        }),
        signal: AbortSignal.timeout(8000),
      });
      if (!res.ok) return null;
      const json = (await res.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      const text = json?.choices?.[0]?.message?.content?.trim();
      return text && matchesSelectedLanguageScript(text, session.language) ? text : null;
    }
  } catch {
    return null;
  }
  return null;
}
