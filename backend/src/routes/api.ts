import express from 'express';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import multer from 'multer';
import { z } from 'zod';
import type { AppConfig } from '../config.js';
import { getPublicAiStatus } from '../config.js';
import { SessionStore } from '../store/sessionStore.js';
import { calculateWages } from '../engine/wageCalculator.js';
import { extractInfoFromUtterance } from '../engine/infoExtractor.js';
import {
  buildNextAssistantTurn,
  determineNextSlot,
  getInitialGreeting,
  getQuickRepliesForSlot,
} from '../engine/conversationManager.js';
import {
  buildMissingEvidenceChecklist,
  generateDisputeIntelligence,
} from '../engine/disputeIntelligence.js';
import { generateComplaintDraft } from '../engine/complaintGenerator.js';
import { getGovernmentGuidance } from '../engine/governmentGuidance.js';
import { createDemoSessionState } from '../engine/demoScenario.js';
import { runLocalOcrOrPdfExtraction } from '../services/ocrService.js';
import { generateComplaintPdf, generateDisputeReportPdf } from '../services/pdfService.js';
import { generateOptionalConversationalPolish } from '../services/aiProvider.js';
import type {
  EvidenceCategory,
  EvidenceItem,
  Language,
  PaymentRecord,
  SessionState,
} from '../../../shared/types.js';
import { getLanguageMeta, normalizeLanguage } from '../../../shared/languages.js';

const ALLOWED_MIMES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'application/pdf']);
const ALLOWED_EXTS = new Set(['.jpg', '.jpeg', '.png', '.pdf']);

function verifyFileMagicBytes(filePath: string, mimeType: string): boolean {
  try {
    const fd = fs.openSync(filePath, 'r');
    const buf = Buffer.alloc(8);
    const bytesRead = fs.readSync(fd, buf, 0, 8, 0);
    fs.closeSync(fd);
    if (bytesRead < 4) return false;

    if (mimeType === 'application/pdf') {
      return buf.slice(0, 4).toString('ascii') === '%PDF';
    }
    if (mimeType === 'image/png') {
      return buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
    }
    if (mimeType === 'image/jpeg' || mimeType === 'image/jpg') {
      return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
    }
    return false;
  } catch {
    return false;
  }
}

function buildFullBundle(session: SessionState) {
  const calculation = calculateWages(
    session.workerInfo,
    session.payments,
    session.rateSegments
  );
  const analysis = generateDisputeIntelligence(session);
  const complaint = generateComplaintDraft(session);
  const guidance = getGovernmentGuidance();
  const quickReplies = getQuickRepliesForSlot(session.currentSlot, session.language);

  return {
    session,
    calculation,
    analysis,
    complaint,
    guidance,
    quickReplies,
  };
}

const createSessionSchema = z.object({
  language: z.enum(['hinglish', 'en', 'hi', 'te', 'or', 'bn', 'ta', 'kn', 'ml', 'mr', 'gu', 'pa', 'ur', 'as', 'sa']).optional().default('en'),
  demo: z.boolean().optional().default(false),
});

const languageSchema = z.object({
  language: z.enum(['hinglish', 'en', 'hi', 'te', 'or', 'bn', 'ta', 'kn', 'ml', 'mr', 'gu', 'pa', 'ur', 'as', 'sa']),
});

const chatMessageSchema = z.object({
  text: z.string().trim().min(1).max(2000),
  editMessageId: z.string().optional(),
  language: z.enum(['hinglish', 'en', 'hi', 'te', 'or', 'bn', 'ta', 'kn', 'ml', 'mr', 'gu', 'pa', 'ur', 'as', 'sa']).optional(),
  locale: z.string().trim().min(2).max(20).optional(),
  languageInstruction: z.string().max(500).optional(),
});

const workerInfoPatchSchema = z.object({
  name: z.string().max(100).optional(),
  workType: z.string().max(120).optional(),
  employerName: z.string().max(120).optional(),
  workLocation: z.string().max(150).optional(),
  startDate: z.string().max(60).optional(),
  endDate: z.string().max(60).optional(),
  isOngoing: z.boolean().optional(),
  agreedWage: z.number().min(0).max(10000000).optional(),
  wageFrequency: z.enum(['daily', 'weekly', 'monthly']).optional(),
  standardDaysPerMonth: z.number().min(1).max(31).optional(),
  reportedWorkingDays: z.number().min(0).max(3650).optional(),
  confirmedWorkingDays: z.number().min(0).max(3650).optional(),
  nonWorkingDays: z.number().min(0).max(3650).optional(),
  hasUncertainAttendance: z.boolean().optional(),
  hasPaymentReceipt: z.union([z.boolean(), z.literal('unknown')]).optional(),
  hasSupportingMessages: z.union([z.boolean(), z.literal('unknown')]).optional(),
  lastPaymentDate: z.string().max(60).optional(),
  disputeNotes: z.string().max(1000).optional(),
});

const paymentCreateSchema = z.object({
  amount: z.number().positive().max(10000000),
  date: z.string().max(60).optional(),
  method: z.enum(['cash', 'upi', 'bank_transfer', 'cheque', 'unknown']).optional().default('unknown'),
  type: z.enum(['wage', 'advance', 'partial', 'bonus_or_other']).optional().default('wage'),
  note: z.string().max(300).optional(),
});

const evidencePatchSchema = z.object({
  category: z
    .enum([
      'payment_screenshot',
      'receipt',
      'attendance_record',
      'work_agreement',
      'whatsapp_chat',
      'other',
    ])
    .optional(),
  status: z
    .enum(['extracted_unverified', 'needs_review', 'user_confirmed', 'ocr_failed'])
    .optional(),
  extracted: z
    .object({
      amount: z.number().min(0).max(10000000).optional(),
      date: z.string().max(60).optional(),
      referenceId: z.string().max(80).optional(),
      senderOrReceiver: z.string().max(120).optional(),
      paymentAppOrBank: z.string().max(80).optional(),
      rawTextSnippet: z.string().max(600).optional(),
    })
    .optional(),
  workerNotes: z.string().max(500).optional(),
  includeInPayments: z.boolean().optional(),
});

const checklistPatchSchema = z.object({
  status: z.enum(['available', 'missing', 'needs_verification']),
  workerNote: z.string().max(300).optional(),
});

export function createApiRouter(cfg: AppConfig, store: SessionStore) {
  const router = express.Router();
  fs.mkdirSync(cfg.uploadDir, { recursive: true });

  const storage = multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, cfg.uploadDir),
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();
      const safeExt = ALLOWED_EXTS.has(ext) ? ext : '.bin';
      cb(null, `ev_${crypto.randomUUID()}${safeExt}`);
    },
  });

  const upload = multer({
    storage,
    limits: { fileSize: cfg.maxUploadSizeBytes, files: 1 },
    fileFilter: (_req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();
      const mime = file.mimetype.toLowerCase();
      if (!ALLOWED_MIMES.has(mime) || !ALLOWED_EXTS.has(ext)) {
        cb(new Error('Invalid file type. Only JPG, JPEG, PNG, and PDF files are allowed.'));
        return;
      }
      cb(null, true);
    },
  });

  // Health & AI status
  router.get('/health', (_req, res) => {
    res.json({
      ok: true,
      service: 'KaamKaHisab AI Backend',
      aiStatus: getPublicAiStatus(cfg),
      timestamp: new Date().toISOString(),
    });
  });

  // Government guidance (static verified official references)
  router.get('/guidance', (_req, res) => {
    res.json(getGovernmentGuidance());
  });

  // Create session or start demo mode
  router.post('/sessions', (req, res) => {
    const parsed = createSessionSchema.safeParse(req.body || {});
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid session request', details: parsed.error.flatten() });
      return;
    }

    const { language, demo } = parsed.data;
    const normalizedLanguage = normalizeLanguage(language);
    if (demo) {
      const demoId = `kkh_demo_${crypto.randomUUID()}`;
      const demoSession = createDemoSessionState(demoId, normalizedLanguage);
      store.saveSession(demoSession);
      res.status(201).json(buildFullBundle(demoSession));
      return;
    }

    const session = store.createSession(normalizedLanguage);
    res.status(201).json(buildFullBundle(session));
  });

  // Fetch session bundle
  router.get('/sessions/:sessionId', (req, res) => {
    const session = store.getSession(req.params.sessionId);
    if (!session) {
      res.status(404).json({ error: 'Session not found' });
      return;
    }
    res.json(buildFullBundle(session));
  });

  // Delete / reset session
  router.delete('/sessions/:sessionId', (req, res) => {
    store.deleteSession(req.params.sessionId, cfg.uploadDir);
    res.json({ ok: true, message: 'Session cleared successfully.' });
  });

  // Change language
  router.patch('/sessions/:sessionId/language', (req, res) => {
    const session = store.getSession(req.params.sessionId);
    if (!session) {
      res.status(404).json({ error: 'Session not found' });
      return;
    }
    const parsed = languageSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid language selection' });
      return;
    }
    session.language = normalizeLanguage(parsed.data.language);
    session.currentSlot = determineNextSlot(session.workerInfo, session.payments);
    session.messages = [{
      id: `msg_${crypto.randomUUID()}`,
      role: 'assistant',
      text: getInitialGreeting(session.language),
      language: session.language,
      timestamp: new Date().toISOString(),
    }];
    session.updatedAt = new Date().toISOString();
    store.saveSession(session);
    res.json(buildFullBundle(session));
  });

  // Voice / text conversation turn
  router.post('/sessions/:sessionId/messages', async (req, res) => {
    const session = store.getSession(req.params.sessionId);
    if (!session) {
      res.status(404).json({ error: 'Session not found' });
      return;
    }
    const parsed = chatMessageSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Message text is required (max 2000 chars).' });
      return;
    }

    const { text, editMessageId } = parsed.data;
    session.language = normalizeLanguage(parsed.data.language || session.language);
    const extraction = extractInfoFromUtterance(text, session.currentSlot, session.workerInfo);

    // Merge extracted fields safely
    session.workerInfo = {
      ...session.workerInfo,
      ...extraction.updatedWorkerInfo,
    };

    if (extraction.replacePaymentsTotal !== undefined) {
      if (extraction.replacePaymentsTotal === 0) {
        session.payments = [];
      } else {
        session.payments = extraction.newPayments;
      }
    } else if (extraction.newPayments.length > 0) {
      session.payments.push(...extraction.newPayments);
    }

    // Record user message (or mark edited transcription)
    const userMsgId = `msg_${crypto.randomUUID()}`;
    let editedFromOriginal: string | undefined;
    if (editMessageId) {
      const prev = session.messages.find((m) => m.id === editMessageId);
      if (prev) editedFromOriginal = prev.text;
    }

    session.messages.push({
      id: userMsgId,
      role: 'user',
      text,
      language: session.language,
      timestamp: new Date().toISOString(),
      extractedFields: extraction.extractedFieldNames,
      editedFromOriginal,
    });

    const { reply, nextSlot } = buildNextAssistantTurn(session, extraction.extractedFieldNames);
    session.currentSlot = nextSlot;

    const locale = parsed.data.locale || getLanguageMeta(session.language).locale;
    const languageInstruction = `MANDATORY LANGUAGE RULE: The user's selected language is ${getLanguageMeta(session.language).name} and locale is ${locale}. You MUST write your entire response in this language. Every question, follow-up, greeting, confirmation, explanation and recommendation must use this language. NEVER answer in English unless English is selected.`;
    const optionalPolished = await generateOptionalConversationalPolish(
      cfg,
      session,
      reply,
      text,
      locale,
      languageInstruction
    );
    const finalReply = optionalPolished || reply;

    session.messages.push({
      id: `msg_${crypto.randomUUID()}`,
      role: 'assistant',
      text: finalReply,
      language: session.language,
      timestamp: new Date().toISOString(),
    });

    store.saveSession(session);
    res.json(buildFullBundle(session));
  });

  // Update worker info directly (manual edits / corrections)
  router.patch('/sessions/:sessionId/worker-info', (req, res) => {
    const session = store.getSession(req.params.sessionId);
    if (!session) {
      res.status(404).json({ error: 'Session not found' });
      return;
    }
    const parsed = workerInfoPatchSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid worker info values', details: parsed.error.flatten() });
      return;
    }
    session.workerInfo = {
      ...session.workerInfo,
      ...parsed.data,
    };
    if (
      parsed.data.reportedWorkingDays !== undefined &&
      parsed.data.confirmedWorkingDays === undefined &&
      !session.workerInfo.hasUncertainAttendance
    ) {
      session.workerInfo.confirmedWorkingDays = parsed.data.reportedWorkingDays;
    }
    store.saveSession(session);
    res.json(buildFullBundle(session));
  });

  // Add payment record
  router.post('/sessions/:sessionId/payments', (req, res) => {
    const session = store.getSession(req.params.sessionId);
    if (!session) {
      res.status(404).json({ error: 'Session not found' });
      return;
    }
    const parsed = paymentCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid payment record', details: parsed.error.flatten() });
      return;
    }
    const newPayment: PaymentRecord = {
      id: `pay_${crypto.randomUUID()}`,
      amount: parsed.data.amount,
      date: parsed.data.date,
      method: parsed.data.method,
      type: parsed.data.type,
      note: parsed.data.note,
      source: 'worker_reported',
      verifiedByWorker: true,
    };
    session.payments.push(newPayment);
    store.saveSession(session);
    res.status(201).json(buildFullBundle(session));
  });

  // Delete payment record
  router.delete('/sessions/:sessionId/payments/:paymentId', (req, res) => {
    const session = store.getSession(req.params.sessionId);
    if (!session) {
      res.status(404).json({ error: 'Session not found' });
      return;
    }
    session.payments = session.payments.filter((p) => p.id !== req.params.paymentId);
    store.saveSession(session);
    res.json(buildFullBundle(session));
  });

  // Evidence upload + local OCR / PDF extraction
  router.post('/sessions/:sessionId/evidence', (req, res) => {
    const session = store.getSession(req.params.sessionId);
    if (!session) {
      res.status(404).json({ error: 'Session not found' });
      return;
    }

    upload.single('file')(req, res, async (err: unknown) => {
      if (err) {
        const msg = err instanceof Error ? err.message : 'File upload failed';
        res.status(400).json({ error: msg });
        return;
      }
      if (!req.file) {
        res.status(400).json({ error: 'No file uploaded. Please select a JPG, JPEG, PNG, or PDF file.' });
        return;
      }

      const filePath = req.file.path;
      const mime = req.file.mimetype.toLowerCase();

      if (!verifyFileMagicBytes(filePath, mime)) {
        try {
          fs.unlinkSync(filePath);
        } catch {
          // ignore
        }
        res.status(400).json({
          error: 'File content does not match an allowed JPG, PNG, or PDF signature.',
        });
        return;
      }

      const requestedCat = (req.body?.category || 'payment_screenshot') as EvidenceCategory;
      const validCats: EvidenceCategory[] = [
        'payment_screenshot',
        'receipt',
        'attendance_record',
        'work_agreement',
        'whatsapp_chat',
        'other',
      ];
      const category: EvidenceCategory = validCats.includes(requestedCat)
        ? requestedCat
        : 'payment_screenshot';

      const ocrResult = await runLocalOcrOrPdfExtraction(filePath, mime);
      const itemId = `ev_${crypto.randomUUID()}`;
      const storedFilename = path.basename(filePath);

      const newItem: EvidenceItem = {
        id: itemId,
        originalName: req.file.originalname,
        mimeType: mime,
        sizeBytes: req.file.size,
        uploadedAt: new Date().toISOString(),
        category,
        status: ocrResult.success
          ? ocrResult.extracted.amount || ocrResult.extracted.referenceId
            ? 'extracted_unverified'
            : 'needs_review'
          : 'ocr_failed',
        ocrEngine: ocrResult.engine,
        ocrConfidence: ocrResult.confidence,
        ocrError: ocrResult.error,
        extracted: ocrResult.extracted,
        workerNotes: typeof req.body?.workerNotes === 'string' ? req.body.workerNotes.slice(0, 500) : undefined,
        includeInPayments: false,
        previewUrl: `/api/uploads/${storedFilename}`,
      };

      session.evidence.push(newItem);
      store.saveSession(session);
      res.status(201).json({
        uploadedItem: newItem,
        ...buildFullBundle(session),
      });
    });
  });

  // Update / manually correct evidence item (and optionally link extracted amount to payments)
  router.patch('/sessions/:sessionId/evidence/:evidenceId', (req, res) => {
    const session = store.getSession(req.params.sessionId);
    if (!session) {
      res.status(404).json({ error: 'Session not found' });
      return;
    }
    const item = session.evidence.find((e) => e.id === req.params.evidenceId);
    if (!item) {
      res.status(404).json({ error: 'Evidence item not found' });
      return;
    }
    const parsed = evidencePatchSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid evidence update', details: parsed.error.flatten() });
      return;
    }

    const data = parsed.data;
    if (data.category) item.category = data.category;
    if (data.status) item.status = data.status;
    if (data.workerNotes !== undefined) item.workerNotes = data.workerNotes;
    if (data.extracted) {
      item.extracted = {
        ...item.extracted,
        ...data.extracted,
      };
    }

    // Handle linking/unlinking extracted amount into payments without double counting
    if (data.includeInPayments !== undefined) {
      item.includeInPayments = data.includeInPayments;
      if (data.includeInPayments && item.extracted.amount && item.extracted.amount > 0) {
        const existingLinked = item.linkedPaymentId
          ? session.payments.find((p) => p.id === item.linkedPaymentId)
          : undefined;
        if (existingLinked) {
          existingLinked.amount = item.extracted.amount;
          existingLinked.date = item.extracted.date;
        } else {
          const linkedId = `pay_ev_${crypto.randomUUID()}`;
          item.linkedPaymentId = linkedId;
          session.payments.push({
            id: linkedId,
            amount: item.extracted.amount,
            date: item.extracted.date,
            method: 'upi',
            type: 'partial',
            note: `From evidence: ${item.originalName}`,
            source: 'evidence_extracted',
            verifiedByWorker: item.status === 'user_confirmed',
          });
        }
      } else if (!data.includeInPayments && item.linkedPaymentId) {
        session.payments = session.payments.filter((p) => p.id !== item.linkedPaymentId);
        item.linkedPaymentId = undefined;
      }
    }

    store.saveSession(session);
    res.json(buildFullBundle(session));
  });

  // Delete evidence item
  router.delete('/sessions/:sessionId/evidence/:evidenceId', (req, res) => {
    const session = store.getSession(req.params.sessionId);
    if (!session) {
      res.status(404).json({ error: 'Session not found' });
      return;
    }
    const idx = session.evidence.findIndex((e) => e.id === req.params.evidenceId);
    if (idx === -1) {
      res.status(404).json({ error: 'Evidence item not found' });
      return;
    }
    const [removed] = session.evidence.splice(idx, 1);
    if (removed.linkedPaymentId) {
      session.payments = session.payments.filter((p) => p.id !== removed.linkedPaymentId);
    }
    if (removed.previewUrl) {
      const fullPath = path.join(cfg.uploadDir, path.basename(removed.previewUrl));
      if (fs.existsSync(fullPath)) {
        try {
          fs.unlinkSync(fullPath);
        } catch {
          // ignore
        }
      }
    }
    store.saveSession(session);
    res.json(buildFullBundle(session));
  });

  // Update missing evidence checklist item
  router.patch('/sessions/:sessionId/checklist/:itemId', (req, res) => {
    const session = store.getSession(req.params.sessionId);
    if (!session) {
      res.status(404).json({ error: 'Session not found' });
      return;
    }
    const parsed = checklistPatchSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid checklist status' });
      return;
    }
    session.checklist = buildMissingEvidenceChecklist(session);
    const target = session.checklist.find((c) => c.id === req.params.itemId);
    if (!target) {
      res.status(404).json({ error: 'Checklist item not found' });
      return;
    }
    target.status = parsed.data.status;
    if (parsed.data.workerNote !== undefined) {
      target.workerNote = parsed.data.workerNote;
    }
    session.updatedAt = new Date().toISOString();
    store.saveSession(session);
    res.json(buildFullBundle(session));
  });

  // Serve uploaded preview files safely (no directory traversal)
  router.get('/uploads/:filename', (req, res) => {
    const safeName = path.basename(req.params.filename);
    const target = path.resolve(cfg.uploadDir, safeName);
    if (!target.startsWith(path.resolve(cfg.uploadDir)) || !fs.existsSync(target)) {
      res.status(404).json({ error: 'File not found' });
      return;
    }
    res.sendFile(target);
  });

  // Download Wage Dispute Report PDF
  router.get('/sessions/:sessionId/report/pdf', async (req, res) => {
    const session = store.getSession(req.params.sessionId);
    if (!session) {
      res.status(404).json({ error: 'Session not found' });
      return;
    }
    try {
      const pdfBuffer = await generateDisputeReportPdf(session);
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="KaamKaHisab_Wage_Dispute_Report_${session.sessionId.slice(0, 12)}.pdf"`
      );
      res.send(pdfBuffer);
    } catch (error) {
      console.error('Report PDF generation failed:', error);
      res.status(500).json({ error: 'Failed to generate Wage Dispute Report PDF.' });
    }
  });

  // Download Draft Complaint PDF
  router.get('/sessions/:sessionId/complaint/pdf', async (req, res) => {
    const session = store.getSession(req.params.sessionId);
    if (!session) {
      res.status(404).json({ error: 'Session not found' });
      return;
    }
    try {
      const pdfBuffer = await generateComplaintPdf(session);
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="KaamKaHisab_Draft_Complaint_${session.sessionId.slice(0, 12)}.pdf"`
      );
      res.send(pdfBuffer);
    } catch (error) {
      console.error('Complaint PDF generation failed:', error);
      res.status(500).json({ error: 'Failed to generate Draft Complaint PDF.' });
    }
  });

  return router;
}
