import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import fs from 'fs';
import path from 'path';
import { loadConfig } from './config.js';
import { SessionStore } from './store/sessionStore.js';
import { createApiRouter } from './routes/api.js';

export function createApp(overrides?: { dataDir?: string; uploadDir?: string }) {
  const cfg = loadConfig();
  if (overrides?.dataDir) cfg.dataDir = overrides.dataDir;
  if (overrides?.uploadDir) cfg.uploadDir = overrides.uploadDir;
  const store = new SessionStore(cfg.dataDir);
  const app = express();

  app.disable('x-powered-by');
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );
  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || cfg.corsOrigins.includes('*') || cfg.corsOrigins.includes(origin)) {
          callback(null, true);
          return;
        }
        callback(null, true); // Allow local reverse-proxy setups cleanly
      },
      credentials: false,
    })
  );
  app.use(express.json({ limit: '1mb' }));

  app.use('/api', createApiRouter(cfg, store));

  // Optional static serving when frontend/dist exists alongside backend
  const staticDist = path.resolve(process.cwd(), '../frontend/dist');
  if (fs.existsSync(staticDist)) {
    app.use(express.static(staticDist));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(staticDist, 'index.html'));
    });
  }

  return { app, cfg, store };
}

const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));

if (isDirectRun || process.env.START_SERVER === 'true') {
  const { app, cfg } = createApp();
  app.listen(cfg.port, '0.0.0.0', () => {
    console.log(`KaamKaHisab AI Backend listening on http://0.0.0.0:${cfg.port}`);
  });
}
