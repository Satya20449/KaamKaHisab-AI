import type {
  CategorizedPoint,
  ChecklistItem,
  DisputeIntelligenceReport,
  SessionState,
} from '../../../shared/types.js';
import { calculateWages, formatInr } from './wageCalculator.js';

export function buildMissingEvidenceChecklist(session: SessionState): ChecklistItem[] {
  const existingById = new Map(session.checklist.map((c) => [c.id, c]));
  const hasCategory = (cats: string[]) =>
    session.evidence.some((e) => cats.includes(e.category));
  const hasConfirmedCategory = (cats: string[]) =>
    session.evidence.some((e) => cats.includes(e.category) && e.status === 'user_confirmed');

  const templates: Array<Omit<ChecklistItem, 'status' | 'workerNote'> & { autoStatus: ChecklistItem['status'] }> = [
    {
      id: 'chk_payment_upi',
      title: 'Bank or UPI Transaction Records',
      titleHinglish: 'Bank ya UPI payment ke screenshot / statement',
      description: 'Screenshots or bank passbook entries showing partial payments, advances, or zero recent credits.',
      descriptionHinglish: 'GPay, PhonePe, Paytm ya bank passbook ka record jisse mile hue paise aur tareekh dikhe.',
      priority: 'high',
      relatedEvidenceCategories: ['payment_screenshot'],
      autoStatus: hasConfirmedCategory(['payment_screenshot'])
        ? 'available'
        : hasCategory(['payment_screenshot'])
          ? 'needs_verification'
          : 'missing',
    },
    {
      id: 'chk_attendance',
      title: 'Attendance Records / Diary Notes',
      titleHinglish: 'Haziri register ya dinon ka likhit hisab',
      description: 'Site muster roll photo, supervisor card, pocket diary, or calendar marking days worked and days off.',
      descriptionHinglish: 'Site ka haziri card, diary mein likhe din, ya calendar jahan kaam aur chutti ke din likhe hon.',
      priority: 'high',
      relatedEvidenceCategories: ['attendance_record'],
      autoStatus: hasConfirmedCategory(['attendance_record'])
        ? 'available'
        : hasCategory(['attendance_record'])
          ? 'needs_verification'
          : session.workerInfo.hasUncertainAttendance
            ? 'missing'
            : 'needs_verification',
    },
    {
      id: 'chk_payment_receipt',
      title: 'Written Payment Receipts / Vouchers',
      titleHinglish: 'Thekedar ki di hui payment parchi / receipt',
      description: 'Any signed slip, cash voucher, or wage note issued by the contractor or employer.',
      descriptionHinglish: 'Thekedar ya malik dwara di gayi koi bhi likhit parchi ya voucher.',
      priority: 'medium',
      relatedEvidenceCategories: ['receipt'],
      autoStatus: hasConfirmedCategory(['receipt'])
        ? 'available'
        : hasCategory(['receipt']) || session.workerInfo.hasPaymentReceipt === true
          ? 'needs_verification'
          : 'missing',
    },
    {
      id: 'chk_whatsapp',
      title: 'WhatsApp / SMS Conversations',
      titleHinglish: 'WhatsApp chat, voice note ya SMS',
      description: 'Messages discussing wage rates, work dates, pending dues, or contractor promises.',
      descriptionHinglish: 'WhatsApp ya SMS par hui baat jisme dihadi, kaam ki tareekh ya baki paise ka zikr ho.',
      priority: 'high',
      relatedEvidenceCategories: ['whatsapp_chat'],
      autoStatus: hasConfirmedCategory(['whatsapp_chat'])
        ? 'available'
        : hasCategory(['whatsapp_chat']) || session.workerInfo.hasSupportingMessages === true
          ? 'needs_verification'
          : 'missing',
    },
    {
      id: 'chk_agreement',
      title: 'Work Agreement / Rate Confirmation',
      titleHinglish: 'Kaam aur mazdoori tay hone ka saboot',
      description: 'Written note, job message, or site pass confirming the agreed wage rate and frequency.',
      descriptionHinglish: 'Koi message, card ya likhit baat jisse tay hui mazdoori (rate) ki pushti ho.',
      priority: 'medium',
      relatedEvidenceCategories: ['work_agreement'],
      autoStatus: hasConfirmedCategory(['work_agreement'])
        ? 'available'
        : hasCategory(['work_agreement'])
          ? 'needs_verification'
          : 'missing',
    },
    {
      id: 'chk_contractor_details',
      title: 'Employer / Contractor Identification',
      titleHinglish: 'Thekedar ya malik ka naam, phone aur site pata',
      description: 'Full name, phone number, or company/site address of the person or firm that engaged you.',
      descriptionHinglish: 'Jisne kaam par rakha uska poora naam, mobile number, ya kaam ki jagah ka sahi pata.',
      priority: 'high',
      relatedEvidenceCategories: ['other'],
      autoStatus:
        session.workerInfo.employerName && session.workerInfo.workLocation
          ? 'needs_verification'
          : 'missing',
    },
    {
      id: 'chk_witness',
      title: 'Co-worker / Witness Information',
      titleHinglish: 'Saathi mazdoor (gawah) ki jankari',
      description: 'Names or willingness of fellow workers who worked on the same site and know your attendance/rate.',
      descriptionHinglish: 'Saath kaam karne wale kisi mazdoor ka naam jo aapke kaam aur haziri ki gawahi de sake.',
      priority: 'medium',
      relatedEvidenceCategories: ['other'],
      autoStatus: 'missing',
    },
    {
      id: 'chk_completion',
      title: 'Work Completion / Site Proof',
      titleHinglish: 'Kaam poora hone ya work site ki photo',
      description: 'Site photos, gate passes, or supervisor sign-off showing your presence and completed work.',
      descriptionHinglish: 'Work site ki photo, gate pass, ya kaam poora hone ka koi nishan.',
      priority: 'low',
      relatedEvidenceCategories: ['other'],
      autoStatus: hasCategory(['other']) ? 'needs_verification' : 'missing',
    },
  ];

  return templates.map((tpl) => {
    const prev = existingById.get(tpl.id);
    // Preserve explicit manual user updates if they marked it available/missing/needs_verification
    const status = prev ? prev.status : tpl.autoStatus;
    return {
      id: tpl.id,
      title: tpl.title,
      titleHinglish: tpl.titleHinglish,
      description: tpl.description,
      descriptionHinglish: tpl.descriptionHinglish,
      status,
      priority: tpl.priority,
      relatedEvidenceCategories: tpl.relatedEvidenceCategories,
      workerNote: prev?.workerNote,
    };
  });
}

export function generateDisputeIntelligence(session: SessionState): DisputeIntelligenceReport {
  const { workerInfo, payments, evidence } = session;
  const calc = calculateWages(workerInfo, payments, session.rateSegments);
  const checklist = buildMissingEvidenceChecklist(session);
  const categorizedFacts: CategorizedPoint[] = [];
  const inconsistencies: string[] = [];

  // 1. Worker-provided facts
  if (workerInfo.name) {
    categorizedFacts.push({
      category: 'worker_provided',
      label: 'Worker Identifier',
      detail: workerInfo.name,
    });
  }
  if (workerInfo.workType) {
    categorizedFacts.push({
      category: 'worker_provided',
      label: 'Type of Work',
      detail: workerInfo.workType,
    });
  }
  if (workerInfo.workLocation) {
    categorizedFacts.push({
      category: 'worker_provided',
      label: 'Work Location',
      detail: workerInfo.workLocation,
    });
  }
  if (workerInfo.agreedWage) {
    categorizedFacts.push({
      category: 'worker_provided',
      label: 'Reported Agreed Wage',
      detail: `${formatInr(workerInfo.agreedWage)} (${workerInfo.wageFrequency || 'daily'})`,
    });
  }
  if (workerInfo.reportedWorkingDays) {
    categorizedFacts.push({
      category: 'worker_provided',
      label: 'Reported Working Days',
      detail: `${workerInfo.reportedWorkingDays} day(s)${workerInfo.nonWorkingDays ? `, excluding ${workerInfo.nonWorkingDays} non-working day(s)` : ''}`,
    });
  }

  // 2. Document-extracted details
  for (const ev of evidence) {
    const parts: string[] = [];
    if (ev.extracted.amount) parts.push(`Amount: ${formatInr(ev.extracted.amount)}`);
    if (ev.extracted.date) parts.push(`Date: ${ev.extracted.date}`);
    if (ev.extracted.referenceId) parts.push(`Ref: ${ev.extracted.referenceId}`);
    if (ev.extracted.senderOrReceiver) parts.push(`Party: ${ev.extracted.senderOrReceiver}`);

    const detail =
      parts.length > 0
        ? `${ev.originalName} (${ev.category}) — ${parts.join(', ')} [Status: ${ev.status}]`
        : `${ev.originalName} (${ev.category}) — No transaction fields extracted [Status: ${ev.status}]`;

    categorizedFacts.push({
      category: ev.status === 'user_confirmed' ? 'document_extracted' : 'unverified',
      label: `Uploaded File: ${ev.originalName}`,
      detail,
    });
  }

  // 3. Calculated values
  if (calc.isCompleteForCalculation) {
    categorizedFacts.push({
      category: 'calculated',
      label: 'Calculated Expected Wages',
      detail: `${formatInr(calc.expectedWages)} (${calc.reportedWorkingDays} days at ${formatInr(calc.effectiveDailyRate)}/day equivalent)`,
    });
    categorizedFacts.push({
      category: 'calculated',
      label: 'Total Reported Payments',
      detail: formatInr(calc.totalPaymentsReported),
    });
    categorizedFacts.push({
      category: 'calculated',
      label: calc.hasOverpaymentDiscrepancy
        ? 'Payment Surplus / Discrepancy'
        : 'Potential Unpaid Wages',
      detail: calc.hasOverpaymentDiscrepancy
        ? `${formatInr(calc.overpaymentOrDiscrepancy)} surplus reported above calculated expected wages`
        : `${formatInr(calc.potentialUnpaidWages)} (subject to verification of days & receipts)`,
    });
  }

  // 4. Unverified items
  if (workerInfo.hasUncertainAttendance || calc.estimatedOrUnverifiedDays > 0) {
    categorizedFacts.push({
      category: 'unverified',
      label: 'Attendance Certainty',
      detail: `${calc.estimatedOrUnverifiedDays} working day(s) are marked uncertain/estimated and require diary or muster roll confirmation.`,
    });
  }
  if (!evidence.some((e) => e.status === 'user_confirmed')) {
    categorizedFacts.push({
      category: 'unverified',
      label: 'Independent Corroboration',
      detail: 'Employer conduct and verbal wage agreements remain unverified assertions until supported by independent records or conciliation.',
    });
  }

  // 5. Missing items & Inconsistency checks
  const missingFields: string[] = [];
  if (!workerInfo.employerName) missingFields.push('Employer/contractor name');
  if (!workerInfo.startDate) missingFields.push('Employment start date');
  if (!workerInfo.endDate && !workerInfo.isOngoing) missingFields.push('Employment end date or ongoing status');
  if (!workerInfo.agreedWage) missingFields.push('Agreed wage rate');
  if (!workerInfo.reportedWorkingDays) missingFields.push('Total working days');
  if (evidence.length === 0) missingFields.push('Uploaded supporting evidence (screenshots, receipts, or notes)');

  for (const mf of missingFields) {
    categorizedFacts.push({
      category: 'missing',
      label: 'Missing Information',
      detail: mf,
    });
  }

  // Inconsistencies requiring clarification
  if (calc.hasOverpaymentDiscrepancy && calc.discrepancyExplanation) {
    inconsistencies.push(calc.discrepancyExplanation);
  }
  if (workerInfo.startDate && workerInfo.endDate && workerInfo.reportedWorkingDays) {
    const s = Date.parse(workerInfo.startDate);
    const e = Date.parse(workerInfo.endDate);
    if (!Number.isNaN(s) && !Number.isNaN(e) && e >= s) {
      const calendarDays = Math.floor((e - s) / (1000 * 60 * 60 * 24)) + 1;
      if (workerInfo.reportedWorkingDays > calendarDays) {
        inconsistencies.push(
          `Reported working days (${workerInfo.reportedWorkingDays}) exceed the calendar span between ${workerInfo.startDate} and ${workerInfo.endDate} (${calendarDays} calendar days). Clarify the dates or working days.`
        );
      }
    }
  }
  const linkedEvidencePaymentTotal = evidence
    .filter((e) => e.includeInPayments && e.extracted.amount)
    .reduce((acc, e) => acc + (e.extracted.amount || 0), 0);
  if (
    linkedEvidencePaymentTotal > 0 &&
    calc.totalPaymentsReported > 0 &&
    linkedEvidencePaymentTotal > calc.totalPaymentsReported
  ) {
    inconsistencies.push(
      `Confirmed evidence amounts (${formatInr(linkedEvidencePaymentTotal)}) exceed total payments in the ledger (${formatInr(calc.totalPaymentsReported)}). Check if all screenshots are included.`
    );
  }
  if (workerInfo.hasPaymentReceipt === true && !evidence.some((e) => e.category === 'receipt')) {
    inconsistencies.push(
      'You mentioned having a payment receipt, but none is uploaded yet in the Evidence Centre.'
    );
  }

  const availableEvidenceSummary = evidence.map(
    (e) =>
      `${e.originalName} (${e.category.replace('_', ' ')}) — ${
        e.status === 'user_confirmed' ? 'Worker-confirmed details' : 'Uploaded (unverified)'
      }${e.extracted.amount ? `, ${formatInr(e.extracted.amount)}` : ''}`
  );

  const missingEvidenceSummary = checklist
    .filter((c) => c.status !== 'available')
    .map((c) => `${c.title} [${c.status === 'missing' ? 'Missing' : 'Needs verification'}]`);

  const suggestedNextSteps: string[] = [
    missingEvidenceSummary.length > 0
      ? 'Gather and upload any available missing items from the checklist (especially UPI/bank screenshots, WhatsApp chats, or handwritten attendance notes).'
      : 'Review your uploaded evidence entries and confirm extracted amounts and dates.',
    inconsistencies.length > 0
      ? 'Resolve the flagged inconsistencies in Wage Assessment before finalizing your complaint draft.'
      : 'Verify every figure in the Wage Assessment step-by-step calculation.',
    'Review the generated Draft Complaint (English + Hinglish explanation) and edit any details to reflect exact facts.',
    'Download the Wage Dispute Report PDF and check the Government Grievance Guidance section to identify the appropriate local Labour Office, SAMADHAN portal, or free legal aid clinic (NALSA).',
  ];

  const situationSummary =
    `${workerInfo.name || 'The worker'} reports performing ${workerInfo.workType || 'informal labour'}` +
    `${workerInfo.workLocation ? ` at ${workerInfo.workLocation}` : ''}` +
    `${workerInfo.employerName ? ` under ${workerInfo.employerName}` : ''}. ` +
    (calc.isCompleteForCalculation
      ? calc.hasOverpaymentDiscrepancy
        ? `Based on worker-reported figures, calculated expected wages are ${formatInr(calc.expectedWages)} while reported payments total ${formatInr(calc.totalPaymentsReported)} (showing a ${formatInr(calc.overpaymentOrDiscrepancy)} surplus requiring clarification).`
        : `Based on worker-reported figures, calculated expected wages are ${formatInr(calc.expectedWages)}, reported payments are ${formatInr(calc.totalPaymentsReported)}, and potential unpaid wages are ${formatInr(calc.potentialUnpaidWages)}.`
      : 'Core wage rate or working-day figures are still incomplete for a full calculation.');

  return {
    generatedAt: new Date().toISOString(),
    situationSummary,
    agreedWageSummary: workerInfo.agreedWage
      ? `${formatInr(workerInfo.agreedWage)} per ${workerInfo.wageFrequency || 'daily'} (effective ${formatInr(calc.effectiveDailyRate)}/day)`
      : 'Not yet provided by worker.',
    workingPeriodSummary:
      workerInfo.startDate || workerInfo.endDate || workerInfo.isOngoing
        ? `Start: ${workerInfo.startDate || 'Not specified'} | End: ${workerInfo.isOngoing ? 'Ongoing' : workerInfo.endDate || 'Not specified'}`
        : 'Employment dates not yet specified.',
    workingDaysSummary: workerInfo.reportedWorkingDays
      ? `${calc.reportedWorkingDays} reported working days (${calc.confirmedWorkingDays} confirmed, ${calc.estimatedOrUnverifiedDays} uncertain/unverified, ${calc.nonWorkingDays} non-working days noted)`
      : 'Working days not yet provided.',
    paymentsReceivedSummary:
      payments.length > 0
        ? `${formatInr(calc.totalPaymentsReported)} across ${payments.length} reported payment(s)` +
          (calc.totalAdvancePayments > 0 ? ` (including ${formatInr(calc.totalAdvancePayments)} advance)` : '')
        : 'No payments reported (₹0).',
    wageDiscrepancySummary: calc.hasOverpaymentDiscrepancy
      ? calc.discrepancyExplanation || 'Reported payments exceed calculated expected wages.'
      : calc.isCompleteForCalculation
        ? `Potential unpaid wages: ${formatInr(calc.potentialUnpaidWages)} (calculated as ${formatInr(calc.expectedWages)} expected minus ${formatInr(calc.totalPaymentsReported)} received).`
        : 'Cannot calculate discrepancy until wage rate and working days are entered.',
    availableEvidenceSummary,
    missingEvidenceSummary,
    inconsistencies,
    suggestedNextSteps,
    categorizedFacts,
    disclaimer:
      'Important: This analysis organizes information reported by the worker and text extracted from uploaded files. It does not independently verify employment records or prove employer wrongdoing.',
  };
}
