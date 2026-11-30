# KaamKaHisab AI – Pitch Deck
## Build for Bharat Round 2 | Livelihoods & Small Business | Team Phoenix

---

## Slide 1 — Cover

**KaamKaHisab AI**
*Secure, Multilingual Wage Protection and Dispute Intelligence Platform*

> "Your Work. Your Wages. Your Rights. Just Speak."

**Team Phoenix** | Scaler Build for Bharat Hackathon 2026

---

## Slide 2 — The Problem: 500 Million Workers. Zero Voice.

India's informal economy employs an estimated **~450–500 million workers** (ILO estimates; e-Shram portal had 317.8 million self-registered as of 2024, a subset representing workers who took initiative to register).

These workers — construction labourers, agricultural workers, migrant daily-wage earners — share one painful reality:

**When their employer doesn't pay, they can't fight back.**

Why?

- Wages are agreed verbally with contractors, leaving no written proof
- Payments arrive irregularly — partial cash, random UPI transfers
- Paper attendance records (if any) remain with the contractor
- No simple way to calculate exactly what is owed
- No organised summary to present at a labour office
- Language and literacy barriers make formal complaint filing daunting

**The result:** Billions in earned wages go unpaid every year because workers lack the tools to document, calculate, and present their claims.

---

## Slide 3 — Our Target Users

| Worker Type | Challenge |
|---|---|
| Construction labourers | Multiple partial payments, no wage slip, verbal rate |
| Agricultural labourers | Seasonal multi-week work, uncertain attendance |
| Migrant workers | Away from home jurisdiction, need written summary |
| Daily-wage / gig workers | No formal contract, contractor denies agreed rate |
| Domestic & household workers | Employer-controlled attendance, no receipt |
| Factory / shop floor helpers | Variable deductions, unclear payment schedule |

**Primary persona:** Ramesh, 34, construction labourer, Gurugram
- Agreed wage: ₹600/day
- Worked 26 days in October
- Received only ₹10,000 from contractor Mahendra Verma
- Owed: ₹5,600 — but cannot prove it or write a formal complaint

---

## Slide 4 — Our Solution: KaamKaHisab AI

**A voice-first, AI-assisted wage dispute preparation platform.**

Workers speak naturally in English or Hinglish. KaamKaHisab AI listens, calculates, organises evidence, and prepares a formal complaint draft — all without requiring literacy, legal knowledge, or internet-connected AI APIs.

**Three-step worker journey:**

```
SPEAK → CALCULATE → PREPARE
  ↓          ↓            ↓
Voice    Exact math   PDF Report +
 Q&A      (₹600×26)  Draft Complaint
```

---

## Slide 5 — Live Demonstration (What It Does)

**Step 1 — Welcome Screen**
Worker selects English or Hinglish and taps the large microphone button.

**Step 2 — Voice Conversation**
"Mera naam Ramesh hai. Maine 26 din construction mein kaam kiya, 600 rupay roz tay hua tha, sirf 10,000 mile hain."
→ System extracts: name, work type, 26 days, ₹600/day, ₹10,000 received

**Step 3 — Instant Calculation**
Expected: ₹15,600 | Received: ₹10,000 | **Potential Unpaid: ₹5,600**

**Step 4 — Evidence Upload**
Worker uploads UPI screenshot → local OCR extracts ₹6,000 / 20 Oct 2026 / UPI Ref 429418820194

**Step 5 — Reports**
- Missing evidence checklist (attendance record, WhatsApp chat, work agreement)
- 10-point Dispute Intelligence analysis (what's confirmed vs. unverified)
- Formal English complaint draft + Hinglish explanation
- PDF Wage Dispute Report ready to hand to a labour officer or NALSA desk

---

## Slide 6 — Key Technical Differentiators

| Feature | Others | KaamKaHisab AI |
|---|---|---|
| Works without paid AI API | ❌ | ✅ 100% local deterministic mode |
| Local OCR on receipts | ❌ | ✅ tesseract.js (no cloud) |
| Hinglish voice support | Rare | ✅ en-IN locale + editable transcript |
| Step-by-step wage math | ❌ | ✅ Transparent breakdown shown |
| PDF report download | ❌ | ✅ pdfkit server-side |
| Never produces negative claim | N/A | ✅ Explicit discrepancy explanation |
| Fact vs. allegation separation | ❌ | ✅ Categorised facts matrix |
| Verified government links | Mixed | ✅ SAMADHAN, NALSA, CPGRAMS, labour.gov.in |

---

## Slide 7 — Architecture (Voice-First, Privacy-First)

```
 Worker Device (Browser)
 ┌────────────────────────────────────────┐
 │  Web Speech API  ←→  Voice UI          │
 │  (SpeechRecognition + Synthesis)       │
 │  Editable Transcript                   │
 │  React 19 + Tailwind CSS v4            │
 └───────────────┬────────────────────────┘
                 │ HTTPS POST /api/sessions/:id/messages
 ┌───────────────▼────────────────────────┐
 │  Express Backend (Node.js 22)          │
 │  ┌─────────────┬────────────────────┐  │
 │  │ Rule-based  │ Deterministic Wage │  │
 │  │ NLP Extract │ Calculator (Math)  │  │
 │  └─────────────┴────────────────────┘  │
 │  ┌─────────────┬────────────────────┐  │
 │  │ tesseract.js│ pdfkit PDF builder │  │
 │  │ local OCR   │ (no cloud needed)  │  │
 │  └─────────────┴────────────────────┘  │
 │  Optional: Gemini / OpenAI phrasing    │
 │            (wage math stays local)     │
 └────────────────────────────────────────┘
```

**Data flows:**
- Worker speech → browser only → edited text → backend
- Uploaded images → backend OCR → extracted fields → worker confirmation
- API keys: server-side environment variables only, never in frontend

---

## Slide 8 — Addressable Market

| Segment | Estimated Size | Source / Note |
|---|---|---|
| Registered informal workers (e-Shram) | 317.8 million | ddnews.gov.in, e-Shram data 2024 |
| Construction sector workers | ~55–60 million (est.) | Various labour surveys |
| Agricultural labourers | ~100–120 million (est.) | PLFS estimates |
| Internet-enabled mobile users (rural India) | ~350 million+ | TRAI / IAMAI estimates |

**Realistic initial target:** Informal workers with smartphone access in Tier 1–3 Indian cities who face wage disputes — an estimated tens of millions annually.

> *All market figures above are approximate estimates from published government and industry sources. KaamKaHisab AI makes no guarantee of market penetration or financial outcomes.*

---

## Slide 9 — External Dependencies & Risk Assessment

| Dependency | Category | Cost | Risk | Mitigation |
|---|---|---|---|---|
| Node.js / npm | Open source | Free | Low | Stable LTS ecosystem |
| tesseract.js (OCR) | Open source | Free | Low | Local execution, offline |
| pdfkit | Open source | Free | Low | No external call |
| Web Speech API | Browser built-in | Free | Medium | Firefox unsupported — text fallback always works |
| Gemini / OpenAI API | Optional paid | Pay-per-use | Low (optional) | App 100% functional without it |
| Docker / Docker Compose | Open source | Free | Low | Standard infra |
| nginx | Open source | Free | Low | Standard reverse proxy |

**Key risk:** Web Speech API recognition accuracy for Hinglish varies. Mitigated by: always showing editable transcript, quick-reply chips, full text fallback, and clear browser compatibility notice.

---

## Slide 10 — What We Built vs. What We Claim

> **Consistency guarantee:** This pitch deck describes exactly the same product that is implemented in the repository.

| Feature in Pitch | Actually Implemented & Tested |
|---|---|
| Voice mic button | ✅ Real Web Speech API, real permission handling |
| Hinglish support | ✅ en-IN locale + language-aware prompts |
| Wage calculation | ✅ 6 automated unit tests passing |
| Evidence upload & OCR | ✅ tesseract.js local, magic-byte validation |
| Missing evidence checklist | ✅ Auto-generated + user-editable |
| Dispute analysis | ✅ 10-point categorised report |
| Draft complaint | ✅ English + Hinglish, PDF download |
| PDF report | ✅ pdfkit, server-side, downloads correctly |
| Docker Compose | ✅ Config validated, starts on docker-compose up |
| Demo mode (Ramesh) | ✅ Pre-populated, clearly labelled fictional |
| No real API key required | ✅ All features function in local mode |

---

## Slide 11 — Go-To-Market Plan

**Phase 1 (Months 1–6): Pilot Partnership**
- Partner with 2–3 worker rights NGOs (e.g., Jan Sahas, Aajeevika Bureau) for field testing
- Train field workers to demonstrate the tool using demo mode on shared tablets
- Gather real-world feedback on voice accuracy and form usability

**Phase 2 (Months 6–18): WhatsApp Integration**
- Build a WhatsApp Business API bot that accepts voice notes and receipts
- Route to same calculation and report engine
- Eliminate need for browser access entirely

**Phase 3 (Years 2–3): Regional Language Expansion**
- Add Hindi (Devanagari), Tamil, Telugu, Marathi OCR and TTS
- State-wise minimum wage schedule integration
- Mobile PWA with full offline capability

**Sustainability model:**
- Core tool: free for workers forever
- Institutional licensing to NGOs, trade unions, CSR programs, district labour offices
- Optional verified grievance-support referral network (revenue from verified advisors)

---

## Slide 12 — Team Phoenix

Building meaningful technology for India's invisible workforce.

> *"We built this because millions of workers deserve a tool that speaks their language — literally."*

**Team Phoenix | Scaler Build for Bharat 2026**

---

*All statistics are from government sources or published estimates and are clearly labelled. KaamKaHisab AI is a worker assistance tool, not a legal authority. Official grievance channels referenced: samadhan.labour.gov.in, nalsa.gov.in, pgportal.gov.in, labour.gov.in, eshram.gov.in.*
