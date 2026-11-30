import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  HelpCircle,
  Landmark,
  ListChecks,
  Scale,
  XCircle,
} from 'lucide-react';
import type { ChecklistStatus, Language, SessionBundle } from '../types.ts';
import { apiClient } from '../api/client.ts';

interface DisputeAnalysisViewProps {
  bundle: SessionBundle;
  onUpdateBundle: (b: SessionBundle) => void;
  language: Language;
}

const CATEGORY_BADGES: Record<string, { label: string; cls: string }> = {
  worker_provided: {
    label: 'Worker-Provided',
    cls: 'bg-blue-50 text-blue-800 border-blue-200',
  },
  document_extracted: {
    label: 'Document-Extracted (Confirmed)',
    cls: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  },
  calculated: {
    label: 'Calculated Value',
    cls: 'bg-teal-50 text-teal-800 border-teal-200',
  },
  unverified: {
    label: 'Unverified / Pending Proof',
    cls: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  missing: {
    label: 'Missing Information',
    cls: 'bg-rose-50 text-rose-800 border-rose-200',
  },
};

export const DisputeAnalysisView: React.FC<DisputeAnalysisViewProps> = ({
  bundle,
  onUpdateBundle,
  language,
}) => {
  const { analysis, guidance } = bundle;
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const handleStatusChange = async (itemId: string, status: ChecklistStatus) => {
    setUpdatingId(itemId);
    try {
      const updated = await apiClient.updateChecklist(bundle.session.sessionId, itemId, status);
      onUpdateBundle(updated);
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Disclaimer */}
      <div className="bg-slate-900 text-slate-100 rounded-2xl p-4 text-xs flex items-start gap-3">
        <Scale className="w-5 h-5 text-teal-300 shrink-0 mt-0.5" />
        <p className="leading-relaxed">{analysis.disclaimer}</p>
      </div>

      {/* 10-Point Dispute Intelligence Summary */}
      <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5">
        <h2 className="font-bold text-slate-900 text-lg">
          {language === 'hinglish' ? 'AI Dispute Intelligence Vishleshan' : 'Dispute Intelligence Summary'}
        </h2>

        <div className="grid md:grid-cols-2 gap-4 text-sm">
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
              1. Situation Summary
            </h3>
            <p className="text-slate-800">{analysis.situationSummary}</p>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
              2. Agreed Wage Information
            </h3>
            <p className="text-slate-800">{analysis.agreedWageSummary}</p>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
              3. Reported Working Period
            </h3>
            <p className="text-slate-800">{analysis.workingPeriodSummary}</p>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
              4. Working-Day Information
            </h3>
            <p className="text-slate-800">{analysis.workingDaysSummary}</p>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
              5. Payments Received
            </h3>
            <p className="text-slate-800">{analysis.paymentsReceivedSummary}</p>
          </div>

          <div className="p-4 rounded-xl bg-teal-50 border border-teal-200">
            <h3 className="text-xs font-bold uppercase tracking-wider text-teal-800 mb-1">
              6. Potential Wage Discrepancy
            </h3>
            <p className="text-slate-900 font-semibold">{analysis.wageDiscrepancySummary}</p>
          </div>
        </div>

        {/* Evidence + Missing + Inconsistencies + Next Steps */}
        <div className="grid md:grid-cols-2 gap-4 text-xs">
          <div className="p-4 rounded-xl border border-slate-200 space-y-2">
            <h3 className="font-bold text-slate-800">7. Available Evidence</h3>
            {analysis.availableEvidenceSummary.length === 0 ? (
              <p className="text-slate-500">No files uploaded yet.</p>
            ) : (
              <ul className="list-disc pl-4 space-y-1 text-slate-700">
                {analysis.availableEvidenceSummary.map((line, i) => (
                  <li key={i}>{line}</li>
                ))}
              </ul>
            )}
          </div>

          <div className="p-4 rounded-xl border border-slate-200 space-y-2">
            <h3 className="font-bold text-slate-800">8. Missing / Unverified Evidence</h3>
            {analysis.missingEvidenceSummary.length === 0 ? (
              <p className="text-emerald-700 font-semibold">All checklist items marked available.</p>
            ) : (
              <ul className="list-disc pl-4 space-y-1 text-slate-700">
                {analysis.missingEvidenceSummary.map((line, i) => (
                  <li key={i}>{line}</li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {analysis.inconsistencies.length > 0 && (
          <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 space-y-1.5 text-xs">
            <h3 className="font-bold text-amber-900 flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 text-amber-700" />
              <span>9. Inconsistencies Requiring Clarification</span>
            </h3>
            <ul className="list-disc pl-5 space-y-1 text-amber-950">
              {analysis.inconsistencies.map((inc, i) => (
                <li key={i}>{inc}</li>
              ))}
            </ul>
          </div>
        )}

        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1.5">
          <h3 className="font-bold text-slate-800">10. Suggested Next Steps</h3>
          <ol className="list-decimal pl-5 space-y-1 text-slate-700">
            {analysis.suggestedNextSteps.map((step, i) => (
              <li key={i}>{step}</li>
            ))}
          </ol>
        </div>

        {/* Categorized Facts Matrix */}
        <div className="space-y-2">
          <h3 className="font-bold text-slate-900 text-sm">
            Fact vs. Calculation vs. Unverified Breakdown
          </h3>
          <div className="grid sm:grid-cols-2 gap-2.5">
            {analysis.categorizedFacts.map((pt, idx) => {
              const badge = CATEGORY_BADGES[pt.category] || CATEGORY_BADGES.unverified;
              return (
                <div key={idx} className="p-3 rounded-xl border border-slate-200 bg-white space-y-1">
                  <span className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-full border ${badge.cls}`}>
                    {badge.label}
                  </span>
                  <p className="text-xs font-bold text-slate-800">{pt.label}</p>
                  <p className="text-xs text-slate-600">{pt.detail}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Step 7: Personalised Missing Evidence Checklist */}
      <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
        <div className="flex items-center gap-2">
          <ListChecks className="w-5 h-5 text-teal-600" />
          <h2 className="font-bold text-slate-900 text-lg">
            {language === 'hinglish' ? 'Saboot ki Checklist (Update Karein)' : 'Personalised Missing Evidence Checklist'}
          </h2>
        </div>

        <div className="space-y-3">
          {bundle.session.checklist.map((item) => (
            <div
              key={item.id}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl border border-slate-200 bg-slate-50/70"
            >
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-sm text-slate-900">
                    {language === 'hinglish' ? item.titleHinglish : item.title}
                  </span>
                  <span className="text-[10px] uppercase font-semibold px-2 py-0.5 rounded bg-slate-200 text-slate-700">
                    {item.priority}
                  </span>
                </div>
                <p className="text-xs text-slate-600">
                  {language === 'hinglish' ? item.descriptionHinglish : item.description}
                </p>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {(
                  [
                    { st: 'available', label: 'Available', icon: <CheckCircle2 className="w-3.5 h-3.5" />, activeCls: 'bg-emerald-600 text-white' },
                    { st: 'needs_verification', label: 'Needs Verification', icon: <HelpCircle className="w-3.5 h-3.5" />, activeCls: 'bg-amber-500 text-slate-950' },
                    { st: 'missing', label: 'Missing', icon: <XCircle className="w-3.5 h-3.5" />, activeCls: 'bg-rose-600 text-white' },
                  ] as const
                ).map((btn) => (
                  <button
                    key={btn.st}
                    type="button"
                    disabled={updatingId === item.id}
                    onClick={() => void handleStatusChange(item.id, btn.st)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition cursor-pointer ${
                      item.status === btn.st
                        ? btn.activeCls
                        : 'bg-white border border-slate-300 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {btn.icon}
                    <span>{btn.label}</span>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Step 10: Government Grievance Guidance */}
      <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
        <div className="flex items-center gap-2">
          <Landmark className="w-5 h-5 text-[#0F294A]" />
          <h2 className="font-bold text-slate-900 text-lg">
            {language === 'hinglish'
              ? 'Sarkari Shikayat Madhyam (Government Grievance Guidance)'
              : 'Official Labour Grievance Channels & Guidance'}
          </h2>
        </div>

        <div className="bg-amber-50 border border-amber-200 rounded-xl p-3.5 text-xs text-amber-950">
          {language === 'hinglish' ? guidance.disclaimerHinglish : guidance.disclaimer}
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          {guidance.channels.map((ch) => (
            <div key={ch.id} className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-bold text-sm text-[#0F294A]">{ch.name}</h3>
                  <p className="text-[11px] text-slate-500">{ch.authority}</p>
                </div>
                {ch.url && (
                  <a
                    href={ch.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:underline shrink-0"
                  >
                    <span>Official Site</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
              <p className="text-xs text-slate-700">
                {language === 'hinglish' ? ch.descriptionHinglish : ch.description}
              </p>
              <p className="text-[11px] text-slate-500 italic">{ch.whenApplicable}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
