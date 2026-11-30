import React, { useState } from 'react';
import { Check, Copy, Download, FileText, ShieldAlert } from 'lucide-react';
import type { Language, SessionBundle } from '../types.ts';
import { apiClient } from '../api/client.ts';

interface ComplaintGeneratorViewProps {
  bundle: SessionBundle;
  language: Language;
}

export const ComplaintGeneratorView: React.FC<ComplaintGeneratorViewProps> = ({
  bundle,
  language,
}) => {
  const { complaint } = bundle;
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(complaint.englishDraft);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Fallback copy if clipboard API is restricted
      const ta = document.createElement('textarea');
      ta.value = complaint.englishDraft;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  return (
    <div className="space-y-6">
      {/* Draft Warning Banner */}
      <div className="bg-amber-50 border border-amber-300 rounded-2xl p-4 flex items-start gap-3">
        <ShieldAlert className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
        <div className="text-xs text-amber-950 space-y-1">
          <p className="font-bold uppercase tracking-wide">
            Draft Only — Worker Review Required Before Submission
          </p>
          <p>{complaint.disclaimer}</p>
        </div>
      </div>

      {/* Action Header */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-bold text-slate-900 text-lg flex items-center gap-2">
            <FileText className="w-5 h-5 text-[#0F294A]" />
            <span>
              {language === 'hinglish'
                ? 'Shikayat Draft (English Draft + Hinglish Samajh)'
                : 'Structured Wage Complaint Draft'}
            </span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">Subject: {complaint.subject}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => void handleCopy()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-900 text-xs font-semibold transition cursor-pointer"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
            <span>{copied ? 'Copied!' : 'Copy Complaint'}</span>
          </button>

          <a
            href={apiClient.getComplaintPdfUrl(bundle.session.sessionId)}
            download
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0F294A] hover:bg-[#173c6c] text-white text-xs font-semibold transition"
          >
            <Download className="w-4 h-4" />
            <span>Download PDF</span>
          </a>
        </div>
      </div>

      {/* Side-by-side English Draft & Hinglish Explanation */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <h3 className="font-bold text-sm text-[#0F294A]">Formal English Complaint Draft</h3>
            <span className="text-[11px] font-semibold bg-amber-100 text-amber-900 px-2 py-0.5 rounded-full">
              DRAFT
            </span>
          </div>
          <pre className="whitespace-pre-wrap font-sans text-xs sm:text-sm text-slate-800 leading-relaxed bg-slate-50 p-4 rounded-xl border border-slate-200 overflow-x-auto">
            {complaint.englishDraft}
          </pre>
        </div>

        <div className="lg:col-span-5 bg-teal-50/60 rounded-2xl border border-teal-200 p-5 shadow-sm space-y-3">
          <h3 className="font-bold text-sm text-teal-900">
            Hinglish Explanation (Worker ke Samajhne ke Liye)
          </h3>
          <pre className="whitespace-pre-wrap font-sans text-xs sm:text-sm text-slate-800 leading-relaxed bg-white p-4 rounded-xl border border-teal-100">
            {complaint.hinglishExplanation}
          </pre>
        </div>
      </div>
    </div>
  );
};
