import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Edit3,
  Mic,
  MicOff,
  Send,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { AppSection, Language, SessionBundle } from '../types.ts';
import { UI_COPY } from '../utils/i18n.ts';
import { useVoiceAssistant } from '../hooks/useVoiceAssistant.ts';
import { apiClient } from '../api/client.ts';

interface VoiceAssistantViewProps {
  bundle: SessionBundle;
  onUpdateBundle: (b: SessionBundle) => void;
  language: Language;
  onNavigate: (sec: AppSection) => void;
}

export const VoiceAssistantView: React.FC<VoiceAssistantViewProps> = ({
  bundle,
  onUpdateBundle,
  language,
  onNavigate,
}) => {
  const copy = UI_COPY[language];
  const voice = useVoiceAssistant(language);
  const [inputText, setInputText] = useState('');
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [editingMsgId, setEditingMsgId] = useState<string | null>(null);

  // Sync voice transcript into editable input box
  useEffect(() => {
    const combined = [voice.finalTranscript, voice.interimTranscript].filter(Boolean).join(' ').trim();
    if (combined) {
      setInputText(combined);
    }
  }, [voice.finalTranscript, voice.interimTranscript]);

  const handleSend = async (overrideText?: string) => {
    const textToSend = (overrideText ?? inputText).trim();
    if (!textToSend || sending) return;

    if (voice.isListening) {
      voice.stopListening();
    }

    setSending(true);
    setSendError(null);
    try {
      const updated = await apiClient.sendMessage(
        bundle.session.sessionId,
        textToSend,
        editingMsgId || undefined
      );
      onUpdateBundle(updated);
      setInputText('');
      voice.setFinalTranscript('');
      setEditingMsgId(null);

      // Speak latest assistant reply via Web Speech API TTS
      const lastMsg = updated.session.messages[updated.session.messages.length - 1];
      if (lastMsg?.role === 'assistant') {
        voice.speakText(lastMsg.text);
      }
    } catch (err) {
      setSendError(err instanceof Error ? err.message : 'Failed to process message.');
    } finally {
      setSending(false);
    }
  };

  const handleMicToggle = async () => {
    if (voice.isListening) {
      voice.stopListening();
    } else {
      voice.setFinalTranscript('');
      await voice.startListening();
    }
  };

  const wi = bundle.session.workerInfo;
  const calc = bundle.calculation;

  return (
    <div className="grid lg:grid-cols-12 gap-6">
      {/* Left: Voice-First Conversation Panel */}
      <div className="lg:col-span-8 space-y-4">
        {/* Prominent Voice Control Bar */}
        <div className="bg-gradient-to-r from-[#0F294A] to-[#153E6E] text-white rounded-2xl p-5 shadow-md">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="relative">
                {voice.isListening && (
                  <span className="absolute inset-0 rounded-full bg-rose-400/40 mic-pulse-ring" />
                )}
                <button
                  type="button"
                  onClick={handleMicToggle}
                  className={`relative w-16 h-16 rounded-full flex items-center justify-center shadow-lg transition cursor-pointer ${
                    voice.isListening
                      ? 'bg-rose-500 hover:bg-rose-600 text-white'
                      : 'bg-teal-400 hover:bg-teal-300 text-slate-950'
                  }`}
                  aria-label={voice.isListening ? copy.stopListening : copy.speakNow}
                >
                  {voice.isListening ? <MicOff className="w-7 h-7" /> : <Mic className="w-7 h-7" />}
                </button>
              </div>
              <div>
                <h2 className="font-bold text-lg">
                  {voice.isListening
                    ? copy.listeningLabel
                    : sending
                      ? copy.processingLabel
                      : copy.speakNow}
                </h2>
                <p className="text-xs text-slate-200 mt-0.5">
                  {voice.isSpeechRecognitionSupported
                    ? language === 'hinglish'
                      ? 'Web Speech API chalu hai. Bolne ke baad neeche likha text check karke Send dabayein.'
                      : 'Browser Web Speech API active. Review or edit your transcription below before sending.'
                    : language === 'hinglish'
                      ? 'Browser voice recognition uplabdh nahi hai — neeche type karein ya quick replies chunein.'
                      : 'Speech recognition unavailable in this browser — graceful text & quick-reply fallback active.'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {voice.isSpeechRecognitionSupported && (
                <select
                  aria-label="Speech recognition locale"
                  value={voice.recognitionLocale}
                  onChange={(e) => voice.setRecognitionLocale(e.target.value as 'en-IN' | 'hi-IN')}
                  className="bg-slate-900/70 text-xs text-white border border-white/20 rounded-lg px-2.5 py-1.5"
                >
                  <option value="en-IN">Mic: en-IN (English / Hinglish)</option>
                  <option value="hi-IN">Mic: hi-IN (Hindi)</option>
                </select>
              )}

              <button
                type="button"
                onClick={() => {
                  if (voice.isSpeaking) voice.stopSpeaking();
                  voice.setTtsEnabled(!voice.ttsEnabled);
                }}
                className="inline-flex items-center gap-1.5 text-xs bg-white/10 hover:bg-white/20 px-3 py-1.5 rounded-lg border border-white/20 cursor-pointer"
              >
                {voice.ttsEnabled ? <Volume2 className="w-4 h-4 text-teal-300" /> : <VolumeX className="w-4 h-4 text-slate-300" />}
                <span>{voice.ttsEnabled ? copy.ttsOn : copy.ttsOff}</span>
              </button>
            </div>
          </div>

          {/* Browser support & Hinglish honesty disclosure */}
          {language === 'hinglish' && (
            <p className="mt-3 text-[11px] text-teal-200/90 border-t border-white/10 pt-2">
              Note: Browser speech recognition accuracy for Romanized Hinglish depends on your browser/device. You can freely edit any transcribed text below.
            </p>
          )}

          {voice.voiceError && (
            <div className="mt-3 bg-rose-950/70 border border-rose-400/40 rounded-xl p-2.5 text-xs text-rose-100 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-300" />
              <span>{voice.voiceError}</span>
            </div>
          )}
        </div>

        {/* Conversation Transcript */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm flex flex-col h-[420px]">
          <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
            <span className="text-sm font-bold text-slate-800">
              {language === 'hinglish' ? 'Baatcheet ka Transcript' : 'Conversation Transcript'}
            </span>
            <span className="text-xs text-slate-500">
              {bundle.session.messages.length} {language === 'hinglish' ? 'sandesh' : 'messages'}
            </span>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50/50">
            {bundle.session.messages.map((msg) => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-xs ${
                      isUser
                        ? 'bg-[#0F294A] text-white rounded-br-sm'
                        : 'bg-white border border-slate-200 text-slate-800 rounded-bl-sm'
                    }`}
                  >
                    <p className="whitespace-pre-wrap">{msg.text}</p>
                    {msg.editedFromOriginal && (
                      <p className="mt-1 text-[10px] text-teal-200 italic">
                        (Edited transcription)
                      </p>
                    )}
                    {msg.extractedFields && msg.extractedFields.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1">
                        {msg.extractedFields.map((f) => (
                          <span
                            key={f}
                            className="text-[10px] bg-teal-500/20 text-teal-100 px-2 py-0.5 rounded-full"
                          >
                            +{f}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2 mt-1 px-1">
                    <span className="text-[10px] text-slate-400">
                      {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                    {!isUser && voice.isSpeechSynthesisSupported && (
                      <button
                        type="button"
                        onClick={() => voice.speakText(msg.text, true)}
                        className="text-[11px] text-teal-700 hover:underline inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Volume2 className="w-3 h-3" />
                        <span>{language === 'hinglish' ? 'Sunein' : 'Listen'}</span>
                      </button>
                    )}
                    {isUser && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingMsgId(msg.id);
                          setInputText(msg.text);
                        }}
                        className="text-[11px] text-slate-500 hover:text-slate-800 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Edit3 className="w-3 h-3" />
                        <span>{language === 'hinglish' ? 'Edit karein' : 'Edit & resend'}</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Quick-Reply Chips */}
          {bundle.quickReplies.length > 0 && (
            <div className="px-4 py-2 border-t border-slate-100 bg-white flex items-center gap-2 overflow-x-auto">
              <span className="text-[11px] text-slate-500 whitespace-nowrap font-medium">
                {language === 'hinglish' ? 'Jaldi jawab:' : 'Quick examples:'}
              </span>
              {bundle.quickReplies.map((qr) => (
                <button
                  key={qr}
                  type="button"
                  onClick={() => void handleSend(qr)}
                  disabled={sending}
                  className="text-xs bg-slate-100 hover:bg-teal-50 hover:text-teal-800 hover:border-teal-300 border border-slate-200 text-slate-700 px-3 py-1 rounded-full whitespace-nowrap transition cursor-pointer"
                >
                  {qr}
                </button>
              ))}
            </div>
          )}

          {/* Editable Transcription & Text Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleSend();
            }}
            className="p-3 border-t border-slate-200 bg-white rounded-b-2xl space-y-1.5"
          >
            {editingMsgId && (
              <div className="flex items-center justify-between text-xs text-amber-700 bg-amber-50 px-2.5 py-1 rounded-lg">
                <span>Editing previous transcription — send to update details.</span>
                <button
                  type="button"
                  onClick={() => {
                    setEditingMsgId(null);
                    setInputText('');
                  }}
                  className="underline cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            )}
            <div className="flex gap-2">
              <textarea
                rows={2}
                value={inputText}
                onChange={(e) => {
                  setInputText(e.target.value);
                  voice.setFinalTranscript(e.target.value);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    void handleSend();
                  }
                }}
                placeholder={
                  language === 'hinglish'
                    ? 'Yahan bolkar ya type karke apni baat batayein...'
                    : 'Speak using the mic above or type/edit your response here...'
                }
                className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 resize-none"
              />
              <button
                type="submit"
                disabled={sending || !inputText.trim()}
                className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:bg-slate-300 text-white font-semibold text-sm inline-flex items-center gap-1.5 transition cursor-pointer"
              >
                <Send className="w-4 h-4" />
                <span>{copy.sendText}</span>
              </button>
            </div>
            <p className="text-[11px] text-slate-400">{copy.editTranscriptHint}</p>
            {sendError && <p className="text-xs text-rose-600">{sendError}</p>}
          </form>
        </div>
      </div>

      {/* Right: Live Extracted Summary & Next Step */}
      <aside className="lg:col-span-4 space-y-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-slate-900">
              {language === 'hinglish' ? 'Ab Tak Mili Jankari' : 'Captured Assessment Summary'}
            </h3>
            {bundle.session.currentSlot === 'completed' && (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Ready
              </span>
            )}
          </div>

          <dl className="space-y-2.5 text-sm">
            {[
              ['Worker Name', wi.name],
              ['Work Type', wi.workType],
              ['Location', wi.workLocation],
              ['Employer / Contractor', wi.employerName || 'Optional / Not set'],
              [
                'Period',
                wi.startDate || wi.isOngoing
                  ? `${wi.startDate || '?'} → ${wi.isOngoing ? 'Ongoing' : wi.endDate || '?'}`
                  : undefined,
              ],
              [
                'Agreed Wage',
                wi.agreedWage ? `₹${wi.agreedWage.toLocaleString('en-IN')} (${wi.wageFrequency || 'daily'})` : undefined,
              ],
              [
                'Reported Working Days',
                wi.reportedWorkingDays !== undefined ? `${wi.reportedWorkingDays} day(s)` : undefined,
              ],
            ].map(([label, val]) => (
              <div key={String(label)} className="flex justify-between gap-2 border-b border-slate-100 pb-1.5">
                <dt className="text-slate-500 text-xs">{label}</dt>
                <dd className={`text-xs font-semibold text-right ${val ? 'text-slate-900' : 'text-slate-400 italic'}`}>
                  {val || 'Pending'}
                </dd>
              </div>
            ))}
          </dl>

          <div className="bg-slate-50 rounded-xl p-3.5 border border-slate-200 space-y-1.5">
            <div className="flex justify-between text-xs text-slate-600">
              <span>Expected Wages:</span>
              <span className="font-bold text-slate-900">₹{calc.expectedWages.toLocaleString('en-IN')}</span>
            </div>
            <div className="flex justify-between text-xs text-slate-600">
              <span>Payments Received:</span>
              <span className="font-bold text-emerald-700">₹{calc.totalPaymentsReported.toLocaleString('en-IN')}</span>
            </div>
            <div className="flex justify-between text-sm font-bold border-t border-slate-200 pt-1.5">
              <span className="text-slate-800">Potential Unpaid:</span>
              <span className={calc.potentialUnpaidWages > 0 ? 'text-amber-700' : 'text-slate-700'}>
                ₹{calc.potentialUnpaidWages.toLocaleString('en-IN')}
              </span>
            </div>
          </div>

          <div className="space-y-2 pt-1">
            <button
              type="button"
              onClick={() => onNavigate('evidence')}
              className="w-full py-2.5 px-4 rounded-xl bg-[#0F294A] hover:bg-[#173a66] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>{language === 'hinglish' ? 'Saboot Upload Karein (Evidence)' : 'Upload Screenshots & Receipts'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('assessment')}
              className="w-full py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold cursor-pointer"
            >
              {language === 'hinglish' ? 'Hisab Edit ya Check Karein' : 'Edit & Verify Wage Calculation'}
            </button>
          </div>
        </div>
      </aside>
    </div>
  );
};
