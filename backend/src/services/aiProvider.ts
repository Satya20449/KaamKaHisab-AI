import type { Language, SessionState } from '../../../shared/types.js';
import type { AppConfig } from '../config.js';

/**
 * Optional backend-only LLM phrasing helper.
 * Never touches wage calculations (which are 100% deterministic).
 * Returns null gracefully whenever no API key is configured or if an external call fails.
 */
export async function generateOptionalConversationalPolish(
  cfg: AppConfig,
  session: SessionState,
  deterministicReply: string,
  userUtterance: string
): Promise<string | null> {
  if (cfg.aiProvider === 'none') {
    return null;
  }

  const langLabel = session.language === 'hinglish' ? 'Hinglish (Hindi in Roman script)' : 'simple English';
  const prompt = [
    `You are KaamKaHisab AI, a respectful, voice-first wage protection assistant for informal workers in India.`,
    `Rewrite the following deterministic assistant reply concisely (max 3 short sentences) in natural ${langLabel}.`,
    `Preserve every exact rupee figure, day count, and question. Never invent facts or legal advice.`,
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
      return text || null;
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
          messages: [{ role: 'user', content: prompt }],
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
      return text || null;
    }
  } catch {
    return null;
  }
  return null;
}
