import type { GovernmentGuidance } from '../../../shared/types.js';

export function getGovernmentGuidance(): GovernmentGuidance {
  return {
    disclaimer:
      'KaamKaHisab AI is a wage calculation and dispute preparation assistant — NOT a government authority, court, lawyer, or legal decision-making system. Filing options and statutory rights depend on your state, employment sector, wage threshold, and applicable labour laws. KaamKaHisab AI never files complaints automatically or contacts your employer.',
    disclaimerHinglish:
      'KaamKaHisab AI sirf aapki hisab aur shikayat taiyar karne mein madad karta hai — yeh koi sarkari adhikari, vakeel ya kanooni faisla dene wala system nahi hai. Sahi vibhag aapke rajya aur kaam ke prakar par nirbhar karta hai. Yeh app apne aap koi shikayat darj nahi karta aur na hi thekedar ko contact karta hai.',
    channels: [
      {
        id: 'samadhan',
        name: 'SAMADHAN Portal (Ministry of Labour & Employment)',
        authority: 'Ministry of Labour and Employment, Government of India (CIRM)',
        url: 'https://samadhan.labour.gov.in/',
        description:
          'Official single-window online portal (also accessible via UMANG) for filing and tracking industrial disputes, minimum wage / unpaid wage claims, and gratuity or benefit disputes routed to Central Industrial Relations Machinery conciliation officers.',
        descriptionHinglish:
          'Bharat Sarkar ke Shram Mantralaya ka adhikarik online portal (UMANG app par bhi uplabdh) jahan mazdoori na milne, kam mazdoori, ya kaam se nikalne ki shikayat darj aur track ki ja sakti hai (kendriya kshetra / CIRM mamlo ke liye).',
        whenApplicable:
          'Applicable primarily to disputes falling under Central Government jurisdiction / establishments covered by the Central Industrial Relations Machinery (CIRM); state-level informal disputes typically go to the State Labour Department.',
      },
      {
        id: 'state-labour',
        name: 'State Labour Department / District Labour Commissioner Office',
        authority: 'State Government Labour Commissioner / Labour Inspector',
        description:
          'For most local construction, agricultural, shop, and contractor-based daily wage disputes, the local District Labour Office or State Labour Commissioner handles conciliation and wage-payment claims under applicable state and central labour laws.',
        descriptionHinglish:
          'Zyadatar local construction, kheti, dukaan ya thekedari ke mamlo mein aapke jile ka Shram Vibhag (District Labour Office / Labour Commissioner) samjhauta aur mazdoori dilane ki karwai karta hai.',
        whenApplicable:
          'Most informal, construction, migrant, and local contractor disputes fall under State Labour Department jurisdiction.',
      },
      {
        id: 'nalsa',
        name: 'NALSA / District Legal Services Authority (Free Legal Aid)',
        authority: 'National Legal Services Authority (NALSA)',
        url: 'https://www.nalsa.gov.in/',
        description:
          'Provides free legal aid, counselling, and Lok Adalat dispute resolution support to eligible workers and economically weaker sections under the Legal Services Authorities Act, 1987.',
        descriptionHinglish:
          'Yadi aapko muft kanooni salah ya vakeel ki madad chahiye, toh NALSA / District Legal Services Authority (DLSA) patra mazdooron ko muft kanooni sahayata aur Lok Adalat ke zariye samjhaute ki suvidha deti hai.',
        whenApplicable:
          'When you need free legal guidance, help drafting formal applications, or representation before a Labour Court / Lok Adalat (subject to statutory eligibility).',
      },
      {
        id: 'cpgrams',
        name: 'CPGRAMS (Centralized Public Grievance Redress and Monitoring System)',
        authority: 'Department of Administrative Reforms & Public Grievances, Govt. of India',
        url: 'https://pgportal.gov.in/',
        description:
          'Official Government of India portal to submit public grievances related to central ministries/departments (including Ministry of Labour & Employment) and track status.',
        descriptionHinglish:
          'Kendriya sarkari vibhagon (jaise Shram Mantralaya) se judi janshikayat online bhejne aur track karne ka adhikarik portal.',
        whenApplicable:
          'When escalating unresolved grievances involving central government bodies or seeking status follow-up on central labour grievances.',
      },
      {
        id: 'labour-ministry',
        name: 'Ministry of Labour & Employment / e-Shram Information',
        authority: 'Ministry of Labour and Employment, Government of India',
        url: 'https://www.labour.gov.in/',
        description:
          'Official ministry portal containing labour welfare notices, worker schemes, and links to statutory grievance systems. Unorganised workers can also check welfare linkages via eshram.gov.in.',
        descriptionHinglish:
          'Shram Mantralaya ki mukhya website jahan mazdoor kalyan yojanaon aur shikayat madhyamon ki adhikarik jankari milti hai.',
        whenApplicable:
          'General reference for official labour notifications, welfare schemes, and verified portal links.',
      },
    ],
    preparationReminders: [
      'Carry or attach your Wage Dispute Report PDF and copies (never hand over your only original) of UPI screenshots, bank statements, or attendance notes.',
      'Write down the exact work site address, contractor/employer name, phone number (if known), and dates worked.',
      'Before submitting any draft complaint, read every number and date carefully and correct any estimated figures.',
      'Consider contacting a trusted local worker union, NGO legal aid clinic, or District Legal Services Authority (DLSA) if you are unsure which local office has jurisdiction.',
    ],
  };
}
