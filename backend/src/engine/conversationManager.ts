import type {
  InterviewSlot,
  Language,
  PaymentRecord,
  SessionState,
  WorkerInfo,
} from '../../../shared/types.js';
import { formatInr, calculateWages } from './wageCalculator.js';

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
  const ackParts: string[] = [];
  if (extractedFields.length > 0) {
    if (lang === 'hinglish') {
      ackParts.push('Theek hai, maine note kar liya.');
    } else {
      ackParts.push('Got it, I have noted that.');
    }
  }

  const ack = ackParts.length > 0 ? `${ackParts[0]} ` : '';

  switch (slot) {
    case 'name':
      return lang === 'hinglish'
        ? `${ack}Shuru karne ke liye, aapka naam kya hai (ya koi naam jo aap use karna chahein)?`
        : `${ack}To begin, what is your name or preferred identifier?`;

    case 'workType':
      return lang === 'hinglish'
        ? `${ack}${workerInfo.name ? `${workerInfo.name} ji, ` : ''}aapne kis tarah ka kaam kiya (jaise construction, kheti, painting, factory, ya domestic work)?`
        : `${ack}${workerInfo.name ? `${workerInfo.name}, ` : ''}what type of work did you perform (for example: construction, agriculture, painting, factory, or domestic work)?`;

    case 'workLocation':
      return lang === 'hinglish'
        ? `${ack}Yeh kaam kis shehar ya jagah (work site) par hua tha?`
        : `${ack}Where was this work located (city, area, or work site)?`;

    case 'employerName':
      return lang === 'hinglish'
        ? `${ack}Kya aap thekedar ya employer ka naam batana chahenge? (Yeh optional hai — agar nahi batana ho toh "skip" bol dein.)`
        : `${ack}Would you like to share the employer or contractor name? (Optional — say "skip" if you prefer not to.)`;

    case 'period':
      return lang === 'hinglish'
        ? `${ack}Aapne yeh kaam kab shuru kiya tha aur kab tak chala (ya abhi bhi chal raha hai)?`
        : `${ack}When did you start this work, and when did it end (or is it still ongoing)?`;

    case 'agreedWage':
      return lang === 'hinglish'
        ? `${ack}Aapko kitni mazdoori dene ka wada hua tha — aur woh rozana (daily), hafta (weekly), ya mahine (monthly) ke hisab se thi?`
        : `${ack}How much wage were you promised, and was it daily, weekly, or monthly?`;

    case 'workingDays':
      return lang === 'hinglish'
        ? `${ack}Aapne kul kitne din kaam kiya, aur kya koi aise din the jab aap kaam par nahi gaye?`
        : `${ack}How many days did you work in total, and were there any days when you did not work?`;

    case 'payments':
      return lang === 'hinglish'
        ? `${ack}Ab tak aapko kul kitne paise mile hain (advance ya partial payment mila kar), aur aakhiri baar paisa kab mila tha? Agar bilkul nahi mila toh "zero" bol dein.`
        : `${ack}How much money have you received so far (including any advances or partial payments), and when was your last payment? Say "zero" if nothing has been paid.`;

    case 'evidence':
      return lang === 'hinglish'
        ? `${ack}Kya thekedar ne aapko koi receipt di thi, ya aapke paas UPI/bank screenshot, WhatsApp message ya haziri ki photo hai?`
        : `${ack}Did your employer give you any payment receipt, or do you have UPI screenshots, WhatsApp messages, or attendance notes supporting your claim?`;

    case 'completed': {
      const calc = calculateWages(workerInfo, payments);
      if (lang === 'hinglish') {
        return (
          `${ack}Dhanyavaad${workerInfo.name ? `, ${workerInfo.name} ji` : ''}! Aapki mukhya jankari mil gayi hai. ` +
          `Aapke bataye hisab se expected mazdoori ${formatInr(calc.expectedWages)} banti hai aur ab tak ${formatInr(calc.totalPaymentsReported)} mile hain` +
          (calc.potentialUnpaidWages > 0
            ? `, yani lagbhag ${formatInr(calc.potentialUnpaidWages)} baki ho sakte hain.`
            : '.') +
          ` Ab aap "Evidence Centre" mein screenshots upload kar sakte hain ya "Wage Assessment" aur "Dispute Analysis" dekh sakte hain. Koi jankari badalni ho toh yahin bol dein.`
        );
      }
      return (
        `${ack}Thank you${workerInfo.name ? `, ${workerInfo.name}` : ''}! I now have your core details. ` +
        `Based on your reported figures, expected wages are ${formatInr(calc.expectedWages)} and payments received are ${formatInr(calc.totalPaymentsReported)}` +
        (calc.potentialUnpaidWages > 0
          ? `, leaving ${formatInr(calc.potentialUnpaidWages)} as potential unpaid wages.`
          : '.') +
        ` You can now upload receipts or screenshots in the Evidence Centre, or review your Wage Assessment, Dispute Analysis, Draft Complaint, and PDF Report. Tell me anytime if you want to correct a number.`
      );
    }
  }
}

export function getInitialGreeting(lang: Language): string {
  if (lang === 'hinglish') {
    return 'Namaste! Main KaamKaHisab AI hoon. Aap apni mazdoori ki samasya aaram se bolkar bata sakte hain — jaise aapka naam, kaunsa kaam kiya, kitni dihadi tay hui thi, kitne din kaam kiya, aur ab tak kitna paisa mila.';
  }
  return 'Hello! I am KaamKaHisab AI. You can simply speak and tell me about your wage issue — such as your name, the type of work, your promised wage, how many days you worked, and how much you have been paid so far.';
}

export function getQuickRepliesForSlot(slot: InterviewSlot, lang: Language): string[] {
  if (lang === 'hinglish') {
    switch (slot) {
      case 'name':
        return ['Mera naam Ramesh hai', 'Mera naam Sunita hai'];
      case 'workType':
        return ['Main construction ka kaam karta hoon', 'Main kheti mazdoor hoon', 'Main factory helper hoon'];
      case 'workLocation':
        return ['Kaam Pune mein tha', 'Kaam Noida Sector 62 mein tha'];
      case 'employerName':
        return ['Thekedar ka naam Mahendra Verma hai', 'Skip'];
      case 'period':
        return ['1 Oct 2026 se 30 Oct 2026 tak', 'Abhi bhi kaam chal raha hai'];
      case 'agreedWage':
        return ['600 rupay roz tay hua tha', '15000 rupay mahina tay hua tha'];
      case 'workingDays':
        return ['Maine 26 din kaam kiya aur 4 din chutti thi', '20 din kaam kiya'];
      case 'payments':
        return ['Ab tak 10000 rupay mile hain', 'Abhi tak kuch nahi mila (zero)'];
      case 'evidence':
        return ['Mere paas UPI screenshot aur WhatsApp chat hai', 'Koi receipt nahi hai'];
      case 'completed':
        return ['Wage 650 rupay roz kar dein', 'Mujhe 2000 rupay aur mile the'];
    }
  }
  switch (slot) {
    case 'name':
      return ['My name is Ramesh', 'My name is Anita'];
    case 'workType':
      return ['I did construction work', 'I worked as an agricultural labourer', 'I worked as a painter'];
    case 'workLocation':
      return ['Work location was Pune', 'Work location was Bengaluru'];
    case 'employerName':
      return ['Contractor name is Mahendra Verma', 'Skip'];
    case 'period':
      return ['From 2026-10-01 to 2026-10-30', 'Still ongoing since 2026-10-01'];
    case 'agreedWage':
      return ['Agreed wage was ₹600 per day', 'Agreed salary was ₹15,000 per month'];
    case 'workingDays':
      return ['I worked 26 days and took 4 days off', 'I worked 22 days'];
    case 'payments':
      return ['I received ₹10,000 so far', 'Zero received so far'];
    case 'evidence':
      return ['I have UPI screenshots and WhatsApp messages', 'No receipt was provided'];
    case 'completed':
      return ['Update agreed wage to ₹650 per day', 'I also received ₹2,000 advance'];
  }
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
