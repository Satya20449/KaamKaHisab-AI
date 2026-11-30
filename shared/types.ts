export type Language =
  | 'hinglish'
  | 'en'
  | 'hi'
  | 'te'
  | 'or'
  | 'bn'
  | 'ta'
  | 'kn'
  | 'ml'
  | 'mr'
  | 'gu'
  | 'pa'
  | 'ur'
  | 'as'
  | 'sa';

export interface LanguageMeta {
  code: Language;
  name: string;
  nativeName: string;
  locale: string;
  dir: 'ltr' | 'rtl';
  sttBrowserSupport: 'supported' | 'limited';
}

export type WageFrequency = 'daily' | 'weekly' | 'monthly';

export type PaymentType = 'wage' | 'advance' | 'partial' | 'bonus_or_other';

export interface PaymentRecord {
  id: string;
  amount: number;
  date?: string;
  method?: 'cash' | 'upi' | 'bank_transfer' | 'cheque' | 'unknown';
  type: PaymentType;
  note?: string;
  source: 'worker_reported' | 'evidence_extracted' | 'demo';
  verifiedByWorker: boolean;
}

export interface WageRateSegment {
  id: string;
  label: string;
  days: number;
  rate: number;
  frequency: WageFrequency;
  verified: boolean;
}

export interface WorkerInfo {
  name?: string;
  workType?: string;
  employerName?: string;
  workLocation?: string;
  startDate?: string;
  endDate?: string;
  isOngoing?: boolean;
  agreedWage?: number;
  wageFrequency?: WageFrequency;
  standardDaysPerMonth?: number; // Default 26 or 30, explicitly disclosed
  reportedWorkingDays?: number;
  confirmedWorkingDays?: number;
  nonWorkingDays?: number;
  hasUncertainAttendance?: boolean;
  hasPaymentReceipt?: boolean | 'unknown';
  hasSupportingMessages?: boolean | 'unknown';
  lastPaymentDate?: string;
  disputeNotes?: string;
}

export interface ConversationMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  text: string;
  language: Language;
  timestamp: string;
  extractedFields?: string[];
  editedFromOriginal?: string;
}

export type EvidenceCategory =
  | 'payment_screenshot'
  | 'receipt'
  | 'attendance_record'
  | 'work_agreement'
  | 'whatsapp_chat'
  | 'other';

export type EvidenceStatus =
  | 'extracted_unverified'
  | 'needs_review'
  | 'user_confirmed'
  | 'ocr_failed';

export interface ExtractedTransactionDetails {
  amount?: number;
  date?: string;
  referenceId?: string;
  senderOrReceiver?: string;
  paymentAppOrBank?: string;
  rawTextSnippet?: string;
}

export interface EvidenceItem {
  id: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  uploadedAt: string;
  category: EvidenceCategory;
  status: EvidenceStatus;
  ocrEngine: 'tesseract-local' | 'pdf-parse-local' | 'none';
  ocrConfidence?: number; // 0-100
  ocrError?: string;
  extracted: ExtractedTransactionDetails;
  workerNotes?: string;
  includeInPayments?: boolean;
  linkedPaymentId?: string;
  previewUrl?: string;
}

export interface CalculationStep {
  label: string;
  formula: string;
  amount: number;
  note?: string;
}

export interface WageCalculationResult {
  wageFrequency: WageFrequency;
  agreedWage: number;
  effectiveDailyRate: number;
  reportedWorkingDays: number;
  confirmedWorkingDays: number;
  estimatedOrUnverifiedDays: number;
  nonWorkingDays: number;
  standardDaysPerMonth: number;
  expectedWages: number;
  confirmedExpectedWages: number;
  totalPaymentsReported: number;
  totalAdvancePayments: number;
  potentialUnpaidWages: number;
  overpaymentOrDiscrepancy: number;
  hasOverpaymentDiscrepancy: boolean;
  discrepancyExplanation?: string;
  steps: CalculationStep[];
  warnings: string[];
  isCompleteForCalculation: boolean;
}

export type ChecklistStatus = 'available' | 'missing' | 'needs_verification';

export interface ChecklistItem {
  id: string;
  title: string;
  titleHinglish?: string;
  description: string;
  descriptionHinglish?: string;
  status: ChecklistStatus;
  priority: 'high' | 'medium' | 'low';
  relatedEvidenceCategories: EvidenceCategory[];
  workerNote?: string;
}

export interface CategorizedPoint {
  category:
    | 'worker_provided'
    | 'document_extracted'
    | 'calculated'
    | 'unverified'
    | 'missing';
  label: string;
  detail: string;
}

export interface DisputeIntelligenceReport {
  generatedAt: string;
  situationSummary: string;
  agreedWageSummary: string;
  workingPeriodSummary: string;
  workingDaysSummary: string;
  paymentsReceivedSummary: string;
  wageDiscrepancySummary: string;
  availableEvidenceSummary: string[];
  missingEvidenceSummary: string[];
  inconsistencies: string[];
  suggestedNextSteps: string[];
  categorizedFacts: CategorizedPoint[];
  disclaimer: string;
}

export interface ComplaintDraft {
  isDraft: true;
  requiresWorkerReview: true;
  generatedAt: string;
  language: Language;
  subject: string;
  englishDraft: string;
  localizedDraft: string;
  hinglishExplanation: string;
  potentialOutstandingAmount: number;
  evidenceList: string[];
  disclaimer: string;
}

export interface GrievanceChannel {
  id: string;
  name: string;
  authority: string;
  url?: string;
  description: string;
  descriptionHinglish?: string;
  whenApplicable: string;
}

export interface GovernmentGuidance {
  disclaimer: string;
  disclaimerHinglish?: string;
  channels: GrievanceChannel[];
  preparationReminders: string[];
}

export type InterviewSlot =
  | 'name'
  | 'workType'
  | 'workLocation'
  | 'employerName'
  | 'period'
  | 'agreedWage'
  | 'workingDays'
  | 'payments'
  | 'evidence'
  | 'completed';

export interface SessionState {
  sessionId: string;
  createdAt: string;
  updatedAt: string;
  language: Language;
  isDemoMode: boolean;
  demoBannerText?: string;
  workerInfo: WorkerInfo;
  payments: PaymentRecord[];
  rateSegments: WageRateSegment[];
  evidence: EvidenceItem[];
  checklist: ChecklistItem[];
  messages: ConversationMessage[];
  currentSlot: InterviewSlot;
  aiStatus: {
    providerConfigured: boolean;
    providerName: string;
    mode: 'local-deterministic' | 'ai-assisted-with-deterministic-math';
    notice: string;
  };
}
