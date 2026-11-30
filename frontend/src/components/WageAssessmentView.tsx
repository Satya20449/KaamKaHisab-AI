import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Calculator,
  Plus,
  Save,
  Trash2,
  CheckCircle2,
} from 'lucide-react';
import type { Language, PaymentType, SessionBundle, WageFrequency } from '../types.ts';
import { apiClient } from '../api/client.ts';

interface WageAssessmentViewProps {
  bundle: SessionBundle;
  onUpdateBundle: (b: SessionBundle) => void;
  language: Language;
}

export const WageAssessmentView: React.FC<WageAssessmentViewProps> = ({
  bundle,
  onUpdateBundle,
  language,
}) => {
  const wi = bundle.session.workerInfo;
  const calc = bundle.calculation;

  const [form, setForm] = useState({
    name: wi.name || '',
    workType: wi.workType || '',
    employerName: wi.employerName || '',
    workLocation: wi.workLocation || '',
    startDate: wi.startDate || '',
    endDate: wi.endDate || '',
    isOngoing: Boolean(wi.isOngoing),
    agreedWage: wi.agreedWage !== undefined ? String(wi.agreedWage) : '',
    wageFrequency: (wi.wageFrequency || 'daily') as WageFrequency,
    standardDaysPerMonth: String(wi.standardDaysPerMonth || 26),
    reportedWorkingDays: wi.reportedWorkingDays !== undefined ? String(wi.reportedWorkingDays) : '',
    confirmedWorkingDays: wi.confirmedWorkingDays !== undefined ? String(wi.confirmedWorkingDays) : '',
    nonWorkingDays: wi.nonWorkingDays !== undefined ? String(wi.nonWorkingDays) : '0',
    hasUncertainAttendance: Boolean(wi.hasUncertainAttendance),
    lastPaymentDate: wi.lastPaymentDate || '',
    disputeNotes: wi.disputeNotes || '',
  });

  const [newPayment, setNewPayment] = useState({
    amount: '',
    date: '',
    method: 'upi' as 'cash' | 'upi' | 'bank_transfer' | 'cheque' | 'unknown',
    type: 'partial' as PaymentType,
    note: '',
  });

  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const info = bundle.session.workerInfo;
    setForm({
      name: info.name || '',
      workType: info.workType || '',
      employerName: info.employerName || '',
      workLocation: info.workLocation || '',
      startDate: info.startDate || '',
      endDate: info.endDate || '',
      isOngoing: Boolean(info.isOngoing),
      agreedWage: info.agreedWage !== undefined ? String(info.agreedWage) : '',
      wageFrequency: (info.wageFrequency || 'daily') as WageFrequency,
      standardDaysPerMonth: String(info.standardDaysPerMonth || 26),
      reportedWorkingDays: info.reportedWorkingDays !== undefined ? String(info.reportedWorkingDays) : '',
      confirmedWorkingDays: info.confirmedWorkingDays !== undefined ? String(info.confirmedWorkingDays) : '',
      nonWorkingDays: info.nonWorkingDays !== undefined ? String(info.nonWorkingDays) : '0',
      hasUncertainAttendance: Boolean(info.hasUncertainAttendance),
      lastPaymentDate: info.lastPaymentDate || '',
      disputeNotes: info.disputeNotes || '',
    });
  }, [bundle.session.workerInfo]);

  const handleSaveWorkerInfo = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const agreed = form.agreedWage ? Number(form.agreedWage) : undefined;
      const reportedDays = form.reportedWorkingDays ? Number(form.reportedWorkingDays) : undefined;
      const confirmedDays = form.confirmedWorkingDays
        ? Number(form.confirmedWorkingDays)
        : form.hasUncertainAttendance
          ? 0
          : reportedDays;

      const updated = await apiClient.updateWorkerInfo(bundle.session.sessionId, {
        name: form.name.trim() || undefined,
        workType: form.workType.trim() || undefined,
        employerName: form.employerName.trim() || undefined,
        workLocation: form.workLocation.trim() || undefined,
        startDate: form.startDate.trim() || undefined,
        endDate: form.isOngoing ? undefined : form.endDate.trim() || undefined,
        isOngoing: form.isOngoing,
        agreedWage: agreed !== undefined && Number.isFinite(agreed) ? agreed : undefined,
        wageFrequency: form.wageFrequency,
        standardDaysPerMonth: Number(form.standardDaysPerMonth) || 26,
        reportedWorkingDays: reportedDays !== undefined && Number.isFinite(reportedDays) ? reportedDays : undefined,
        confirmedWorkingDays: confirmedDays !== undefined && Number.isFinite(confirmedDays) ? confirmedDays : undefined,
        nonWorkingDays: Number(form.nonWorkingDays) || 0,
        hasUncertainAttendance: form.hasUncertainAttendance,
        lastPaymentDate: form.lastPaymentDate.trim() || undefined,
        disputeNotes: form.disputeNotes.trim() || undefined,
      });
      onUpdateBundle(updated);
      setStatusMsg(
        language === 'hinglish'
          ? 'Hisab aur jankari update ho gayi!'
          : 'Details saved and wage calculation updated.'
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save changes.');
    } finally {
      setSaving(false);
    }
  };

  const handleAddPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(newPayment.amount);
    if (!Number.isFinite(amt) || amt <= 0) {
      setErrorMsg('Enter a valid positive payment amount.');
      return;
    }
    setSaving(true);
    setErrorMsg(null);
    try {
      const updated = await apiClient.addPayment(bundle.session.sessionId, {
        amount: amt,
        date: newPayment.date || undefined,
        method: newPayment.method,
        type: newPayment.type,
        note: newPayment.note || undefined,
      });
      onUpdateBundle(updated);
      setNewPayment({ amount: '', date: '', method: 'upi', type: 'partial', note: '' });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to add payment.');
    } finally {
      setSaving(false);
    }
  };

  const handleRemovePayment = async (paymentId: string) => {
    setSaving(true);
    try {
      const updated = await apiClient.deletePayment(bundle.session.sessionId, paymentId);
      onUpdateBundle(updated);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to delete payment.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top KPI Summary */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
          <p className="text-xs text-slate-500 font-medium">Reported Working Days</p>
          <p className="text-2xl font-extrabold text-slate-900 mt-1">{calc.reportedWorkingDays}</p>
          <p className="text-[11px] text-slate-500 mt-1">
            {calc.confirmedWorkingDays} confirmed • {calc.estimatedOrUnverifiedDays} uncertain
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
          <p className="text-xs text-slate-500 font-medium">Expected Wages</p>
          <p className="text-2xl font-extrabold text-[#0F294A] mt-1">
            ₹{calc.expectedWages.toLocaleString('en-IN')}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">
            Effective ₹{calc.effectiveDailyRate.toLocaleString('en-IN')}/day ({calc.wageFrequency})
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
          <p className="text-xs text-slate-500 font-medium">Payments Received</p>
          <p className="text-2xl font-extrabold text-emerald-700 mt-1">
            ₹{calc.totalPaymentsReported.toLocaleString('en-IN')}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">
            Across {bundle.session.payments.length} entry(s)
          </p>
        </div>

        <div
          className={`rounded-2xl border p-4 shadow-xs ${
            calc.hasOverpaymentDiscrepancy
              ? 'bg-amber-50 border-amber-300'
              : 'bg-teal-50 border-teal-200'
          }`}
        >
          <p className="text-xs text-slate-700 font-medium">
            {calc.hasOverpaymentDiscrepancy ? 'Payment Surplus Discrepancy' : 'Potential Unpaid Wages'}
          </p>
          <p
            className={`text-2xl font-extrabold mt-1 ${
              calc.hasOverpaymentDiscrepancy ? 'text-amber-800' : 'text-teal-800'
            }`}
          >
            ₹
            {(calc.hasOverpaymentDiscrepancy
              ? calc.overpaymentOrDiscrepancy
              : calc.potentialUnpaidWages
            ).toLocaleString('en-IN')}
          </p>
          <p className="text-[11px] text-slate-600 mt-1">
            {calc.hasOverpaymentDiscrepancy
              ? 'Never shown as negative claim — clarify below'
              : 'Subject to attendance & receipt verification'}
          </p>
        </div>
      </div>

      {/* Warnings / Discrepancies */}
      {calc.warnings.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 space-y-1.5">
          <div className="flex items-center gap-2 font-bold text-amber-900 text-sm">
            <AlertTriangle className="w-4 h-4 text-amber-700" />
            <span>Calculation Notes &amp; Discrepancies</span>
          </div>
          <ul className="text-xs text-amber-900 list-disc pl-5 space-y-1">
            {calc.warnings.map((w, idx) => (
              <li key={idx}>{w}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="grid lg:grid-cols-12 gap-6">
        {/* Editable Worker & Wage Form */}
        <form
          onSubmit={handleSaveWorkerInfo}
          className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="font-bold text-slate-900 flex items-center gap-2">
              <Calculator className="w-5 h-5 text-teal-600" />
              <span>
                {language === 'hinglish'
                  ? 'Kaam aur Mazdoori ki Jankari (Edit Karein)'
                  : 'Worker, Employment & Wage Details'}
              </span>
            </h2>
          </div>

          <div className="grid sm:grid-cols-2 gap-3.5 text-sm">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Worker Name / Identifier</label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Ramesh"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Type of Work</label>
              <input
                type="text"
                value={form.workType}
                onChange={(e) => setForm({ ...form, workType: e.target.value })}
                placeholder="e.g. Construction work"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Employer / Contractor (Optional)</label>
              <input
                type="text"
                value={form.employerName}
                onChange={(e) => setForm({ ...form, employerName: e.target.value })}
                placeholder="Optional"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Work Location</label>
              <input
                type="text"
                value={form.workLocation}
                onChange={(e) => setForm({ ...form, workLocation: e.target.value })}
                placeholder="City / Site"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Start Date</label>
              <input
                type="text"
                value={form.startDate}
                onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                placeholder="YYYY-MM-DD or month"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">End Date</label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  disabled={form.isOngoing}
                  value={form.isOngoing ? 'Ongoing' : form.endDate}
                  onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                  placeholder="YYYY-MM-DD"
                  className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-100"
                />
                <label className="inline-flex items-center gap-1 text-xs text-slate-700 whitespace-nowrap">
                  <input
                    type="checkbox"
                    checked={form.isOngoing}
                    onChange={(e) => setForm({ ...form, isOngoing: e.target.checked })}
                  />
                  Ongoing
                </label>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Agreed Wage (₹)</label>
              <input
                type="number"
                min={0}
                step="any"
                value={form.agreedWage}
                onChange={(e) => setForm({ ...form, agreedWage: e.target.value })}
                placeholder="e.g. 600"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Wage Frequency</label>
              <select
                value={form.wageFrequency}
                onChange={(e) => setForm({ ...form, wageFrequency: e.target.value as WageFrequency })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
              </select>
            </div>

            {form.wageFrequency === 'monthly' && (
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Standard Days per Month (for pro-rata)
                </label>
                <input
                  type="number"
                  min={1}
                  max={31}
                  value={form.standardDaysPerMonth}
                  onChange={(e) => setForm({ ...form, standardDaysPerMonth: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Reported Working Days</label>
              <input
                type="number"
                min={0}
                value={form.reportedWorkingDays}
                onChange={(e) => setForm({ ...form, reportedWorkingDays: e.target.value })}
                placeholder="e.g. 26"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Confirmed Working Days</label>
              <input
                type="number"
                min={0}
                value={form.confirmedWorkingDays}
                onChange={(e) => setForm({ ...form, confirmedWorkingDays: e.target.value })}
                placeholder="Days you are 100% sure of"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Non-Working / Absent Days</label>
              <input
                type="number"
                min={0}
                value={form.nonWorkingDays}
                onChange={(e) => setForm({ ...form, nonWorkingDays: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div className="flex items-center pt-5">
              <label className="inline-flex items-center gap-2 text-xs text-slate-700">
                <input
                  type="checkbox"
                  checked={form.hasUncertainAttendance}
                  onChange={(e) => setForm({ ...form, hasUncertainAttendance: e.target.checked })}
                />
                <span>Attendance has uncertain / estimated days</span>
              </label>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Additional Dispute Context</label>
            <textarea
              rows={2}
              value={form.disputeNotes}
              onChange={(e) => setForm({ ...form, disputeNotes: e.target.value })}
              placeholder="Optional notes about payment promises, deductions, or verbal agreements..."
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 bg-[#0F294A] hover:bg-[#173c6c] text-white font-semibold px-5 py-2.5 rounded-xl text-sm transition cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>{language === 'hinglish' ? 'Save & Recalculate Karein' : 'Save & Recalculate'}</span>
            </button>

            {statusMsg && (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                <CheckCircle2 className="w-4 h-4" />
                {statusMsg}
              </span>
            )}
            {errorMsg && <span className="text-xs text-rose-600">{errorMsg}</span>}
          </div>
        </form>

        {/* Right Column: Step-by-Step Breakdown + Payment Ledger */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
            <h3 className="font-bold text-slate-900 text-sm">Step-by-Step Wage Breakdown</h3>
            <div className="space-y-2.5">
              {calc.steps.map((step, i) => (
                <div key={i} className="rounded-xl bg-slate-50 border border-slate-200/80 p-3">
                  <div className="flex justify-between items-start gap-2">
                    <span className="text-xs font-bold text-slate-800">{step.label}</span>
                    <span
                      className={`text-xs font-extrabold whitespace-nowrap ${
                        step.amount < 0 ? 'text-emerald-700' : 'text-[#0F294A]'
                      }`}
                    >
                      {step.amount < 0 ? '− ' : ''}₹{Math.abs(step.amount).toLocaleString('en-IN')}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 mt-1">{step.formula}</p>
                  {step.note && <p className="text-[11px] text-slate-500 mt-1 italic">{step.note}</p>}
                </div>
              ))}
            </div>
          </div>

          {/* Payment Ledger */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
            <h3 className="font-bold text-slate-900 text-sm">Payments &amp; Advances Received</h3>
            {bundle.session.payments.length === 0 ? (
              <p className="text-xs text-slate-500">No payments recorded yet (₹0).</p>
            ) : (
              <ul className="space-y-2">
                {bundle.session.payments.map((p) => (
                  <li
                    key={p.id}
                    className="flex items-center justify-between gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs"
                  >
                    <div>
                      <span className="font-bold text-slate-900">₹{p.amount.toLocaleString('en-IN')}</span>
                      <span className="text-slate-500 ml-2">
                        ({p.type} • {p.method || 'unknown'}
                        {p.date ? ` • ${p.date}` : ''})
                      </span>
                      {p.note && <p className="text-[11px] text-slate-500 mt-0.5">{p.note}</p>}
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleRemovePayment(p.id)}
                      className="text-rose-600 hover:text-rose-800 p-1 cursor-pointer"
                      aria-label="Remove payment"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </li>
                ))}
              </ul>
            )}

            <form onSubmit={handleAddPayment} className="border-t border-slate-100 pt-3 space-y-2.5">
              <p className="text-xs font-semibold text-slate-700">Add Partial / Advance Payment</p>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  min={1}
                  step="any"
                  required
                  value={newPayment.amount}
                  onChange={(e) => setNewPayment({ ...newPayment, amount: e.target.value })}
                  placeholder="Amount (₹)"
                  className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                />
                <input
                  type="text"
                  value={newPayment.date}
                  onChange={(e) => setNewPayment({ ...newPayment, date: e.target.value })}
                  placeholder="Date (optional)"
                  className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                />
                <select
                  value={newPayment.type}
                  onChange={(e) => setNewPayment({ ...newPayment, type: e.target.value as PaymentType })}
                  className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white"
                >
                  <option value="partial">Partial Payment</option>
                  <option value="advance">Advance</option>
                  <option value="wage">Full/Regular Wage</option>
                </select>
                <select
                  value={newPayment.method}
                  onChange={(e) =>
                    setNewPayment({
                      ...newPayment,
                      method: e.target.value as 'cash' | 'upi' | 'bank_transfer' | 'cheque' | 'unknown',
                    })
                  }
                  className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white"
                >
                  <option value="upi">UPI</option>
                  <option value="cash">Cash</option>
                  <option value="bank_transfer">Bank Transfer</option>
                  <option value="unknown">Other / Unknown</option>
                </select>
              </div>
              <button
                type="submit"
                disabled={saving}
                className="w-full py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add Payment Entry</span>
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};
