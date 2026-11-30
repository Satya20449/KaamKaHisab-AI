import type {
  InterviewSlot,
  PaymentRecord,
  WageFrequency,
  WorkerInfo,
} from '../../../shared/types.js';

export interface ExtractionResult {
  updatedWorkerInfo: Partial<WorkerInfo>;
  newPayments: PaymentRecord[];
  replacePaymentsTotal?: number;
  extractedFieldNames: string[];
  isCorrection: boolean;
}

const WORK_TYPES: Array<{ keywords: string[]; label: string }> = [
  { keywords: ['construction', 'mason', 'mistri', 'rajmistri', 'beldar', 'mazdoor', 'labour', 'labor', 'building', 'cement', 'chunai', 'plaster', 'site'], label: 'Construction work' },
  { keywords: ['agriculture', 'farm', 'kheti', 'khet', 'fasal', 'harvest', 'kisan', 'tractor', 'sowing', 'katai'], label: 'Agricultural labour' },
  { keywords: ['paint', 'painter', 'putai', 'whitewash'], label: 'Painting / Finishing work' },
  { keywords: ['plumb', 'plumber', 'pipe', 'fitting'], label: 'Plumbing work' },
  { keywords: ['electric', 'electrician', 'wiring', 'bijli'], label: 'Electrical work' },
  { keywords: ['carpenter', 'wood', 'badhai', 'furniture'], label: 'Carpentry work' },
  { keywords: ['domestic', 'housekeeping', 'safai', 'cleaner', 'maid', 'cook', 'gharelu'], label: 'Domestic / Housekeeping work' },
  { keywords: ['driver', 'auto', 'truck', 'delivery', 'loader', 'loading', 'unloading', 'godown', 'warehouse'], label: 'Transport / Loading / Delivery work' },
  { keywords: ['factory', 'garment', 'tailor', 'silai', 'textile', 'packing', 'workshop', 'helper'], label: 'Factory / Workshop labour' },
  { keywords: ['security', 'guard', 'watchman', 'chowkidar'], label: 'Security / Watchman work' },
];

const LOCATION_NOISE_WORDS = new Set(['kaam', 'work', 'wage', 'rupees', 'rupay', 'din', 'days', 'month', 'week', 'contractor', 'thekedar']);

function parseIndianNumber(raw: string): number | null {
  const cleaned = raw.replace(/,/g, '').trim();
  const num = Number(cleaned);
  return Number.isFinite(num) && num > 0 ? num : null;
}

function cleanEntityText(text: string): string {
  return text.replace(/[.,;!?]+$/g, '').trim();
}

export function extractInfoFromUtterance(
  text: string,
  currentSlot: InterviewSlot,
  existingWorkerInfo: WorkerInfo
): ExtractionResult {
  const normalized = text.trim();
  const lower = normalized.toLowerCase();
  const updatedWorkerInfo: Partial<WorkerInfo> = {};
  const newPayments: PaymentRecord[] = [];
  const extractedFieldNames: string[] = [];
  let replacePaymentsTotal: number | undefined;

  const isCorrection = /\b(actually|nahi|galat|sorry|change|update|correct|mistake|theek|badal|replace|not\s+\d+)\b/i.test(
    lower
  );

  // 1. Name extraction (English + Hinglish)
  const namePatterns = [
    /(?:my name is|i am|this is|name\s*[:\-]?)\s+([A-Za-z][A-Za-z\s]{1,30}?)(?=\s+(?:and|from|in|working|kaam|mera|main|at|,\s|$))/i,
    /(?:mera naam|naam|main)\s+([A-Za-z][A-Za-z\s]{1,25}?)\s+(?:hai|hoon|hu|bol raha|bol rahi)\b/i,
  ];
  for (const pat of namePatterns) {
    const m = normalized.match(pat);
    if (m && m[1]) {
      const candidate = cleanEntityText(m[1]);
      if (candidate.length >= 2 && candidate.length <= 35 && !/\d/.test(candidate)) {
        updatedWorkerInfo.name = candidate;
        extractedFieldNames.push('name');
        break;
      }
    }
  }
  if (!updatedWorkerInfo.name && currentSlot === 'name' && normalized.split(/\s+/).length <= 4 && !/\d/.test(normalized)) {
    const cleaned = cleanEntityText(normalized.replace(/^(hi|hello|namaste|haan|ji)\s+/i, ''));
    if (cleaned.length >= 2 && cleaned.length <= 35) {
      updatedWorkerInfo.name = cleaned;
      extractedFieldNames.push('name');
    }
  }

  // 2. Work type extraction
  for (const wt of WORK_TYPES) {
    if (wt.keywords.some((kw) => new RegExp(`\\b${kw}\\b`, 'i').test(lower))) {
      updatedWorkerInfo.workType = wt.label;
      extractedFieldNames.push('workType');
      break;
    }
  }
  if (!updatedWorkerInfo.workType && currentSlot === 'workType' && normalized.length >= 3 && normalized.length <= 80 && !/\d{3,}/.test(normalized)) {
    updatedWorkerInfo.workType = cleanEntityText(normalized);
    extractedFieldNames.push('workType');
  }

  // 3. Employer / Contractor extraction (optional)
  const employerPatterns = [
    /(?:employer|contractor|thekedar|malik|boss|company|seth)\s*(?:name|ka naam|naam|is|hai)?\s*[:\-]?\s*([A-Za-z][A-Za-z0-9\s.&'-]{1,40}?)(?=\s+(?:at|in|from|ke paas|ne|promised|bola|,|$))/i,
    /(?:under|with|for)\s+([A-Za-z][A-Za-z0-9\s.&'-]{2,35}?)\s+(?:contractor|thekedar|company|builders?)\b/i,
  ];
  for (const pat of employerPatterns) {
    const m = normalized.match(pat);
    if (m && m[1]) {
      const emp = cleanEntityText(m[1]);
      if (emp.length >= 2 && !/^(my|the|a|an|none|no|skip|nahi)$/i.test(emp)) {
        updatedWorkerInfo.employerName = emp;
        extractedFieldNames.push('employerName');
        break;
      }
    }
  }
  if (
    !updatedWorkerInfo.employerName &&
    currentSlot === 'employerName' &&
    !/\b(skip|no|nahi|don'?t know|pata nahi|anonymous|none)\b/i.test(lower) &&
    normalized.length >= 2 &&
    normalized.length <= 50
  ) {
    updatedWorkerInfo.employerName = cleanEntityText(normalized);
    extractedFieldNames.push('employerName');
  }

  // 4. Work location extraction
  const locPatterns = [
    /(?:location|site|city|place|jagah|worked in|working in|kaam.*?\bin\b|se)\s*(?:is|at|in|hai)?\s*[:\-]?\s*([A-Za-z][A-Za-z0-9\s,-]{2,45}?)(?=\s+(?:from|since|for|wage|salary|and|pe|par|$))/i,
  ];
  for (const pat of locPatterns) {
    const m = normalized.match(pat);
    if (m && m[1]) {
      const loc = cleanEntityText(m[1]);
      const firstWord = loc.toLowerCase().split(/\s+/)[0];
      if (loc.length >= 2 && !LOCATION_NOISE_WORDS.has(firstWord) && !/^\d+$/.test(loc)) {
        updatedWorkerInfo.workLocation = loc;
        extractedFieldNames.push('workLocation');
        break;
      }
    }
  }
  if (
    !updatedWorkerInfo.workLocation &&
    currentSlot === 'workLocation' &&
    normalized.length >= 2 &&
    normalized.length <= 60 &&
    !/^\d+$/.test(normalized)
  ) {
    updatedWorkerInfo.workLocation = cleanEntityText(normalized);
    extractedFieldNames.push('workLocation');
  }

  // 5. Wage frequency & agreed wage extraction
  let detectedFreq: WageFrequency | undefined;
  if (/\b(per day|a day|daily|roz|rozana|dihadi|per-day|\/day)\b/i.test(lower)) {
    detectedFreq = 'daily';
  } else if (/\b(per week|weekly|hafta|hafte|har hafte|\/week)\b/i.test(lower)) {
    detectedFreq = 'weekly';
  } else if (/\b(per month|monthly|mahina|mahine|salary|tankhwa|vetan|\/month)\b/i.test(lower)) {
    detectedFreq = 'monthly';
  }

  const wagePatterns = [
    /(?:agreed|promised|rate|wage|salary|dihadi|roz|milega|bola|theka|pay)\s*(?:was|is|of|tha|hai|at|@)?\s*(?:rs\.?|inr|₹)?\s*([\d,]+(?:\.\d{1,2})?)/i,
    /(?:rs\.?|inr|₹)\s*([\d,]+(?:\.\d{1,2})?)\s*(?:per day|a day|daily|roz|rozana|dihadi|per week|weekly|hafte|per month|monthly|mahine|\/day|\/week|\/month)/i,
    /([\d,]+(?:\.\d{1,2})?)\s*(?:rupees?|rupay|rs\.?|inr|₹)?\s*(?:per day|a day|daily|roz|rozana|dihadi|pe|par|per week|weekly|hafte|per month|monthly|mahine|\/day|\/week|\/month)/i,
  ];
  for (const pat of wagePatterns) {
    const m = normalized.match(pat);
    if (m && m[1]) {
      const val = parseIndianNumber(m[1]);
      if (val !== null) {
        updatedWorkerInfo.agreedWage = val;
        extractedFieldNames.push('agreedWage');
        break;
      }
    }
  }
  if (detectedFreq) {
    updatedWorkerInfo.wageFrequency = detectedFreq;
    if (!extractedFieldNames.includes('wageFrequency')) {
      extractedFieldNames.push('wageFrequency');
    }
  }
  if (!updatedWorkerInfo.agreedWage && currentSlot === 'agreedWage') {
    const singleNum = normalized.match(/(?:rs\.?|inr|₹)?\s*([\d,]+(?:\.\d{1,2})?)/i);
    if (singleNum && singleNum[1]) {
      const val = parseIndianNumber(singleNum[1]);
      if (val !== null) {
        updatedWorkerInfo.agreedWage = val;
        extractedFieldNames.push('agreedWage');
      }
    }
  }

  // 6. Working days & non-working days
  const nonWorkingPatterns = [
    /(\d{1,3})\s*(?:days?|din)\s*(?:off|absent|leave|chutti|did not work|nahi gaya|nahi kiya|missed|band)/i,
    /(?:missed|absent|leave|chutti|did not work|nahi kiya)\s*(?:for)?\s*(\d{1,3})\s*(?:days?|din)/i,
  ];
  for (const pat of nonWorkingPatterns) {
    const m = normalized.match(pat);
    if (m && m[1]) {
      const nwd = Number(m[1]);
      if (Number.isFinite(nwd) && nwd >= 0 && nwd <= 365) {
        updatedWorkerInfo.nonWorkingDays = nwd;
        extractedFieldNames.push('nonWorkingDays');
        break;
      }
    }
  }

  const workingDaysPatterns = [
    /(?:worked|kaam kiya|total|attended|haziri|did)\s*(?:for)?\s*(\d{1,3})\s*(?:days?|din)/i,
    /(\d{1,3})\s*(?:days?|din)\s*(?:worked|kaam kiya|kaam|duty|haziri|working)/i,
  ];
  for (const pat of workingDaysPatterns) {
    const m = normalized.match(pat);
    if (m && m[1]) {
      const days = Number(m[1]);
      if (Number.isFinite(days) && days > 0 && days <= 3650) {
        updatedWorkerInfo.reportedWorkingDays = days;
        if (/\b(approx|maybe|around|lagbhag|shayad|not sure|yaad nahi|estimate)\b/i.test(lower)) {
          updatedWorkerInfo.hasUncertainAttendance = true;
          updatedWorkerInfo.confirmedWorkingDays = Math.max(0, days - 2);
        } else {
          updatedWorkerInfo.hasUncertainAttendance = false;
          updatedWorkerInfo.confirmedWorkingDays = days;
        }
        extractedFieldNames.push('reportedWorkingDays');
        break;
      }
    }
  }
  if (!updatedWorkerInfo.reportedWorkingDays && currentSlot === 'workingDays') {
    const m = normalized.match(/\b(\d{1,3})\b/);
    if (m && m[1]) {
      const days = Number(m[1]);
      if (days > 0 && days <= 3650) {
        updatedWorkerInfo.reportedWorkingDays = days;
        updatedWorkerInfo.confirmedWorkingDays = days;
        extractedFieldNames.push('reportedWorkingDays');
      }
    }
  }

  // 7. Payments received (handle zero payment, advance, partial, or total replacement on correction)
  const zeroPayment = /\b(nothing|zero|0\s*(?:rupees|rs|rupay)?|kuch nahi|ek rupaya bhi nahi|no payment|mila hi nahi|nahi mila)\b/i.test(
    lower
  );
  if (zeroPayment && (currentSlot === 'payments' || /\b(paid|received|mila|mile|payment)\b/i.test(lower))) {
    replacePaymentsTotal = 0;
    extractedFieldNames.push('payments');
  } else {
    const paymentPatterns = [
      /(?:received|paid|got|mila|mile|diya|diye|advance|part payment|only got|sirf)\s*(?:me|rs\.?|inr|₹)?\s*([\d,]+(?:\.\d{1,2})?)/gi,
      /(?:rs\.?|inr|₹)?\s*([\d,]+(?:\.\d{1,2})?)\s*(?:rupees?|rupay|rs\.?|inr|₹)?\s*(?:received|mila|mile|diye|paid|advance|only)/gi,
    ];
    const matchedAmounts: number[] = [];
    for (const pat of paymentPatterns) {
      let m: RegExpExecArray | null;
      while ((m = pat.exec(normalized)) !== null) {
        const val = parseIndianNumber(m[1]);
        if (val !== null && val !== updatedWorkerInfo.agreedWage && val !== existingWorkerInfo.agreedWage) {
          if (!matchedAmounts.includes(val)) {
            matchedAmounts.push(val);
          }
        }
      }
    }
    if (matchedAmounts.length === 0 && currentSlot === 'payments') {
      const m = normalized.match(/(?:rs\.?|inr|₹)?\s*([\d,]+(?:\.\d{1,2})?)/i);
      if (m && m[1]) {
        const val = parseIndianNumber(m[1]);
        if (val !== null) matchedAmounts.push(val);
      }
    }

    if (matchedAmounts.length > 0) {
      const isAdvance = /\badvance\b/i.test(lower);
      const method = /\b(upi|gpay|google pay|phonepe|paytm|online)\b/i.test(lower)
        ? 'upi'
        : /\b(bank|account|neft|imps|transfer)\b/i.test(lower)
          ? 'bank_transfer'
          : /\b(cash|nakad|haath)\b/i.test(lower)
            ? 'cash'
            : 'unknown';

      if (isCorrection && matchedAmounts.length === 1) {
        replacePaymentsTotal = matchedAmounts[0];
      }
      for (const amt of matchedAmounts) {
        newPayments.push({
          id: `pay_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          amount: amt,
          method,
          type: isAdvance ? 'advance' : matchedAmounts.length > 1 ? 'partial' : 'wage',
          note: `Extracted from worker statement: "${normalized.slice(0, 90)}"`,
          source: 'worker_reported',
          verifiedByWorker: true,
        });
      }
      extractedFieldNames.push('payments');
    }
  }

  // 8. Dates / Period extraction
  const dateMatches = normalized.match(/\b(\d{4}-\d{2}-\d{2}|\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4}|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+\d{1,2}(?:,?\s+\d{4})?|\d{1,2}\s+(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*(?:\s+\d{4})?)\b/gi);
  if (dateMatches && dateMatches.length >= 2) {
    updatedWorkerInfo.startDate = dateMatches[0];
    updatedWorkerInfo.endDate = dateMatches[1];
    updatedWorkerInfo.isOngoing = false;
    extractedFieldNames.push('startDate', 'endDate');
  } else if (dateMatches && dateMatches.length === 1) {
    if (/\b(last payment|last paid|aakhiri|final payment)\b/i.test(lower)) {
      updatedWorkerInfo.lastPaymentDate = dateMatches[0];
      extractedFieldNames.push('lastPaymentDate');
    } else if (currentSlot === 'period' || /\b(from|start|shuru|since)\b/i.test(lower)) {
      updatedWorkerInfo.startDate = dateMatches[0];
      extractedFieldNames.push('startDate');
    }
  }
  if (/\b(ongoing|still working|abhi bhi|chal raha|chalu hai|current)\b/i.test(lower)) {
    updatedWorkerInfo.isOngoing = true;
    extractedFieldNames.push('isOngoing');
  }
  if (currentSlot === 'period' && !updatedWorkerInfo.startDate && /\b(last month|pichle mahine|this month|is mahine|october|november|december|january|february|march|april|may|june|july|august|september)\b/i.test(lower)) {
    updatedWorkerInfo.startDate = cleanEntityText(normalized.slice(0, 60));
    extractedFieldNames.push('startDate');
  }

  // 9. Evidence availability flags
  if (/\b(receipt|parchi|slip|bill)\b/i.test(lower)) {
    const neg = /\b(no|not|nahi|nhi|didn'?t|never|koi nahi)\b/i.test(lower);
    updatedWorkerInfo.hasPaymentReceipt = !neg;
    extractedFieldNames.push('hasPaymentReceipt');
  }
  if (/\b(whatsapp|message|sms|screenshot|chat|photo|recording)\b/i.test(lower)) {
    const neg = /\b(no|not|nahi|nhi|don'?t have|koi nahi)\b/i.test(lower);
    updatedWorkerInfo.hasSupportingMessages = !neg;
    extractedFieldNames.push('hasSupportingMessages');
  }
  if (currentSlot === 'evidence' && !extractedFieldNames.includes('hasSupportingMessages')) {
    if (/\b(yes|haan|ha|hai|available|got it)\b/i.test(lower)) {
      updatedWorkerInfo.hasSupportingMessages = true;
      extractedFieldNames.push('hasSupportingMessages');
    } else if (/\b(no|nahi|nhi|none|nothing|kuch nahi)\b/i.test(lower)) {
      updatedWorkerInfo.hasPaymentReceipt = false;
      updatedWorkerInfo.hasSupportingMessages = false;
      extractedFieldNames.push('hasPaymentReceipt', 'hasSupportingMessages');
    }
  }

  return {
    updatedWorkerInfo,
    newPayments,
    replacePaymentsTotal,
    extractedFieldNames,
    isCorrection,
  };
}
