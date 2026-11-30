import type { Language, SessionState } from '../../../shared/types.js';
import { getPublicAiStatus, loadConfig } from '../config.js';
import { buildMissingEvidenceChecklist } from './disputeIntelligence.js';

export function createDemoSessionState(sessionId: string, language: Language = 'en'): SessionState {
  const cfg = loadConfig();
  const now = new Date().toISOString();

  const base: SessionState = {
    sessionId,
    createdAt: now,
    updatedAt: now,
    language,
    isDemoMode: true,
    demoBannerText:
      'SAMPLE / DEMO MODE (Fictional Scenario): Showing fictional data for "Ramesh" to demonstrate KaamKaHisab AI. Never treat sample data as a verified worker claim.',
    workerInfo: {
      name: 'Ramesh (Sample Worker)',
      workType: 'Construction work',
      employerName: 'Mahendra Verma (Sample Contractor)',
      workLocation: 'Sector 45 Construction Site, Gurugram',
      startDate: '2026-10-01',
      endDate: '2026-10-30',
      isOngoing: false,
      agreedWage: 600,
      wageFrequency: 'daily',
      standardDaysPerMonth: 26,
      reportedWorkingDays: 26,
      confirmedWorkingDays: 26,
      nonWorkingDays: 4,
      hasUncertainAttendance: false,
      hasPaymentReceipt: false,
      hasSupportingMessages: true,
      lastPaymentDate: '2026-10-20',
      disputeNotes: 'Contractor promised full settlement at month end, paid ₹10,000 in two instalments, ₹5,600 pending.',
    },
    payments: [
      {
        id: 'demo_pay_1',
        amount: 4000,
        date: '2026-10-10',
        method: 'cash',
        type: 'advance',
        note: 'Mid-month cash advance (Sample)',
        source: 'demo',
        verifiedByWorker: true,
      },
      {
        id: 'demo_pay_2',
        amount: 6000,
        date: '2026-10-20',
        method: 'upi',
        type: 'partial',
        note: 'UPI transfer via contractor phone (Sample)',
        source: 'demo',
        verifiedByWorker: true,
      },
    ],
    rateSegments: [],
    evidence: [
      {
        id: 'demo_ev_1',
        originalName: 'sample_upi_payment_6000.png',
        mimeType: 'image/png',
        sizeBytes: 42180,
        uploadedAt: now,
        category: 'payment_screenshot',
        status: 'user_confirmed',
        ocrEngine: 'tesseract-local',
        ocrConfidence: 88,
        extracted: {
          amount: 6000,
          date: '2026-10-20',
          referenceId: 'UPI/429418820194',
          senderOrReceiver: 'Mahendra Verma -> Ramesh',
          paymentAppOrBank: 'UPI',
          rawTextSnippet: 'Paid ₹6,000 to Ramesh on 20 Oct 2026. UPI Ref: 429418820194 (Sample)',
        },
        workerNotes: 'Fictional sample UPI screenshot for demonstration.',
        includeInPayments: false, // Already counted in demo_pay_2 to avoid double counting
      },
    ],
    checklist: [],
    messages: [
      {
        id: 'demo_msg_1',
        role: 'assistant',
        text:
          language === 'hinglish'
            ? 'Namaste! Yeh Demo Mode hai. Neeche Ramesh ka sample hisab aur voice chat dikhaya gaya hai. Aap naye sawal pooch sakte hain ya koi bhi jankari badal sakte hain.'
            : 'Welcome to Sample Demo Mode! Below is a fictional demonstration for Ramesh (Construction worker, ₹600/day, 26 days, ₹10,000 paid). You can continue speaking, upload files, or inspect the report.',
        language,
        timestamp: now,
      },
      {
        id: 'demo_msg_2',
        role: 'user',
        text:
          language === 'hinglish'
            ? 'Mera naam Ramesh hai. Maine construction site par 26 din kaam kiya, 600 rupay roz tay hua tha, par sirf 10,000 rupay mile hain.'
            : 'My name is Ramesh. I worked 26 days at a construction site at ₹600 per day, but I have only received ₹10,000 so far.',
        language,
        timestamp: now,
        extractedFields: ['name', 'workType', 'reportedWorkingDays', 'agreedWage', 'payments'],
      },
      {
        id: 'demo_msg_3',
        role: 'assistant',
        text:
          language === 'hinglish'
            ? 'Maine note kar liya: 26 din × ₹600 = ₹15,600 expected mazdoori, aur ₹10,000 mile hain, toh ₹5,600 baki ho sakte hain. Aap Evidence Centre mein saboot dekh sakte hain ya Report PDF download kar sakte hain.'
            : 'I have noted this: 26 days × ₹600/day = ₹15,600 expected wages, minus ₹10,000 received = ₹5,600 potential unpaid wages. You can review the Evidence Centre, Dispute Analysis, Draft Complaint, or download the PDF Report.',
        language,
        timestamp: now,
      },
    ],
    currentSlot: 'completed',
    aiStatus: getPublicAiStatus(cfg),
  };

  base.checklist = buildMissingEvidenceChecklist(base);
  return base;
}
