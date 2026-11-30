import { useCallback, useEffect, useState } from 'react';
import { apiClient } from '../api/client.ts';
import type { Language, SessionBundle } from '../types.ts';

const STORAGE_SESSION_ID = 'kaamkahisab_session_id';
const STORAGE_LANG = 'kaamkahisab_language';

export function useSession() {
  const [bundle, setBundle] = useState<SessionBundle | null>(null);
  const [language, setLanguageState] = useState<Language>(() => {
    const saved = sessionStorage.getItem(STORAGE_LANG) || localStorage.getItem(STORAGE_LANG);
    const supported = ['hinglish','en','hi','te','or','bn','ta','kn','ml','mr','gu','pa','ur','as','sa'];
    return (supported.includes(saved || '') ? saved : 'en') as Language;
  });
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const persistSessionMeta = useCallback((b: SessionBundle) => {
    sessionStorage.setItem(STORAGE_SESSION_ID, b.session.sessionId);
    sessionStorage.setItem(STORAGE_LANG, b.session.language);
    localStorage.setItem(STORAGE_LANG, b.session.language);
    setLanguageState(b.session.language);
    setBundle(b);
  }, []);

  const initOrRestore = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const existingId = sessionStorage.getItem(STORAGE_SESSION_ID);
      if (existingId) {
        try {
          const restored = await apiClient.getSession(existingId);
          persistSessionMeta(restored);
          setLoading(false);
          return;
        } catch {
          sessionStorage.removeItem(STORAGE_SESSION_ID);
        }
      }
      const created = await apiClient.createSession(language, false);
      persistSessionMeta(created);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to connect to KaamKaHisab backend.');
    } finally {
      setLoading(false);
    }
  }, [language, persistSessionMeta]);

  useEffect(() => {
    void initOrRestore();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const changeLanguage = useCallback(
    async (nextLang: Language) => {
      setLanguageState(nextLang);
      sessionStorage.setItem(STORAGE_LANG, nextLang);
      localStorage.setItem(STORAGE_LANG, nextLang);
      if (!bundle) return;
      try {
        const updated = await apiClient.setLanguage(bundle.session.sessionId, nextLang);
        persistSessionMeta(updated);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Could not switch language.');
      }
    },
    [bundle, persistSessionMeta]
  );

  const startDemoMode = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const demoBundle = await apiClient.createSession(language, true);
      persistSessionMeta(demoBundle);
      return demoBundle;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not start demo mode.');
      return null;
    } finally {
      setLoading(false);
    }
  }, [language, persistSessionMeta]);

  const resetSession = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      if (bundle?.session.sessionId) {
        await apiClient.deleteSession(bundle.session.sessionId).catch(() => undefined);
      }
      sessionStorage.removeItem(STORAGE_SESSION_ID);
      const fresh = await apiClient.createSession(language, false);
      persistSessionMeta(fresh);
      return fresh;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not reset session.');
      return null;
    } finally {
      setLoading(false);
    }
  }, [bundle, language, persistSessionMeta]);

  return {
    bundle,
    setBundle: persistSessionMeta,
    language,
    changeLanguage,
    loading,
    error,
    setError,
    startDemoMode,
    resetSession,
    refreshSession: initOrRestore,
  };
}
