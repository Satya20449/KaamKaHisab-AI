export * from '../../shared/types.ts';

export type AppSection =
  | 'home'
  | 'assistant'
  | 'assessment'
  | 'evidence'
  | 'analysis'
  | 'complaint'
  | 'reports';

export interface SessionBundle {
  session: import('../../shared/types.ts').SessionState;
  calculation: import('../../shared/types.ts').WageCalculationResult;
  analysis: import('../../shared/types.ts').DisputeIntelligenceReport;
  complaint: import('../../shared/types.ts').ComplaintDraft;
  guidance: import('../../shared/types.ts').GovernmentGuidance;
  quickReplies: string[];
  uploadedItem?: import('../../shared/types.ts').EvidenceItem;
}
