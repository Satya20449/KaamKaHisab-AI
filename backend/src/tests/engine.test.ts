import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { AddressInfo } from 'node:net';
import { calculateWages } from '../engine/wageCalculator.js';
import { extractInfoFromUtterance } from '../engine/infoExtractor.js';
import { parseTransactionText } from '../services/ocrService.js';
import { buildQuestionForSlot, getInitialGreeting } from '../engine/conversationManager.js';
import { createApp } from '../server.js';

test('Wage Calculator: Ramesh daily wage scenario (₹600 × 26 - ₹10,000 = ₹5,600)', () => {
  const res = calculateWages(
    {
      agreedWage: 600,
      wageFrequency: 'daily',
      reportedWorkingDays: 26,
      confirmedWorkingDays: 26,
      nonWorkingDays: 4,
    },
    [
      { id: 'p1', amount: 4000, type: 'advance', source: 'worker_reported', verifiedByWorker: true },
      { id: 'p2', amount: 6000, type: 'partial', source: 'worker_reported', verifiedByWorker: true },
    ]
  );

  assert.equal(res.expectedWages, 15600);
  assert.equal(res.totalPaymentsReported, 10000);
  assert.equal(res.totalAdvancePayments, 4000);
  assert.equal(res.potentialUnpaidWages, 5600);
  assert.equal(res.hasOverpaymentDiscrepancy, false);
});

test('Wage Calculator: Weekly and monthly wage calculations', () => {
  const weekly = calculateWages(
    { agreedWage: 3500, wageFrequency: 'weekly', reportedWorkingDays: 14 },
    [{ id: 'p1', amount: 5000, type: 'wage', source: 'worker_reported', verifiedByWorker: true }]
  );
  assert.equal(weekly.expectedWages, 7000);
  assert.equal(weekly.potentialUnpaidWages, 2000);

  const monthly = calculateWages(
    { agreedWage: 13000, wageFrequency: 'monthly', standardDaysPerMonth: 26, reportedWorkingDays: 13 },
    []
  );
  assert.equal(monthly.expectedWages, 6500);
  assert.equal(monthly.potentialUnpaidWages, 6500);
});

test('Wage Calculator: Never returns negative claim when payments exceed expected wages', () => {
  const res = calculateWages(
    { agreedWage: 500, wageFrequency: 'daily', reportedWorkingDays: 10 },
    [{ id: 'p1', amount: 7000, type: 'advance', source: 'worker_reported', verifiedByWorker: true }]
  );

  assert.equal(res.expectedWages, 5000);
  assert.equal(res.potentialUnpaidWages, 0);
  assert.equal(res.hasOverpaymentDiscrepancy, true);
  assert.equal(res.overpaymentOrDiscrepancy, 2000);
  assert.ok(res.discrepancyExplanation && res.discrepancyExplanation.includes('exceed'));
});

test('Info Extractor: Extracts Hinglish and English worker details', () => {
  const hinglish = extractInfoFromUtterance(
    'Mera naam Ramesh hai, main construction ka kaam karta hoon, 600 rupay roz tay hua tha, 26 din kaam kiya aur 10000 rupay mile hain',
    'name',
    {}
  );
  assert.equal(hinglish.updatedWorkerInfo.name, 'Ramesh');
  assert.equal(hinglish.updatedWorkerInfo.workType, 'Construction work');
  assert.equal(hinglish.updatedWorkerInfo.agreedWage, 600);
  assert.equal(hinglish.updatedWorkerInfo.wageFrequency, 'daily');
  assert.equal(hinglish.updatedWorkerInfo.reportedWorkingDays, 26);
  assert.equal(hinglish.newPayments[0]?.amount, 10000);

  const correction = extractInfoFromUtterance('Actually wage is 650 per day', 'completed', {
    agreedWage: 600,
  });

  test('Conversation prompts follow selected English, Hindi, and Telugu languages', () => {
    const worker = {};
    const english = buildQuestionForSlot('name', 'en', worker, [], []);
    const hindi = buildQuestionForSlot('name', 'hi', worker, [], []);
    const telugu = buildQuestionForSlot('name', 'te', worker, [], []);

    assert.match(english, /what is your name/i);
    assert.match(hindi, /आपका नाम/);
    assert.match(telugu, /మీ పేరు/);
    assert.match(getInitialGreeting('hi'), /नमस्ते/);
    assert.match(getInitialGreeting('te'), /నమస్కారం/);
  });
  assert.equal(correction.updatedWorkerInfo.agreedWage, 650);
  assert.equal(correction.isCorrection, true);
});

test('OCR Text Parser: Extracts UPI amount, date, and reference ID without inventing fields', () => {
  const parsed = parseTransactionText(
    'Google Pay\nPaid to Ramesh\n₹6,000\n20 Oct 2026\nUPI Ref No: 429418820194'
  );
  assert.equal(parsed.amount, 6000);
  assert.equal(parsed.date, '20 Oct 2026');
  assert.equal(parsed.referenceId, '429418820194');
  assert.equal(parsed.paymentAppOrBank, 'Google Pay');
});

test('End-to-End Backend API: Session, Voice Turn, Wage Calc, File Validation, PDF Export, Reset', async () => {
  const tmpData = fs.mkdtempSync(path.join(os.tmpdir(), 'kkh-data-'));
  const tmpUploads = fs.mkdtempSync(path.join(os.tmpdir(), 'kkh-uploads-'));
  process.env.AI_PROVIDER = 'none';
  process.env.GEMINI_API_KEY = '';
  process.env.OPENAI_API_KEY = '';

  const { app } = createApp({ dataDir: tmpData, uploadDir: tmpUploads });

  const server = app.listen(0, '127.0.0.1');
  await new Promise<void>((resolve) => server.once('listening', () => resolve()));
  const addr = server.address() as AddressInfo;
  const baseUrl = `http://127.0.0.1:${addr.port}/api`;

  try {
    await (async () => {
    // 1. Health check (no API key needed)
    const healthRes = await fetch(`${baseUrl}/health`);
    assert.equal(healthRes.status, 200);
    const healthJson = (await healthRes.json()) as { ok: boolean; aiStatus: { providerConfigured: boolean } };
    assert.equal(healthJson.ok, true);
    assert.equal(healthJson.aiStatus.providerConfigured, false);

    // 2. Create session in Hinglish
    const createRes = await fetch(`${baseUrl}/sessions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ language: 'hinglish', demo: false }),
    });
    assert.equal(createRes.status, 201);
    const created = (await createRes.json()) as {
      session: { sessionId: string };
      calculation: { potentialUnpaidWages: number };
    };
    const sid = created.session.sessionId;
    assert.ok(sid.startsWith('kkh_'));

    // 3. Send Hinglish utterance
    const msgRes = await fetch(`${baseUrl}/sessions/${sid}/messages`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: 'Mera naam Ramesh hai. Main construction ka kaam Noida mein karta hoon. 600 rupay roz par 26 din kaam kiya aur 10000 mile.',
        language: 'hi',
        locale: 'hi-IN',
      }),
    });
    assert.equal(msgRes.status, 200);
    const afterMsg = (await msgRes.json()) as {
      session: { language: string; messages: Array<{ role: string; text: string }> };
      calculation: { expectedWages: number; totalPaymentsReported: number; potentialUnpaidWages: number };
      analysis: { inconsistencies: string[]; disclaimer: string };
      complaint: { isDraft: boolean; englishDraft: string; hinglishExplanation: string };
    };
    assert.equal(afterMsg.calculation.expectedWages, 15600);
    assert.equal(afterMsg.calculation.totalPaymentsReported, 10000);
    assert.equal(afterMsg.calculation.potentialUnpaidWages, 5600);
    assert.equal(afterMsg.session.language, 'hi');
    assert.match(afterMsg.session.messages.at(-1)?.text || '', /[\u0900-\u097F]/);
    assert.equal(afterMsg.complaint.isDraft, true);
    assert.ok(afterMsg.complaint.englishDraft.includes('5,600'));
    assert.ok(afterMsg.complaint.hinglishExplanation.includes('5,600'));

    // A subsequent turn may select a new language; the new assistant turn and
    // persisted session both follow it.
    const switchLanguageRes = await fetch(`${baseUrl}/sessions/${sid}/language`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ language: 'te' }),
    });
    assert.equal(switchLanguageRes.status, 200);
    const freshTelugu = (await switchLanguageRes.json()) as {
      session: { language: string; messages: Array<{ role: string; text: string }> };
    };
    assert.equal(freshTelugu.session.language, 'te');
    assert.equal(freshTelugu.session.messages.length, 1);
    assert.match(freshTelugu.session.messages[0]?.text || '', /[\u0C00-\u0C7F]/);

    const teluguRes = await fetch(`${baseUrl}/sessions/${sid}/messages`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: 'Please continue',
        language: 'te',
        locale: 'te-IN',
        languageInstruction: "MANDATORY LANGUAGE RULE: The user's selected language is Telugu and locale is te-IN. You MUST write your entire response in this language. Every question, follow-up, greeting, confirmation, explanation and recommendation must use this language. NEVER answer in English unless English is selected.",
      }),
    });
    assert.equal(teluguRes.status, 200);
    const teluguBundle = (await teluguRes.json()) as {
      session: { language: string; messages: Array<{ role: string; text: string }> };
    };
    assert.equal(teluguBundle.session.language, 'te');
    assert.match(teluguBundle.session.messages.at(-1)?.text || '', /[\u0C00-\u0C7F]/);

    // 4. Reject invalid disguised file (fake .png with non-PNG magic bytes)
    const fakeForm = new FormData();
    fakeForm.append('file', new Blob(['NOT_A_REAL_PNG'], { type: 'image/png' }), 'fake.png');
    const badUploadRes = await fetch(`${baseUrl}/sessions/${sid}/evidence`, {
      method: 'POST',
      body: fakeForm,
    });
    assert.equal(badUploadRes.status, 400);

    // 5. Upload a valid 1x1 PNG image (local OCR handles gracefully even if blank image)
    const validPngBytes = Buffer.from(
      '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c63000100000500010d0a2db40000000049454e44ae426082',
      'hex'
    );
    const pngForm = new FormData();
    pngForm.append('file', new Blob([validPngBytes], { type: 'image/png' }), 'receipt.png');
    pngForm.append('category', 'payment_screenshot');
    const goodUploadRes = await fetch(`${baseUrl}/sessions/${sid}/evidence`, {
      method: 'POST',
      body: pngForm,
    });
    assert.equal(goodUploadRes.status, 201);
    const uploadJson = (await goodUploadRes.json()) as {
      uploadedItem: { id: string; originalName: string };
      session: { evidence: Array<{ id: string }> };
    };
    assert.equal(uploadJson.uploadedItem.originalName, 'receipt.png');
    assert.equal(uploadJson.session.evidence.length, 1);

    // 6. Download Wage Dispute Report PDF & Draft Complaint PDF
    const reportPdfRes = await fetch(`${baseUrl}/sessions/${sid}/report/pdf`);
    assert.equal(reportPdfRes.status, 200);
    assert.equal(reportPdfRes.headers.get('content-type'), 'application/pdf');
    const reportBuf = Buffer.from(await reportPdfRes.arrayBuffer());
    assert.equal(reportBuf.slice(0, 4).toString('ascii'), '%PDF');

    const complaintPdfRes = await fetch(`${baseUrl}/sessions/${sid}/complaint/pdf`);
    assert.equal(complaintPdfRes.status, 200);
    const complaintBuf = Buffer.from(await complaintPdfRes.arrayBuffer());
    assert.equal(complaintBuf.slice(0, 4).toString('ascii'), '%PDF');

    // 7. Demo Mode check
    const demoRes = await fetch(`${baseUrl}/sessions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ language: 'en', demo: true }),
    });
    assert.equal(demoRes.status, 201);
    const demoJson = (await demoRes.json()) as {
      session: { isDemoMode: boolean };
      calculation: { potentialUnpaidWages: number };
    };
    assert.equal(demoJson.session.isDemoMode, true);
    assert.equal(demoJson.calculation.potentialUnpaidWages, 5600);

    // 8. Clear session
    const delRes = await fetch(`${baseUrl}/sessions/${sid}`, { method: 'DELETE' });
    assert.equal(delRes.status, 200);
    const getDeletedRes = await fetch(`${baseUrl}/sessions/${sid}`);
    assert.equal(getDeletedRes.status, 404);
    })();
  } catch (err) {
    fs.writeFileSync(path.join(os.tmpdir(), 'kkh-test-err.txt'), String(err instanceof Error ? err.stack : err));
    throw err;
  } finally {
    server.closeAllConnections();
    server.close();
    server.unref();
    fs.rmSync(tmpData, { recursive: true, force: true });
    fs.rmSync(tmpUploads, { recursive: true, force: true });
  }
});
