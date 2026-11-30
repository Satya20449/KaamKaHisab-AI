import type {
  CalculationStep,
  Language,
  PaymentRecord,
  WageCalculationResult,
  WageFrequency,
  WageRateSegment,
  WorkerInfo,
} from '../../../shared/types.js';
import { getBackendTranslations, tpl } from '../utils/translations.js';

function roundCurrency(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function formatInr(amount: number): string {
  return `₹${amount.toLocaleString('en-IN', {
    maximumFractionDigits: 2,
  })}`;
}

export function computeEffectiveDailyRate(
  agreedWage: number,
  frequency: WageFrequency,
  standardDaysPerMonth = 26
): number {
  if (agreedWage <= 0) return 0;
  if (frequency === 'daily') return agreedWage;
  if (frequency === 'weekly') return agreedWage / 7;
  const divisor = standardDaysPerMonth > 0 ? standardDaysPerMonth : 26;
  return agreedWage / divisor;
}

export function calculateWages(
  workerInfo: WorkerInfo,
  payments: PaymentRecord[],
  rateSegments: WageRateSegment[] = [],
  lang: Language = 'en'
): WageCalculationResult {
  const t = getBackendTranslations(lang);
  const frequency: WageFrequency = workerInfo.wageFrequency || 'daily';
  const agreedWage = Math.max(0, Number(workerInfo.agreedWage) || 0);
  const standardDaysPerMonth =
    workerInfo.standardDaysPerMonth && workerInfo.standardDaysPerMonth > 0
      ? workerInfo.standardDaysPerMonth
      : 26;

  const nonWorkingDays = Math.max(0, Number(workerInfo.nonWorkingDays) || 0);
  const reportedWorkingDays = Math.max(0, Number(workerInfo.reportedWorkingDays) || 0);
  const confirmedWorkingDays =
    workerInfo.confirmedWorkingDays !== undefined
      ? Math.min(reportedWorkingDays, Math.max(0, Number(workerInfo.confirmedWorkingDays) || 0))
      : workerInfo.hasUncertainAttendance
        ? 0
        : reportedWorkingDays;

  const estimatedOrUnverifiedDays = Math.max(0, reportedWorkingDays - confirmedWorkingDays);

  const effectiveDailyRate = roundCurrency(
    computeEffectiveDailyRate(agreedWage, frequency, standardDaysPerMonth)
  );

  const steps: CalculationStep[] = [];
  const warnings: string[] = [];

  let expectedWages = 0;
  let confirmedExpectedWages = 0;

  if (rateSegments.length > 0) {
    // Support multiple wage rates cleanly without double counting
    for (const seg of rateSegments) {
      const segDaily = computeEffectiveDailyRate(
        Math.max(0, seg.rate),
        seg.frequency,
        standardDaysPerMonth
      );
      const segExpected = roundCurrency(Math.max(0, seg.days) * segDaily);
      expectedWages = roundCurrency(expectedWages + segExpected);
      if (seg.verified) {
        confirmedExpectedWages = roundCurrency(confirmedExpectedWages + segExpected);
      }
      steps.push({
        label: `Rate segment: ${seg.label}`,
        formula: `${seg.days} days × ${formatInr(roundCurrency(segDaily))}/day (${formatInr(seg.rate)} ${seg.frequency})`,
        amount: segExpected,
        note: seg.verified ? 'Confirmed rate segment' : 'Reported / unverified rate segment',
      });
    }
  } else if (agreedWage > 0 && reportedWorkingDays > 0) {
    if (frequency === 'daily') {
      expectedWages = roundCurrency(reportedWorkingDays * agreedWage);
      confirmedExpectedWages = roundCurrency(confirmedWorkingDays * agreedWage);
      steps.push({
        label: t.backend.calc.stepExpectedWages,
        formula: `${reportedWorkingDays} ${t.common.days} × ${formatInr(agreedWage)} (${t.common.perDay})`,
        amount: expectedWages,
      });
    } else if (frequency === 'weekly') {
      const exactWeeks = reportedWorkingDays / 7;
      expectedWages = roundCurrency(exactWeeks * agreedWage);
      confirmedExpectedWages = roundCurrency((confirmedWorkingDays / 7) * agreedWage);
      steps.push({
        label: t.backend.calc.stepWeeklyRate,
        formula: `(${reportedWorkingDays} ${t.common.days} ÷ 7) × ${formatInr(agreedWage)} (${t.common.perWeek})`,
        amount: expectedWages,
        note: `${formatInr(effectiveDailyRate)} ${t.common.perDay}`,
      });
    } else {
      expectedWages = roundCurrency((reportedWorkingDays / standardDaysPerMonth) * agreedWage);
      confirmedExpectedWages = roundCurrency(
        (confirmedWorkingDays / standardDaysPerMonth) * agreedWage
      );
      steps.push({
        label: t.backend.calc.stepMonthlyRate,
        formula: `(${reportedWorkingDays} ${t.common.days} ÷ ${standardDaysPerMonth}) × ${formatInr(agreedWage)} (${t.common.perMonth})`,
        amount: expectedWages,
        note: `${formatInr(effectiveDailyRate)} ${t.common.perDay}`,
      });
    }
  }

  if (nonWorkingDays > 0) {
    steps.push({
      label: 'Non-working / absent days noted',
      formula: `${nonWorkingDays} non-working days excluded from payable working days`,
      amount: 0,
      note: 'Already excluded so non-working days are not double-counted.',
    });
  }

  // Sum payments carefully (all reported payments & advances reduce outstanding balance)
  const validPayments = payments.filter((p) => Number.isFinite(p.amount) && p.amount > 0);
  const totalPaymentsReported = roundCurrency(
    validPayments.reduce((sum, p) => sum + p.amount, 0)
  );
  const totalAdvancePayments = roundCurrency(
    validPayments
      .filter((p) => p.type === 'advance')
      .reduce((sum, p) => sum + p.amount, 0)
  );

  if (validPayments.length > 0) {
    steps.push({
      label: `${t.backend.calc.stepPayments} (${validPayments.length})`,
      formula: validPayments
        .map((p) => `${formatInr(p.amount)} (${p.type})`)
        .join(' + '),
      amount: -totalPaymentsReported,
    });
  } else {
    steps.push({
      label: t.backend.calc.stepPayments,
      formula: '₹0',
      amount: 0,
    });
  }

  let potentialUnpaidWages = 0;
  let overpaymentOrDiscrepancy = 0;
  let hasOverpaymentDiscrepancy = false;
  let discrepancyExplanation: string | undefined;

  if (expectedWages > 0 || totalPaymentsReported > 0) {
    const netDiff = roundCurrency(expectedWages - totalPaymentsReported);
    if (netDiff >= 0) {
      potentialUnpaidWages = netDiff;
      steps.push({
        label: t.backend.calc.stepUnpaid,
        formula: `${formatInr(expectedWages)} − ${formatInr(totalPaymentsReported)}`,
        amount: potentialUnpaidWages,
      });
    } else {
      // Never produce a negative unpaid wage claim
      potentialUnpaidWages = 0;
      hasOverpaymentDiscrepancy = true;
      overpaymentOrDiscrepancy = roundCurrency(totalPaymentsReported - expectedWages);
      discrepancyExplanation = tpl(t.backend.calc.discrepancyExplanation, {
        paid: formatInr(totalPaymentsReported),
        expected: formatInr(expectedWages),
        diff: formatInr(overpaymentOrDiscrepancy),
      });
      steps.push({
        label: t.backend.calc.stepSurplus,
        formula: `${formatInr(totalPaymentsReported)} − ${formatInr(expectedWages)}`,
        amount: overpaymentOrDiscrepancy,
        note: discrepancyExplanation,
      });
      warnings.push(discrepancyExplanation);
    }
  }

  if (estimatedOrUnverifiedDays > 0) {
    warnings.push(t.backend.calc.warningUncertain);
  }
  if (agreedWage === 0) {
    warnings.push(t.backend.calc.warningNoWage);
  }
  if (reportedWorkingDays === 0 && rateSegments.length === 0) {
    warnings.push(t.backend.calc.warningNoDays);
  }

  const isCompleteForCalculation =
    (agreedWage > 0 && reportedWorkingDays > 0) || rateSegments.length > 0;

  return {
    wageFrequency: frequency,
    agreedWage,
    effectiveDailyRate,
    reportedWorkingDays,
    confirmedWorkingDays,
    estimatedOrUnverifiedDays,
    nonWorkingDays,
    standardDaysPerMonth,
    expectedWages,
    confirmedExpectedWages,
    totalPaymentsReported,
    totalAdvancePayments,
    potentialUnpaidWages,
    overpaymentOrDiscrepancy,
    hasOverpaymentDiscrepancy,
    discrepancyExplanation,
    steps,
    warnings,
    isCompleteForCalculation,
  };
}
