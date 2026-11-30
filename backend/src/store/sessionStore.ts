import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import type { Language, SessionState } from '../../../shared/types.js';
import { getPublicAiStatus, loadConfig } from '../config.js';
import { getInitialGreeting } from '../engine/conversationManager.js';
import { buildMissingEvidenceChecklist } from '../engine/disputeIntelligence.js';

export class SessionStore {
  private sessions = new Map<string, SessionState>();
  private dataDir: string;

  constructor(dataDir: string) {
    this.dataDir = dataDir;
    fs.mkdirSync(this.dataDir, { recursive: true });
    this.loadExistingSessions();
  }

  private getSessionFilePath(sessionId: string): string {
    const safeId = sessionId.replace(/[^a-zA-Z0-9_-]/g, '');
    return path.join(this.dataDir, `${safeId}.json`);
  }

  private loadExistingSessions(): void {
    try {
      const files = fs.readdirSync(this.dataDir);
      for (const file of files) {
        if (!file.endsWith('.json')) continue;
        try {
          const raw = fs.readFileSync(path.join(this.dataDir, file), 'utf-8');
          const parsed = JSON.parse(raw) as SessionState;
          if (parsed && parsed.sessionId) {
            this.sessions.set(parsed.sessionId, parsed);
          }
        } catch {
          // Ignore malformed session file
        }
      }
    } catch {
      // Ignore read errors on startup
    }
  }

  private persist(session: SessionState): void {
    try {
      const filePath = this.getSessionFilePath(session.sessionId);
      fs.writeFileSync(filePath, JSON.stringify(session, null, 2), 'utf-8');
    } catch {
      // Non-fatal persistence error; keep in-memory state intact
    }
  }

  public createSession(language: Language = 'en'): SessionState {
    const cfg = loadConfig();
    const sessionId = `kkh_${crypto.randomUUID()}`;
    const now = new Date().toISOString();

    const session: SessionState = {
      sessionId,
      createdAt: now,
      updatedAt: now,
      language,
      isDemoMode: false,
      workerInfo: {
        wageFrequency: 'daily',
        standardDaysPerMonth: 26,
      },
      payments: [],
      rateSegments: [],
      evidence: [],
      checklist: [],
      messages: [
        {
          id: `msg_${crypto.randomUUID()}`,
          role: 'assistant',
          text: getInitialGreeting(language),
          language,
          timestamp: now,
        },
      ],
      currentSlot: 'name',
      aiStatus: getPublicAiStatus(cfg),
    };

    session.checklist = buildMissingEvidenceChecklist(session);
    this.sessions.set(sessionId, session);
    this.persist(session);
    return session;
  }

  public getSession(sessionId: string): SessionState | undefined {
    const s = this.sessions.get(sessionId);
    if (s) {
      // Refresh AI status dynamically from env
      s.aiStatus = getPublicAiStatus(loadConfig());
    }
    return s;
  }

  public saveSession(session: SessionState): SessionState {
    session.updatedAt = new Date().toISOString();
    session.checklist = buildMissingEvidenceChecklist(session);
    session.aiStatus = getPublicAiStatus(loadConfig());
    this.sessions.set(session.sessionId, session);
    this.persist(session);
    return session;
  }

  public deleteSession(sessionId: string, uploadDir?: string): void {
    const existing = this.sessions.get(sessionId);
    if (existing && uploadDir) {
      for (const ev of existing.evidence) {
        if (ev.previewUrl) {
          const filename = path.basename(ev.previewUrl);
          const full = path.join(uploadDir, filename);
          if (fs.existsSync(full)) {
            try {
              fs.unlinkSync(full);
            } catch {
              // ignore cleanup errors
            }
          }
        }
      }
    }
    this.sessions.delete(sessionId);
    const filePath = this.getSessionFilePath(sessionId);
    if (fs.existsSync(filePath)) {
      try {
        fs.unlinkSync(filePath);
      } catch {
        // ignore
      }
    }
  }
}
