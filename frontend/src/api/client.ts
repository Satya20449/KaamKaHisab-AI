import type {
  ChecklistStatus,
  EvidenceCategory,
  EvidenceStatus,
  ExtractedTransactionDetails,
  Language,
  PaymentRecord,
  WorkerInfo,
} from '../types.ts';
import type { SessionBundle } from '../types.ts';
import { getLanguageMeta } from '../../../shared/languages.ts';

const API_BASE = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/$/, '');

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      ...(init?.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
      ...(init?.headers || {}),
    },
  });

  if (!res.ok) {
    let errMsg = `Request failed (${res.status})`;
    try {
      const errBody = (await res.json()) as { error?: string };
      if (errBody?.error) errMsg = errBody.error;
    } catch {
      // ignore json parse failure
    }
    throw new Error(errMsg);
  }

  return res.json() as Promise<T>;
}

export const apiClient = {
  createSession(language: Language, demo = false): Promise<SessionBundle> {
    return requestJson<SessionBundle>('/sessions', {
      method: 'POST',
      body: JSON.stringify({ language, demo }),
    });
  },

  getSession(sessionId: string): Promise<SessionBundle> {
    return requestJson<SessionBundle>(`/sessions/${encodeURIComponent(sessionId)}`);
  },

  deleteSession(sessionId: string): Promise<{ ok: boolean }> {
    return requestJson<{ ok: boolean }>(`/sessions/${encodeURIComponent(sessionId)}`, {
      method: 'DELETE',
    });
  },

  setLanguage(sessionId: string, language: Language): Promise<SessionBundle> {
    return requestJson<SessionBundle>(`/sessions/${encodeURIComponent(sessionId)}/language`, {
      method: 'PATCH',
      body: JSON.stringify({ language }),
    });
  },

  sendMessage(
    sessionId: string,
    text: string,
    language: Language,
    editMessageId?: string
  ): Promise<SessionBundle> {
    const meta = getLanguageMeta(language);
    return requestJson<SessionBundle>(`/sessions/${encodeURIComponent(sessionId)}/messages`, {
      method: 'POST',
      body: JSON.stringify({
        text,
        editMessageId,
        language,
        locale: meta.locale,
        languageInstruction: `MANDATORY LANGUAGE RULE: The user's selected language is ${meta.name} and locale is ${meta.locale}. You MUST write your entire response in this language. Every question, follow-up, greeting, confirmation, explanation and recommendation must use this language. NEVER answer in English unless English is selected.`,
      }),
    });
  },

  updateWorkerInfo(sessionId: string, patch: Partial<WorkerInfo>): Promise<SessionBundle> {
    return requestJson<SessionBundle>(`/sessions/${encodeURIComponent(sessionId)}/worker-info`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
  },

  addPayment(
    sessionId: string,
    payment: Omit<PaymentRecord, 'id' | 'source' | 'verifiedByWorker'>
  ): Promise<SessionBundle> {
    return requestJson<SessionBundle>(`/sessions/${encodeURIComponent(sessionId)}/payments`, {
      method: 'POST',
      body: JSON.stringify(payment),
    });
  },

  deletePayment(sessionId: string, paymentId: string): Promise<SessionBundle> {
    return requestJson<SessionBundle>(
      `/sessions/${encodeURIComponent(sessionId)}/payments/${encodeURIComponent(paymentId)}`,
      { method: 'DELETE' }
    );
  },

  uploadEvidence(
    sessionId: string,
    file: File,
    category: EvidenceCategory,
    workerNotes?: string
  ): Promise<SessionBundle> {
    const fd = new FormData();
    fd.append('file', file);
    fd.append('category', category);
    if (workerNotes) fd.append('workerNotes', workerNotes);

    return requestJson<SessionBundle>(`/sessions/${encodeURIComponent(sessionId)}/evidence`, {
      method: 'POST',
      body: fd,
    });
  },

  updateEvidence(
    sessionId: string,
    evidenceId: string,
    patch: {
      category?: EvidenceCategory;
      status?: EvidenceStatus;
      extracted?: Partial<ExtractedTransactionDetails>;
      workerNotes?: string;
      includeInPayments?: boolean;
    }
  ): Promise<SessionBundle> {
    return requestJson<SessionBundle>(
      `/sessions/${encodeURIComponent(sessionId)}/evidence/${encodeURIComponent(evidenceId)}`,
      {
        method: 'PATCH',
        body: JSON.stringify(patch),
      }
    );
  },

  deleteEvidence(sessionId: string, evidenceId: string): Promise<SessionBundle> {
    return requestJson<SessionBundle>(
      `/sessions/${encodeURIComponent(sessionId)}/evidence/${encodeURIComponent(evidenceId)}`,
      { method: 'DELETE' }
    );
  },

  updateChecklist(
    sessionId: string,
    itemId: string,
    status: ChecklistStatus,
    workerNote?: string
  ): Promise<SessionBundle> {
    return requestJson<SessionBundle>(
      `/sessions/${encodeURIComponent(sessionId)}/checklist/${encodeURIComponent(itemId)}`,
      {
        method: 'PATCH',
        body: JSON.stringify({ status, workerNote }),
      }
    );
  },

  getReportPdfUrl(sessionId: string): string {
    return `${API_BASE}/sessions/${encodeURIComponent(sessionId)}/report/pdf`;
  },

  getComplaintPdfUrl(sessionId: string): string {
    return `${API_BASE}/sessions/${encodeURIComponent(sessionId)}/complaint/pdf`;
  },
};
