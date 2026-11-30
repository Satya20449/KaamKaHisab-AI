import type {
  InterviewSlot,
  Language,
  PaymentRecord,
  SessionState,
  WorkerInfo,
} from '../../../shared/types.js';
import { formatInr, calculateWages } from './wageCalculator.js';
import { getBackendTranslations, tpl } from '../utils/translations.js';

export function determineNextSlot(
  workerInfo: WorkerInfo,
  payments: PaymentRecord[],
  justAskedSlot?: InterviewSlot
): InterviewSlot {
  if (!workerInfo.name) return 'name';
  if (!workerInfo.workType) return 'workType';
  if (!workerInfo.workLocation) return 'workLocation';
  if (!workerInfo.employerName && justAskedSlot !== 'employerName') {
    // Employer is optional; ask once, skip if user moved on or declined
    if (justAskedSlot === undefined || justAskedSlot === 'workLocation') {
      return 'employerName';
    }
  }
  if (!workerInfo.startDate && !workerInfo.isOngoing && justAskedSlot !== 'period') {
    return 'period';
  }
  if (!workerInfo.agreedWage || workerInfo.agreedWage <= 0) return 'agreedWage';
  if (!workerInfo.reportedWorkingDays || workerInfo.reportedWorkingDays <= 0) return 'workingDays';
  if (payments.length === 0 && justAskedSlot !== 'payments') return 'payments';
  if (
    workerInfo.hasPaymentReceipt === undefined &&
    workerInfo.hasSupportingMessages === undefined &&
    justAskedSlot !== 'evidence'
  ) {
    return 'evidence';
  }
  return 'completed';
}

export function buildQuestionForSlot(
  slot: InterviewSlot,
  lang: Language,
  workerInfo: WorkerInfo,
  payments: PaymentRecord[],
  extractedFields: string[]
): string {
  const t = getBackendTranslations(lang).backend;
  const calc = calculateWages(workerInfo, payments, [], lang);
  const unpaidClause = calc.potentialUnpaidWages > 0
    ? ` ${tpl(t.dispute.unpaidSummary, {
        expected: formatInr(calc.expectedWages),
        paid: formatInr(calc.totalPaymentsReported),
        unpaid: formatInr(calc.potentialUnpaidWages),
      })}`
    : '';
  const reply = tpl(t.slots[slot], {
    namePrefix: workerInfo.name ? `${workerInfo.name}, ` : '',
    nameSuffix: workerInfo.name ? `, ${workerInfo.name}` : '',
    expected: formatInr(calc.expectedWages),
    paid: formatInr(calc.totalPaymentsReported),
    unpaidClause,
  });
  return `${extractedFields.length ? `${t.ackNoted} ` : ''}${reply}`;
}

export function getInitialGreeting(lang: Language): string {
  return getBackendTranslations(lang).backend.greeting;
}

export function getQuickRepliesForSlot(slot: InterviewSlot, lang: Language): string[] {
  return getBackendTranslations(lang).backend.quickReplies[slot];
}

export function buildNextAssistantTurn(
  session: SessionState,
  extractedFields: string[]
): { reply: string; nextSlot: InterviewSlot } {
  const nextSlot = determineNextSlot(
    session.workerInfo,
    session.payments,
    session.currentSlot
  );
  const reply = buildQuestionForSlot(
    nextSlot,
    session.language,
    session.workerInfo,
    session.payments,
    extractedFields
  );
  return { reply, nextSlot };
}
