import type {
  CalculationStep,
  PaymentRecord,
  WageCalculationResult,
  WageFrequency,
  WageRateSegment,
  WorkerInfo,
} from '../../../shared/types.js';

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
  rateSegments: WageRateSegment[] = []
): WageCalculationResult {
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
        label: 'Expected wages (Daily rate)',
        formula: `${reportedWorkingDays} reported working days × ${formatInr(agreedWage)}/day`,
        amount: expectedWages,
      });
    } else if (frequency === 'weekly') {
      const exactWeeks = reportedWorkingDays / 7;
      expectedWages = roundCurrency(exactWeeks * agreedWage);
      confirmedExpectedWages = roundCurrency((confirmedWorkingDays / 7) * agreedWage);
      steps.push({
        label: 'Expected wages (Weekly rate, pro-rata)',
        formula: `(${reportedWorkingDays} days ÷ 7 days/week) × ${formatInr(agreedWage)}/week`,
        amount: expectedWages,
        note: `Equivalent to ${formatInr(effectiveDailyRate)}/day`,
      });
    } else {
      expectedWages = roundCurrency((reportedWorkingDays / standardDaysPerMonth) * agreedWage);
      confirmedExpectedWages = roundCurrency(
        (confirmedWorkingDays / standardDaysPerMonth) * agreedWage
      );
      steps.push({
        label: 'Expected wages (Monthly rate, pro-rata)',
        formula: `(${reportedWorkingDays} days ÷ ${standardDaysPerMonth} working days/month) × ${formatInr(agreedWage)}/month`,
        amount: expectedWages,
        note: `Calculated using ${standardDaysPerMonth} standard days/month (${formatInr(effectiveDailyRate)}/day). Adjust if your agreement used 30 calendar days.`,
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
      label: `Total payments & advances received (${validPayments.length} ${validPayments.length === 1 ? 'entry' : 'entries'})`,
      formula: validPayments
        .map((p) => `${formatInr(p.amount)} (${p.type})`)
        .join(' + '),
      amount: -totalPaymentsReported,
      note: 'Includes partial payments and advances reported by worker or confirmed from evidence.',
    });
  } else {
    steps.push({
      label: 'Total payments received',
      formula: '₹0 reported received',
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
        label: 'Potential unpaid wages',
        formula: `${formatInr(expectedWages)} Expected − ${formatInr(totalPaymentsReported)} Received`,
        amount: potentialUnpaidWages,
        note:
          estimatedOrUnverifiedDays > 0
            ? `Note: Includes ${estimatedOrUnverifiedDays} day(s) marked uncertain/unverified.`
            : 'Based on worker-reported figures.',
      });
    } else {
      // Never produce a negative unpaid wage claim
      potentialUnpaidWages = 0;
      hasOverpaymentDiscrepancy = true;
      overpaymentOrDiscrepancy = roundCurrency(totalPaymentsReported - expectedWages);
      discrepancyExplanation =
        `Reported payments (${formatInr(totalPaymentsReported)}) exceed the calculated expected wages (${formatInr(expectedWages)}) by ${formatInr(overpaymentOrDiscrepancy)}. ` +
        `This may indicate unrecorded extra working days, overtime, an advance for future work, a different agreed wage rate, or duplicate payment entries.`;
      steps.push({
        label: 'Payment surplus / discrepancy detected',
        formula: `${formatInr(totalPaymentsReported)} Received − ${formatInr(expectedWages)} Expected`,
        amount: overpaymentOrDiscrepancy,
        note: discrepancyExplanation,
      });
      warnings.push(discrepancyExplanation);
    }
  }

  if (estimatedOrUnverifiedDays > 0) {
    warnings.push(
      `${estimatedOrUnverifiedDays} of ${reportedWorkingDays} working days are marked uncertain or unverified. Confirm attendance records before making a final claim.`
    );
  }
  if (agreedWage === 0) {
    warnings.push('Agreed wage rate is missing. Enter or speak the agreed wage to compute expected earnings.');
  }
  if (reportedWorkingDays === 0 && rateSegments.length === 0) {
    warnings.push('Number of working days is missing. Enter or speak the days worked to compute expected earnings.');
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
