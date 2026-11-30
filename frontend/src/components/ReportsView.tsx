import React from 'react';
import { ClipboardCheck, Download, ShieldCheck } from 'lucide-react';
import type { Language, SessionBundle } from '../types.ts';
import { apiClient } from '../api/client.ts';

interface ReportsViewProps {
  bundle: SessionBundle;
  language: Language;
}

export const ReportsView: React.FC<ReportsViewProps> = ({ bundle, language }) => {
  const { session, calculation, analysis } = bundle;
  const wi = session.workerInfo;

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-bold text-slate-900 text-lg flex items-center gap-2">
            <ClipboardCheck className="w-5 h-5 text-teal-600" />
            <span>
              {language === 'hinglish'
                ? 'Poora Wage Dispute Report (PDF Download)'
                : 'Complete Wage Dispute Report'}
            </span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Formatted for sharing with a labour officer, NGO worker support desk, or legal-aid advisor.
          </p>
        </div>

        <a
          href={apiClient.getReportPdfUrl(session.sessionId)}
          download
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold shadow-sm transition"
        >
          <Download className="w-4 h-4" />
          <span>Download Dispute Report PDF</span>
        </a>
      </div>

      {/* Printable Preview Card */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
        <div className="bg-[#0F294A] text-white p-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <ShieldCheck className="w-8 h-8 text-teal-300" />
            <div>
              <h3 className="font-bold text-lg">KaamKaHisab AI – Wage Dispute Report</h3>
              <p className="text-xs text-slate-300">
                Session: {session.sessionId} • Generated: {new Date().toISOString().slice(0, 10)}
              </p>
            </div>
          </div>
          {session.isDemoMode && (
            <span className="text-xs font-bold bg-amber-400 text-slate-950 px-3 py-1 rounded-full">
              SAMPLE / DEMO MODE
            </span>
          )}
        </div>

        <div className="p-6 space-y-6 text-sm">
          <div className="grid sm:grid-cols-2 gap-6">
            <div className="space-y-1.5">
              <h4 className="font-bold text-[#0F294A] border-b border-slate-200 pb-1">
                Worker &amp; Employment Information
              </h4>
              <p><span className="text-slate-500">Name:</span> {wi.name || 'Not provided'}</p>
              <p><span className="text-slate-500">Work Type:</span> {wi.workType || 'Not provided'}</p>
              <p><span className="text-slate-500">Work Location:</span> {wi.workLocation || 'Not provided'}</p>
              <p><span className="text-slate-500">Employer/Contractor:</span> {wi.employerName || 'Not provided'}</p>
              <p>
                <span className="text-slate-500">Period:</span> {wi.startDate || 'Not specified'} →{' '}
                {wi.isOngoing ? 'Ongoing' : wi.endDate || 'Not specified'}
              </p>
            </div>

            <div className="space-y-1.5">
              <h4 className="font-bold text-[#0F294A] border-b border-slate-200 pb-1">
                Wage Calculation Summary
              </h4>
              <p>
                <span className="text-slate-500">Agreed Wage:</span>{' '}
                {wi.agreedWage ? `₹${wi.agreedWage.toLocaleString('en-IN')} (${wi.wageFrequency || 'daily'})` : 'Not provided'}
              </p>
              <p>
                <span className="text-slate-500">Working Days:</span> {calculation.reportedWorkingDays} reported (
                {calculation.confirmedWorkingDays} confirmed, {calculation.estimatedOrUnverifiedDays} uncertain)
              </p>
              <p>
                <span className="text-slate-500">Expected Wages:</span>{' '}
                <strong>₹{calculation.expectedWages.toLocaleString('en-IN')}</strong>
              </p>
              <p>
                <span className="text-slate-500">Payments Received:</span>{' '}
                <strong className="text-emerald-700">₹{calculation.totalPaymentsReported.toLocaleString('en-IN')}</strong>
              </p>
              <p>
                <span className="text-slate-500">
                  {calculation.hasOverpaymentDiscrepancy ? 'Payment Surplus:' : 'Potential Unpaid Amount:'}
                </span>{' '}
                <strong className="text-amber-700">
                  ₹
                  {(calculation.hasOverpaymentDiscrepancy
                    ? calculation.overpaymentOrDiscrepancy
                    : calculation.potentialUnpaidWages
                  ).toLocaleString('en-IN')}
                </strong>
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <h4 className="font-bold text-[#0F294A] border-b border-slate-200 pb-1">
              Dispute Explanation
            </h4>
            <p className="text-slate-700">{analysis.situationSummary}</p>
          </div>

          <div className="grid sm:grid-cols-2 gap-6 text-xs">
            <div className="space-y-1.5">
              <h4 className="font-bold text-slate-900">Evidence Summary</h4>
              {analysis.availableEvidenceSummary.length === 0 ? (
                <p className="text-slate-500">No files uploaded yet.</p>
              ) : (
                <ul className="list-disc pl-4 space-y-1 text-slate-700">
                  {analysis.availableEvidenceSummary.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              )}
            </div>

            <div className="space-y-1.5">
              <h4 className="font-bold text-slate-900">Missing Evidence</h4>
              {analysis.missingEvidenceSummary.length === 0 ? (
                <p className="text-emerald-700 font-semibold">All checklist items marked available.</p>
              ) : (
                <ul className="list-disc pl-4 space-y-1 text-slate-700">
                  {analysis.missingEvidenceSummary.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          <div className="space-y-1.5 text-xs">
            <h4 className="font-bold text-slate-900">Suggested Next Steps</h4>
            <ol className="list-decimal pl-4 space-y-1 text-slate-700">
              {analysis.suggestedNextSteps.map((s, idx) => (
                <li key={idx}>{s}</li>
              ))}
            </ol>
          </div>

          <p className="text-[11px] text-slate-500 border-t border-slate-200 pt-3">
            {analysis.disclaimer}
          </p>
        </div>
      </div>
    </div>
  );
};
