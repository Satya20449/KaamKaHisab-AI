import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  FileImage,
  FileText,
  Save,
  ShieldAlert,
  Trash2,
  Upload,
} from 'lucide-react';
import type { EvidenceCategory, EvidenceItem, Language, SessionBundle } from '../types.ts';
import { apiClient } from '../api/client.ts';

interface EvidenceCentreViewProps {
  bundle: SessionBundle;
  onUpdateBundle: (b: SessionBundle) => void;
  language: Language;
}

const CATEGORIES: Array<{ value: EvidenceCategory; label: string }> = [
  { value: 'payment_screenshot', label: 'Payment Screenshot (UPI / Bank)' },
  { value: 'receipt', label: 'Payment Receipt / Voucher' },
  { value: 'attendance_record', label: 'Attendance Record / Diary' },
  { value: 'work_agreement', label: 'Work Agreement / Rate Note' },
  { value: 'whatsapp_chat', label: 'WhatsApp / SMS Screenshot' },
  { value: 'other', label: 'Other Supporting Document' },
];

const EvidenceCard: React.FC<{
  item: EvidenceItem;
  sessionId: string;
  onUpdateBundle: (b: SessionBundle) => void;
}> = ({ item, sessionId, onUpdateBundle }) => {
  const [amount, setAmount] = useState(
    item.extracted.amount !== undefined ? String(item.extracted.amount) : ''
  );
  const [date, setDate] = useState(item.extracted.date || '');
  const [referenceId, setReferenceId] = useState(item.extracted.referenceId || '');
  const [senderOrReceiver, setSenderOrReceiver] = useState(item.extracted.senderOrReceiver || '');
  const [category, setCategory] = useState<EvidenceCategory>(item.category);
  const [workerNotes, setWorkerNotes] = useState(item.workerNotes || '');
  const [includeInPayments, setIncludeInPayments] = useState(Boolean(item.includeInPayments));
  const [saving, setSaving] = useState(false);
  const [savedToast, setSavedToast] = useState(false);

  const handleSave = async (confirm = false) => {
    setSaving(true);
    setSavedToast(false);
    try {
      const parsedAmount = amount.trim() ? Number(amount) : undefined;
      const updated = await apiClient.updateEvidence(sessionId, item.id, {
        category,
        status: confirm ? 'user_confirmed' : item.status,
        workerNotes: workerNotes.trim() || undefined,
        includeInPayments,
        extracted: {
          amount: parsedAmount !== undefined && Number.isFinite(parsedAmount) ? parsedAmount : undefined,
          date: date.trim() || undefined,
          referenceId: referenceId.trim() || undefined,
          senderOrReceiver: senderOrReceiver.trim() || undefined,
        },
      });
      onUpdateBundle(updated);
      setSavedToast(true);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setSaving(true);
    try {
      const updated = await apiClient.deleteEvidence(sessionId, item.id);
      onUpdateBundle(updated);
    } finally {
      setSaving(false);
    }
  };

  const isConfirmed = item.status === 'user_confirmed';
  const isImage = item.mimeType.startsWith('image/');

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center shrink-0">
            {isImage ? (
              <FileImage className="w-5 h-5 text-[#0F294A]" />
            ) : (
              <FileText className="w-5 h-5 text-rose-600" />
            )}
          </div>
          <div>
            <h4 className="font-bold text-slate-900 text-sm break-all">{item.originalName}</h4>
            <p className="text-xs text-slate-500">
              {(item.sizeBytes / 1024).toFixed(1)} KB • Engine: {item.ocrEngine}
              {item.ocrConfidence !== undefined ? ` • OCR Confidence: ${item.ocrConfidence}%` : ''}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span
            className={`text-[11px] font-semibold px-2.5 py-1 rounded-full ${
              isConfirmed
                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                : item.status === 'ocr_failed'
                  ? 'bg-rose-50 text-rose-700 border border-rose-200'
                  : 'bg-amber-50 text-amber-800 border border-amber-200'
            }`}
          >
            {isConfirmed
              ? 'Worker-Confirmed Details (Not Independent Proof)'
              : item.status === 'ocr_failed'
                ? 'OCR Unavailable — Manual Entry'
                : 'Uploaded (Unverified OCR Extract)'}
          </span>
          <button
            type="button"
            onClick={() => void handleDelete()}
            disabled={saving}
            aria-label="Delete evidence"
            className="text-rose-600 hover:text-rose-800 p-1.5 rounded-lg hover:bg-rose-50 cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {item.ocrError && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-2.5 text-xs text-amber-900 flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
          <span>{item.ocrError}</span>
        </div>
      )}

      <div className="grid md:grid-cols-12 gap-4">
        {/* Preview Column */}
        <div className="md:col-span-4 space-y-2">
          {isImage && item.previewUrl ? (
            <img
              src={item.previewUrl}
              alt={item.originalName}
              className="w-full max-h-48 object-contain rounded-xl border border-slate-200 bg-slate-50"
            />
          ) : (
            <div className="h-36 rounded-xl border border-dashed border-slate-300 bg-slate-50 flex flex-col items-center justify-center text-xs text-slate-500 p-3 text-center">
              <FileText className="w-8 h-8 text-slate-400 mb-1" />
              <span>{item.mimeType === 'application/pdf' ? 'PDF Document Uploaded' : 'Sample / Document Preview'}</span>
              {item.previewUrl && (
                <a
                  href={item.previewUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-1 text-teal-700 underline font-medium"
                >
                  Open File
                </a>
              )}
            </div>
          )}
          {item.extracted.rawTextSnippet && (
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-2 text-[11px] text-slate-600 max-h-24 overflow-y-auto">
              <span className="font-semibold block text-slate-700 mb-0.5">OCR Text Snippet:</span>
              {item.extracted.rawTextSnippet}
            </div>
          )}
        </div>

        {/* Editable Extracted Details */}
        <div className="md:col-span-8 space-y-3">
          <div className="grid sm:grid-cols-2 gap-3 text-xs">
            <div>
              <label className="block font-medium text-slate-600 mb-1">Evidence Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as EvidenceCategory)}
                className="w-full rounded-lg border border-slate-300 px-2.5 py-2 bg-white"
              >
                {CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-medium text-slate-600 mb-1">Transaction Amount (₹)</label>
              <input
                type="number"
                min={0}
                step="any"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="Enter amount if shown"
                className="w-full rounded-lg border border-slate-300 px-2.5 py-2"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-600 mb-1">Transaction / Document Date</label>
              <input
                type="text"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                placeholder="e.g. 2026-10-20"
                className="w-full rounded-lg border border-slate-300 px-2.5 py-2"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-600 mb-1">UTR / Payment Reference ID</label>
              <input
                type="text"
                value={referenceId}
                onChange={(e) => setReferenceId(e.target.value)}
                placeholder="UPI / Receipt Ref No."
                className="w-full rounded-lg border border-slate-300 px-2.5 py-2"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block font-medium text-slate-600 mb-1">Sender / Receiver Details</label>
              <input
                type="text"
                value={senderOrReceiver}
                onChange={(e) => setSenderOrReceiver(e.target.value)}
                placeholder="e.g. Contractor Name -> Worker Name"
                className="w-full rounded-lg border border-slate-300 px-2.5 py-2"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block font-medium text-slate-600 mb-1">Worker Notes</label>
              <input
                type="text"
                value={workerNotes}
                onChange={(e) => setWorkerNotes(e.target.value)}
                placeholder="Describe what this file shows..."
                className="w-full rounded-lg border border-slate-300 px-2.5 py-2"
              />
            </div>
          </div>

          <label className="inline-flex items-center gap-2 text-xs text-slate-700 bg-slate-50 px-3 py-2 rounded-xl border border-slate-200 w-full">
            <input
              type="checkbox"
              checked={includeInPayments}
              onChange={(e) => setIncludeInPayments(e.target.checked)}
            />
            <span>
              Include this extracted amount in my <strong>Payments Received</strong> ledger (uncheck if already reported verbally to avoid double-counting)
            </span>
          </label>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleSave(false)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Save Edits</span>
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleSave(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold cursor-pointer"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Confirm Extracted Details</span>
            </button>
            {savedToast && (
              <span className="text-xs text-emerald-700 font-semibold">Saved!</span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export const EvidenceCentreView: React.FC<EvidenceCentreViewProps> = ({
  bundle,
  onUpdateBundle,
  language,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<EvidenceCategory>('payment_screenshot');
  const [workerNotes, setWorkerNotes] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setUploadError(null);
    try {
      const updated = await apiClient.uploadEvidence(
        bundle.session.sessionId,
        file,
        selectedCategory,
        workerNotes.trim() || undefined
      );
      onUpdateBundle(updated);
      setWorkerNotes('');
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-6">
      {/* Responsible Notice */}
      <div className="bg-blue-50 border border-blue-200 rounded-2xl p-4 flex items-start gap-3">
        <ShieldAlert className="w-5 h-5 text-[#0F294A] shrink-0 mt-0.5" />
        <div className="text-xs text-slate-700 space-y-1">
          <p className="font-bold text-[#0F294A]">
            {language === 'hinglish'
              ? 'Upload Kiya Hua Document ≠ Pakka Legal Proof'
              : 'Uploaded Document ≠ Automatically Verified Legal Proof'}
          </p>
          <p>
            KaamKaHisab AI uses local OCR (`tesseract.js`) and local PDF parsing (`pdf-parse`) to read amounts, dates, and reference numbers without sending your files to paid third-party AI APIs. Always inspect and manually correct extracted values.
          </p>
        </div>
      </div>

      {/* Upload Box */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
        <h2 className="font-bold text-slate-900 text-lg">
          {language === 'hinglish' ? 'Saboot Upload Karein (Evidence Centre)' : 'Upload Supporting Evidence'}
        </h2>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Document Category</label>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value as EvidenceCategory)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
            >
              {CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Optional Note</label>
            <input
              type="text"
              value={workerNotes}
              onChange={(e) => setWorkerNotes(e.target.value)}
              placeholder="e.g. Oct 20 UPI screenshot from contractor"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </div>

        <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 hover:border-teal-500 rounded-2xl p-6 bg-slate-50/70 cursor-pointer transition">
          <Upload className="w-8 h-8 text-teal-600 mb-2" />
          <span className="text-sm font-semibold text-slate-800">
            {uploading
              ? 'Uploading & running local OCR...'
              : 'Click to upload JPG, JPEG, PNG, or PDF (Max 10 MB)'}
          </span>
          <span className="text-xs text-slate-500 mt-1">
            Payment screenshots, receipts, attendance notes, WhatsApp chats
          </span>
          <input
            type="file"
            accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf"
            onChange={(e) => void handleFileChange(e)}
            disabled={uploading}
            className="hidden"
          />
        </label>

        {uploadError && (
          <div className="bg-rose-50 border border-rose-200 text-rose-700 rounded-xl p-3 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{uploadError}</span>
          </div>
        )}
      </div>

      {/* Uploaded Items List */}
      <div className="space-y-4">
        <h3 className="font-bold text-slate-900">
          Uploaded Files ({bundle.session.evidence.length})
        </h3>
        {bundle.session.evidence.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
            No files uploaded yet. Upload a payment screenshot, receipt, or PDF above to run local OCR extraction.
          </div>
        ) : (
          bundle.session.evidence.map((ev) => (
            <EvidenceCard
              key={ev.id}
              item={ev}
              sessionId={bundle.session.sessionId}
              onUpdateBundle={onUpdateBundle}
            />
          ))
        )}
      </div>
    </div>
  );
};
