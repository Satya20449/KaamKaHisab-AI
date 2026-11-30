import { useCallback, useEffect, useRef, useState } from 'react';
import type { Language } from '../types.ts';
import { getLanguageMeta } from '../../../shared/languages.ts';

interface SpeechRecognitionErrorEventLike extends Event {
  error: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: { transcript: string; confidence: number };
}

interface SpeechRecognitionEventLike extends Event {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionInstance extends EventTarget {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onerror: ((ev: SpeechRecognitionErrorEventLike) => void) | null;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
}

declare global {
  interface Window {
    SpeechRecognition?: new () => SpeechRecognitionInstance;
    webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
  }
}

export type MicPermissionState = 'unknown' | 'granted' | 'denied' | 'unsupported';

export function useVoiceAssistant(language: Language) {
  const [isSpeechRecognitionSupported, setIsSpeechRecognitionSupported] = useState(false);
  const [isSpeechSynthesisSupported, setIsSpeechSynthesisSupported] = useState(false);
  const [permissionState, setPermissionState] = useState<MicPermissionState>('unknown');
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [ttsEnabled, setTtsEnabled] = useState(true);
  const [interimTranscript, setInterimTranscript] = useState('');
  const [finalTranscript, setFinalTranscript] = useState('');
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [recognitionLocale, setRecognitionLocale] = useState<string>('en-IN');

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  useEffect(() => {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    setIsSpeechRecognitionSupported(Boolean(SpeechRec));
    setIsSpeechSynthesisSupported('speechSynthesis' in window);
    if (!SpeechRec) {
      setPermissionState('unsupported');
    }
  }, []);

  useEffect(() => {
    // Default recognition locale: en-IN handles Indian English & Romanized Hinglish well in Chromium;
    // users can switch to hi-IN if they prefer Hindi recognition.
    setRecognitionLocale(language === 'hinglish' ? 'en-IN' : getLanguageMeta(language).locale);
  }, [language]);

  const stopSpeaking = useCallback(() => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  }, []);

  const speakText = useCallback(
    (text: string, force = false) => {
      if (!('speechSynthesis' in window)) return;
      if (!ttsEnabled && !force) return;

      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      const voices = window.speechSynthesis.getVoices();

      const locale = language === 'hinglish' ? 'en-IN' : getLanguageMeta(language).locale;
      const preferred =
        language === 'hinglish'
          ? voices.find((v) => v.lang.toLowerCase().startsWith('en-in')) ||
            voices.find((v) => v.lang.toLowerCase().startsWith('hi-in')) ||
            voices.find((v) => v.lang.toLowerCase().startsWith('en'))
          : voices.find((v) => v.lang.toLowerCase().startsWith(locale.toLowerCase())) ||
            voices.find((v) => v.lang.toLowerCase().startsWith(locale.split('-')[0]));

      if (preferred) utterance.voice = preferred;
      utterance.lang = preferred?.lang || locale;
      utterance.rate = 0.96;
      utterance.pitch = 1;

      utterance.onstart = () => setIsSpeaking(true);
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => setIsSpeaking(false);

      window.speechSynthesis.speak(utterance);
    },
    [language, ttsEnabled]
  );

  const stopListening = useCallback(() => {
    try {
      recognitionRef.current?.stop();
    } catch {
      // ignore
    }
    setIsListening(false);
  }, []);

  const startListening = useCallback(async () => {
    setVoiceError(null);
    stopSpeaking();

    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      setPermissionState('unsupported');
      setVoiceError(
        language === 'hinglish'
          ? 'Is browser mein live voice recognition uplabdh nahi hai. Kripya neeche type karein ya quick replies use karein.'
          : 'Live speech recognition is not supported in this browser. Please type your answer below or use Chrome/Edge.'
      );
      return;
    }

    // Request real microphone permission explicitly so permission state is accurately handled
    if (navigator.mediaDevices?.getUserMedia) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        stream.getTracks().forEach((t) => t.stop());
        setPermissionState('granted');
      } catch (err) {
        setPermissionState('denied');
        const msg =
          err instanceof Error && err.name === 'NotFoundError'
            ? 'No microphone device was detected. You can type your response below.'
            : language === 'hinglish'
              ? 'Microphone ki permission nahi mili. Browser settings mein mic allow karein ya neeche type karein.'
              : 'Microphone permission was denied. Please allow microphone access in your browser settings or type below.';
        setVoiceError(msg);
        return;
      }
    }

    try {
      recognitionRef.current?.abort();
    } catch {
      // ignore
    }

    const recognition = new SpeechRec();
    recognition.lang = recognitionLocale;
    recognition.interimResults = true;
    recognition.continuous = true;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      setIsListening(true);
      setInterimTranscript('');
    };

    recognition.onresult = (event: SpeechRecognitionEventLike) => {
      let interim = '';
      let finalChunk = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const res = event.results[i];
        const txt = res[0]?.transcript || '';
        if (res.isFinal) {
          finalChunk += txt + ' ';
        } else {
          interim += txt;
        }
      }
      if (finalChunk.trim()) {
        setFinalTranscript((prev) => `${prev ? prev + ' ' : ''}${finalChunk.trim()}`.trim());
      }
      setInterimTranscript(interim);
    };

    recognition.onerror = (event: SpeechRecognitionErrorEventLike) => {
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        setPermissionState('denied');
        setVoiceError('Microphone access blocked by browser. Please enable mic permission or type below.');
      } else if (event.error === 'no-speech') {
        setVoiceError('No speech detected. Try speaking closer to your microphone or type below.');
      } else if (event.error !== 'aborted') {
        setVoiceError(`Speech recognition error (${event.error}). You can type or retry speaking.`);
      }
      setIsListening(false);
    };

    recognition.onend = () => {
      setIsListening(false);
      setInterimTranscript('');
    };

    recognitionRef.current = recognition;
    try {
      recognition.start();
    } catch {
      setIsListening(false);
      setVoiceError('Could not start speech recognition. Please try again or type below.');
    }
  }, [language, recognitionLocale, stopSpeaking]);

  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.abort();
      } catch {
        // ignore
      }
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  return {
    isSpeechRecognitionSupported,
    isSpeechSynthesisSupported,
    permissionState,
    isListening,
    isSpeaking,
    ttsEnabled,
    setTtsEnabled,
    interimTranscript,
    finalTranscript,
    setFinalTranscript,
    voiceError,
    setVoiceError,
    recognitionLocale,
    setRecognitionLocale,
    startListening,
    stopListening,
    speakText,
    stopSpeaking,
  };
}
