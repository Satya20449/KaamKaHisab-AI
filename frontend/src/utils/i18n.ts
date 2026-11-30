import type { Language } from '../types.ts';

export const UI_COPY: Record<
  Language,
  {
    brand: string;
    officialTitle: string;
    tagline: string;
    nav: {
      home: string;
      assistant: string;
      assessment: string;
      evidence: string;
      analysis: string;
      complaint: string;
      reports: string;
    };
    resetSession: string;
    startAssessmentBtn: string;
    tryDemoBtn: string;
    welcomeDesc: string;
    whoWeServeTitle: string;
    privacyTitle: string;
    privacyBody: string;
    micPromptTitle: string;
    micPromptSubtitle: string;
    speakNow: string;
    stopListening: string;
    listeningLabel: string;
    processingLabel: string;
    sendText: string;
    editTranscriptHint: string;
    ttsOn: string;
    ttsOff: string;
  }
> = {
  en: {
    brand: 'KaamKaHisab AI',
    officialTitle: 'KaamKaHisab AI – Secure, Multilingual Wage Protection and Dispute Intelligence Platform',
    tagline: 'Your Work. Your Wages. Your Rights. Just Speak.',
    nav: {
      home: 'Home',
      assistant: 'Voice Assistant',
      assessment: 'Wage Assessment',
      evidence: 'Evidence Centre',
      analysis: 'Dispute Analysis',
      complaint: 'Complaint Generator',
      reports: 'Reports',
    },
    resetSession: 'Clear Session',
    startAssessmentBtn: 'Start Your Wage Assessment',
    tryDemoBtn: 'Explore Sample Demo (Ramesh)',
    welcomeDesc:
      'Explain your work, agreed wages, days worked, and payments received simply by speaking in English or Hinglish. KaamKaHisab AI calculates potential unpaid wages, organizes your screenshots and receipts, identifies missing proof, and prepares a clear draft complaint and PDF report.',
    whoWeServeTitle: 'Built for India’s Informal & Daily-Wage Workforce',
    privacyTitle: 'Privacy & Responsible Assistance',
    privacyBody:
      'Do NOT share Aadhaar numbers, bank passwords, PINs, or OTPs. KaamKaHisab AI is a calculation and preparation tool — NOT a government authority, lawyer, or automatic filing system. It distinguishes reported facts from unverified allegations.',
    micPromptTitle: 'Just Tap the Mic & Speak Naturally',
    micPromptSubtitle: 'Speak in English or Hinglish. You can edit any transcription before or after sending.',
    speakNow: 'Tap to Speak',
    stopListening: 'Stop Recording',
    listeningLabel: 'Listening... Speak clearly into your microphone',
    processingLabel: 'Analyzing your response & updating calculation...',
    sendText: 'Send',
    editTranscriptHint: 'You can review or edit what was heard above before sending.',
    ttsOn: 'Voice Reply On',
    ttsOff: 'Voice Reply Muted',
  },
  hinglish: {
    brand: 'KaamKaHisab AI',
    officialTitle: 'KaamKaHisab AI – Secure, Multilingual Wage Protection and Dispute Intelligence Platform',
    tagline: 'Aapka Kaam. Aapki Mazdoori. Aapka Haq. Bas Boliye.',
    nav: {
      home: 'Home',
      assistant: 'Voice Assistant',
      assessment: 'Wage Hisab',
      evidence: 'Saboot Centre',
      analysis: 'Dispute Analysis',
      complaint: 'Shikayat Draft',
      reports: 'PDF Report',
    },
    resetSession: 'Session Saaf Karein',
    startAssessmentBtn: 'Apna Wage Assessment Shuru Karein',
    tryDemoBtn: 'Sample Demo Dekhein (Ramesh)',
    welcomeDesc:
      'English ya Hinglish mein bas bolkar batayein — aapne kya kaam kiya, kitni mazdoori tay hui thi, kitne din kaam kiya aur kitne paise mile. KaamKaHisab AI aapka hisab nikalta hai, screenshots aur receipts sajata hai, aur shikayat draft tatha PDF report taiyar karta hai.',
    whoWeServeTitle: 'Bharat ke Asangathit aur Rozgar Mazdooron ke Liye',
    privacyTitle: 'Suraksha aur Zimmedar Jankari',
    privacyBody:
      'Apna Aadhaar number, bank password, PIN ya OTP kabhi share na karein. KaamKaHisab AI sirf hisab aur taiyari mein madad karta hai — yeh koi sarkari adhikari ya vakeel nahi hai aur apne aap shikayat darj nahi karta.',
    micPromptTitle: 'Bas Mic Dabaiye aur Apni Baat Boliye',
    micPromptSubtitle: 'Hinglish ya English mein bolein. Bhejne se pehle ya baad mein likha hua text badal sakte hain.',
    speakNow: 'Bolne ke Liye Dabaiye',
    stopListening: 'Recording Rokein',
    listeningLabel: 'Sun raha hoon... Apne mic mein saaf bolein',
    processingLabel: 'Aapki baat samajh kar hisab update ho raha hai...',
    sendText: 'Bhejein',
    editTranscriptHint: 'Bhejne se pehle upar likhi baat ko check ya edit kar sakte hain.',
    ttsOn: 'Awaaz Jawab Chalu',
    ttsOff: 'Awaaz Band',
  },
};
