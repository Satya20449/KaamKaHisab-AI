import type { ComplaintDraft, SessionState } from '../../../shared/types.js';
import { calculateWages, formatInr } from './wageCalculator.js';
import { getBackendTranslations, tpl } from '../utils/translations.js';

export function generateComplaintDraft(session: SessionState): ComplaintDraft {
  const { workerInfo, payments, evidence } = session;
  const calc = calculateWages(workerInfo, payments, session.rateSegments, session.language);
  const t = getBackendTranslations(session.language);
  const c = t.backend.complaint;

  const workerName = workerInfo.name || '[Worker Name]';
  const workType = workerInfo.workType || '[Type of Work]';
  const workLocation = workerInfo.workLocation || '[Work Site / City]';
  const employerName = workerInfo.employerName || '[Employer / Contractor Name - if known]';
  const periodStr =
    workerInfo.startDate || workerInfo.endDate || workerInfo.isOngoing
      ? `${workerInfo.startDate || '[Start Date]'} to ${workerInfo.isOngoing ? 'Ongoing' : workerInfo.endDate || '[End Date]'}`
      : '[Employment Period]';

  const evidenceList =
    evidence.length > 0
      ? evidence.map(
          (e, idx) =>
            `${idx + 1}. ${e.originalName} (${e.category.replace('_', ' ')})` +
            (e.extracted.amount ? ` — Amount noted: ${formatInr(e.extracted.amount)}` : '') +
            (e.extracted.date ? `, Date: ${e.extracted.date}` : '') +
            (e.extracted.referenceId ? `, Ref: ${e.extracted.referenceId}` : '') +
            ` [${e.status === 'user_confirmed' ? 'Confirmed by worker' : 'Needs verification'}]`
        )
      : ['No documents uploaded yet (to be attached before submission if available).'];

  const paymentSummaryLines =
    payments.length > 0
      ? payments
          .map(
            (p, idx) =>
              `  - Payment ${idx + 1}: ${formatInr(p.amount)} (${p.type}${p.method && p.method !== 'unknown' ? `, ${p.method}` : ''}${p.date ? `, on ${p.date}` : ''})`
          )
          .join('\n')
      : '  - ₹0 reported received so far.';

  const subject = `${c.subjectPrefix} – ${workerName} (${workType} at ${workLocation})`;

  const outstandingLine = calc.hasOverpaymentDiscrepancy
    ? `Note: Reported payments (${formatInr(calc.totalPaymentsReported)}) currently exceed calculated expected wages (${formatInr(calc.expectedWages)}); worker should clarify records before submitting a monetary claim.`
    : `Potential Unpaid Wage Balance Claimed (Subject to Verification): ${formatInr(calc.potentialUnpaidWages)}`;

  const englishDraft = `DRAFT COMPLAINT — REQUIRES WORKER REVIEW BEFORE SUBMISSION
======================================================================

To,
The Labour Officer / Conciliation Authority / Authorised Grievance Redressal Officer,
[District Labour Office / Applicable Authority]
[District & State]

Subject: ${subject}

Respected Sir/Madam,

I, ${workerName}, respectfully submit this wage-payment grievance for your kind consideration and assistance in recovery/conciliation of my unpaid earned wages:

1. WORKER DETAILS:
   - Name / Identifier: ${workerName}
   - Work Performed: ${workType}
   - Work Site / Location: ${workLocation}

2. EMPLOYER / CONTRACTOR DETAILS (AS REPORTED):
   - Name / Firm: ${employerName}

3. EMPLOYMENT PERIOD & WAGE AGREEMENT (AS REPORTED):
   - Period of Work: ${periodStr}
   - Agreed Wage Rate: ${workerInfo.agreedWage ? `${formatInr(workerInfo.agreedWage)} (${workerInfo.wageFrequency || 'daily'})` : '[Agreed Wage Not Entered]'}
   - Reported Payable Working Days: ${calc.reportedWorkingDays} day(s)${calc.nonWorkingDays > 0 ? ` (${calc.nonWorkingDays} non-working day(s) excluded)` : ''}
   ${calc.estimatedOrUnverifiedDays > 0 ? `- Note on Attendance: ${calc.estimatedOrUnverifiedDays} day(s) marked as estimated/unverified by worker.` : ''}

4. WAGE CALCULATION & PAYMENT DETAILS:
   - Calculated Expected Wages: ${formatInr(calc.expectedWages)}
   - Total Payments Received: ${formatInr(calc.totalPaymentsReported)}
${paymentSummaryLines}
   - ${outstandingLine}

5. DESCRIPTION OF THE DISPUTE:
   I performed ${workType} at ${workLocation} during the period ${periodStr} on the basis of an agreed wage of ${workerInfo.agreedWage ? `${formatInr(workerInfo.agreedWage)} (${workerInfo.wageFrequency || 'daily'})` : '[Agreed Wage]'}. Despite completing ${calc.reportedWorkingDays} working day(s), full payment has not been settled as of today.${workerInfo.lastPaymentDate ? ` The last payment was received on ${workerInfo.lastPaymentDate}.` : ''}${workerInfo.disputeNotes ? ` Additional context: ${workerInfo.disputeNotes}` : ''}

6. SUPPORTING EVIDENCE AVAILABLE / ATTACHED:
${evidenceList.map((line) => `   ${line}`).join('\n')}

7. REQUESTED RESOLUTION:
   I humbly request the concerned authority to review this matter, call the concerned employer/contractor for verification and conciliation, and facilitate payment of my rightful pending wages${!calc.hasOverpaymentDiscrepancy && calc.potentialUnpaidWages > 0 ? ` amounting to ${formatInr(calc.potentialUnpaidWages)}` : ''}.

Thanking you,

Yours faithfully,
____________________________
Name: ${workerName}
Date: ${new Date().toISOString().slice(0, 10)}
Contact: [Add Phone / Address before submitting]

----------------------------------------------------------------------
DISCLAIMER: Generated as an assistance draft by KaamKaHisab AI. Please review and verify every date, amount, and attachment before submitting.`;

  const hinglishExplanation = `SHIKAYAT DRAFT KA HINGLISH VISTAR (Aapki Samajh Ke Liye):

Yeh ek "Draft Complaint" (taiyar kacha patra) hai — isko bhejne se pehle har number aur tareekh khud check karein:

1. Kise likha gaya hai: Yeh patra aapke jile ke Shram Vibhag (Labour Office) ya adhikari ke naam taiyar kiya gaya hai.
2. Aapki Jankari: Isme aapka naam (${workerName}), kaam (${workType}), jagah (${workLocation}), aur thekedar/malik ka naam (${employerName}) likha hai.
3. Hisab-Kitab:
   - Tay mazdoori: ${workerInfo.agreedWage ? `${formatInr(workerInfo.agreedWage)} (${workerInfo.wageFrequency || 'daily'})` : 'Abhi darj nahi'}
   - Kaam ke din: ${calc.reportedWorkingDays} din
   - Kul banne wali mazdoori: ${formatInr(calc.expectedWages)}
   - Ab tak mila paisa: ${formatInr(calc.totalPaymentsReported)}
   - Baki sambhavit rakam: ${calc.hasOverpaymentDiscrepancy ? '₹0 (mile hue paise zyada dikh rahe hain, kripya hisab check karein)' : formatInr(calc.potentialUnpaidWages)}
4. Saboot ki List: Jo bhi screenshots ya parchiyan aapne Evidence Centre mein upload ki hain, unki list isme jodi gayi hai.
5. Maang (Request): Patra mein adhikari se nivedan kiya gaya hai ki woh thekedar/malik ko bulakar janch aur samjhauta karayein aur aapki baki mazdoori dilwayein.

Zaroori Salah: Print karne ya online upload karne se pehle apna phone number aur sahi pata khali jagah mein zaroor bharein.`;

  return {
    isDraft: true,
    requiresWorkerReview: true,
    generatedAt: new Date().toISOString(),
    language: session.language,
    subject,
    englishDraft,
    localizedDraft: `${c.explanationHeader}\n\n${tpl(c.explanationBody, {
      name: workerName,
      workType,
      location: workLocation,
      employerName,
      expected: formatInr(calc.expectedWages),
      paid: formatInr(calc.totalPaymentsReported),
      unpaid: formatInr(calc.potentialUnpaidWages),
    })}`,
    hinglishExplanation,
    potentialOutstandingAmount: calc.potentialUnpaidWages,
    evidenceList,
    disclaimer:
      'This is a draft prepared for worker review only. KaamKaHisab AI does not file complaints automatically or verify legal claims.',
  };
}
