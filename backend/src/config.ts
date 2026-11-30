import path from 'path';

export interface AppConfig {
  port: number;
  nodeEnv: string;
  corsOrigins: string[];
  maxUploadSizeBytes: number;
  aiProvider: 'none' | 'gemini' | 'openai';
  geminiApiKey: string;
  openaiApiKey: string;
  aiModel: string;
  uploadDir: string;
  dataDir: string;
}

function parseAiProvider(): {
  provider: 'none' | 'gemini' | 'openai';
  geminiApiKey: string;
  openaiApiKey: string;
} {
  const rawProvider = (process.env.AI_PROVIDER || 'none').toLowerCase().trim();
  const geminiKey = (process.env.GEMINI_API_KEY || '').trim();
  const openaiKey = (process.env.OPENAI_API_KEY || '').trim();

  if (rawProvider === 'gemini' && geminiKey.length > 0) {
    return { provider: 'gemini', geminiApiKey: geminiKey, openaiApiKey: '' };
  }
  if (rawProvider === 'openai' && openaiKey.length > 0) {
    return { provider: 'openai', geminiApiKey: '', openaiApiKey: openaiKey };
  }
  if (rawProvider === 'none') {
    if (geminiKey.length > 0) {
      return { provider: 'gemini', geminiApiKey: geminiKey, openaiApiKey: '' };
    }
    if (openaiKey.length > 0) {
      return { provider: 'openai', geminiApiKey: '', openaiApiKey: openaiKey };
    }
  }
  return { provider: 'none', geminiApiKey: '', openaiApiKey: '' };
}

export function loadConfig(): AppConfig {
  const port = Number(process.env.PORT) || 4000;
  const maxMb = Number(process.env.MAX_UPLOAD_SIZE_MB) || 10;
  const corsRaw = process.env.CORS_ORIGIN || 'http://localhost:3000,http://localhost:5173';
  const corsOrigins = corsRaw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  const ai = parseAiProvider();
  const baseDir = process.cwd();

  return {
    port,
    nodeEnv: process.env.NODE_ENV || 'development',
    corsOrigins,
    maxUploadSizeBytes: Math.min(Math.max(maxMb, 1), 25) * 1024 * 1024,
    aiProvider: ai.provider,
    geminiApiKey: ai.geminiApiKey,
    openaiApiKey: ai.openaiApiKey,
    aiModel: (process.env.AI_MODEL || '').trim(),
    uploadDir: path.resolve(baseDir, 'uploads'),
    dataDir: path.resolve(baseDir, 'data'),
  };
}

export function getPublicAiStatus(cfg: AppConfig) {
  const configured = cfg.aiProvider !== 'none';
  return {
    providerConfigured: configured,
    providerName: configured ? cfg.aiProvider : 'none',
    mode: configured
      ? ('ai-assisted-with-deterministic-math' as const)
      : ('local-deterministic' as const),
    notice: configured
      ? `Optional ${cfg.aiProvider.toUpperCase()} backend integration active. Wage math remains 100% deterministic.`
      : 'API key not configured — running in 100% local rule-based and deterministic mode.',
  };
}
