# KaamKaHisab AI

## Secure, Multilingual Wage Protection and Dispute Intelligence Platform

**A Voice-First Wage Dispute Intelligence Assistant for India's Informal Workers**

**Team Phoenix** | Scaler Build for Bharat Hackathon – Round 2 | Theme: Livelihoods & Small Business

---

## Table of Contents

1. [The Problem](#1-the-problem)
2. [The Solution](#2-the-solution)
3. [Target Users](#3-target-users)
4. [Core Features](#4-core-features)
5. [Voice-First Architecture](#5-voice-first-architecture)
6. [Technology Stack](#6-technology-stack)
7. [Application Architecture & Directory Structure](#7-application-architecture--directory-structure)
8. [Quick Start – Local Development](#8-quick-start--local-development)
9. [Docker Compose Instructions](#9-docker-compose-instructions)
10. [Environment Variables](#10-environment-variables)
11. [Demo Mode & Sample Scenario](#11-demo-mode--sample-scenario)
12. [Wage Calculation Logic](#12-wage-calculation-logic)
13. [Security & Privacy](#13-security--privacy)
14. [Current Limitations](#14-current-limitations)
15. [Future Development](#15-future-development)
16. [Hackathon Deliverables](#16-hackathon-deliverables)

---

## 1. The Problem

India has **~500 million informal workers** (source: e-Shram portal – 317.8 million registered as of 2024, representing a subset of the total informal workforce). Construction labourers, agricultural workers, migrant daily-wage earners, and domestic helpers overwhelmingly depend on:

- **Verbal employment agreements** with contractors
- **Irregular and partial wage payments**
- **Paper-based or no attendance records**

When an employer pays less than agreed, delays payment, or disputes working days, these workers struggle to:

- Calculate the exact amount they should have received
- Organise scattered evidence (WhatsApp screenshots, UPI receipts, paper notes)
- Identify what proof they are still missing
- Prepare a readable complaint for a labour officer or free legal aid clinic

No simple, voice-first tool existed to close this preparation gap for non-English-literate workers.

---

## 2. The Solution

**KaamKaHisab AI** (Hindi: "Kaam Ka Hisab" = "Account of Your Work") is a web application that lets a worker speak their wage problem in natural English or Hinglish (Hindi in Roman script), then automatically:

1. Extracts worker details, agreed wage, working days, and payments through a conversational voice interview
2. Calculates expected wages, payments received, and potential unpaid wages **deterministically** (₹600 × 26 days − ₹10,000 = **₹5,600**)
3. Runs local OCR on uploaded screenshots and receipts (no paid external API)
4. Generates a personalised missing-evidence checklist
5. Produces a detailed dispute analysis categorising what is worker-reported, document-extracted, calculated, or unverified
6. Generates a structured draft complaint in English with a Hinglish explanation
7. Downloads a professional PDF Wage Dispute Report for sharing with a labour officer or NALSA free-legal-aid desk

**KaamKaHisab AI is a preparation and calculation tool — NOT a government authority, lawyer, or automatic filing system.**

---

## 3. Target Users

| Worker Type | Pain Point Addressed |
|---|---|
| Construction labourers | Multiple partial payments, no wage slip, verbal rate |
| Agricultural labourers | Seasonal multi-week work with uncertain attendance |
| Migrant workers | Away from home jurisdiction, need written summary |
| Daily-wage / gig workers | No formal contract, contractor denies agreed rate |
| Domestic & household workers | Employer-controlled attendance, no receipt |
| Factory / shop floor helpers | Variable deductions, unclear payment schedule |

---

## 4. Core Features

| Feature | Implementation | No External API Required |
|---|---|---|
| Voice-first interview | Web Speech API (browser-native) | ✅ |
| Speech-to-text | Web Speech API (Chrome/Edge/Safari) | ✅ |
| Text-to-speech | Web Speech Synthesis API | ✅ |
| Hinglish / English support | Language-aware prompts & TTS | ✅ |
| Info extraction from speech | Rule-based NLP extractor | ✅ |
| Wage calculation engine | Deterministic (daily/weekly/monthly) | ✅ |
| Multi-payment ledger | Add/delete partial & advance payments | ✅ |
| Evidence upload (JPG/PNG/PDF) | Multer + magic-byte file validation | ✅ |
| Local OCR | tesseract.js v5 + @tesseract.js-data/eng | ✅ |
| PDF text extraction | pdf-parse (local, offline) | ✅ |
| Missing evidence checklist | Auto-generated & user-editable | ✅ |
| Dispute intelligence analysis | Rule-based, 10-point structured | ✅ |
| Draft complaint generator | English draft + Hinglish explanation | ✅ |
| PDF report download | pdfkit (server-side, no browser print) | ✅ |
| PDF complaint download | pdfkit | ✅ |
| Government grievance guidance | Verified official URLs only | ✅ |
| Session reset / data clear | Full server + file cleanup | ✅ |
| Demo mode (Ramesh scenario) | Pre-populated fictional data | ✅ |
| Optional LLM phrasing polish | Gemini / OpenAI (optional) | AI key optional |

---

## 5. Voice-First Architecture

```
Worker Speaks (English / Hinglish)
        ↓
Browser Web Speech API (SpeechRecognition)
        ↓
Editable Interim + Final Transcript  ←── Worker can correct
        ↓
POST /api/sessions/:id/messages  (text to backend)
        ↓
Backend Info Extractor  →  Merge into SessionState
        ↓
Conversation Manager  →  Determine Next Interview Slot
        ↓
Build Reply  →  Optional Gemini/OpenAI phrasing polish (if key set)
        ↓
Return Bundle  →  Frontend renders reply
        ↓
Browser SpeechSynthesis API  →  Reads reply aloud (togglable)
```

**Speech recognition locale defaults:** `en-IN` for English & Hinglish (best Chromium Hinglish accuracy). Workers can switch to `hi-IN` for Devanagari-accented Hindi recognition.

> **Honest browser note:** Web Speech API recognition quality for Romanized Hinglish varies across browsers and devices. The app always shows and allows editing of any transcription before it is sent.

---

## 6. Technology Stack

### Backend
- **Runtime:** Node.js v22 (ESM)
- **Framework:** Express 4 + Helmet (security headers)
- **Language:** TypeScript 5 (compiled with `tsc`)
- **OCR:** tesseract.js v5 (local worker, offline tessdata via `@tesseract.js-data/eng`)
- **PDF Extraction:** pdf-parse (local, no network)
- **PDF Generation:** pdfkit (server-side, no headless browser)
- **File Validation:** multer + magic-byte signature verification
- **Input Validation:** Zod schemas on every API route
- **Testing:** Node.js built-in `node:test` + `tsx`

### Frontend
- **Framework:** React 19 (Vite 7 build)
- **Language:** TypeScript 5
- **Styling:** Tailwind CSS v4
- **Icons:** lucide-react
- **Voice:** Browser Web Speech API (SpeechRecognition + SpeechSynthesis)
- **HTTP Client:** Fetch API (no external SDK)

### Infrastructure
- **Containerisation:** Docker + Docker Compose v2
- **Reverse Proxy (Docker):** nginx 1.27 (proxies `/api` to backend)
- **Data Persistence:** Docker named volumes (`kaamkahisab_data`, `kaamkahisab_uploads`)
- **Session Storage:** JSON files in `backend/data/`

### Optional AI Enhancement
- Gemini 2.0 Flash (`GEMINI_API_KEY`) or OpenAI GPT-4o-mini (`OPENAI_API_KEY`)
- **Only** for conversational phrasing polish – never for wage math
- Application is **fully functional without any API key**

---

## 7. Application Architecture & Directory Structure

```
KaamKaHisab/
├── docker-compose.yml          # docker compose up (no .env required)
├── .env.example                # All configurable variables documented
├── .gitignore
├── package.json                # Workspace root (type: module)
│
├── shared/
│   └── types.ts                # Shared TypeScript interfaces (SessionState, WageCalcResult…)
│
├── backend/
│   ├── Dockerfile
│   ├── package.json
│   ├── tsconfig.json
│   └── src/
│       ├── server.ts           # Express app factory + entry point
│       ├── config.ts           # Env-based config loader (never exposes secrets to frontend)
│       ├── engine/
│       │   ├── wageCalculator.ts       # Deterministic daily/weekly/monthly math
│       │   ├── infoExtractor.ts        # Rule-based NLP from voice utterances
│       │   ├── conversationManager.ts  # Slot-filling interview logic & question builder
│       │   ├── disputeIntelligence.ts  # 10-point analysis + checklist generator
│       │   ├── complaintGenerator.ts   # Structured draft complaint (EN + Hinglish)
│       │   ├── governmentGuidance.ts   # Verified official grievance channels
│       │   └── demoScenario.ts         # Fictional Ramesh demo session factory
│       ├── store/
│       │   └── sessionStore.ts         # In-memory + JSON file session persistence
│       ├── routes/
│       │   └── api.ts                  # All REST endpoints (Zod-validated)
│       ├── services/
│       │   ├── ocrService.ts           # tesseract.js + pdf-parse local OCR pipeline
│       │   ├── pdfService.ts           # pdfkit Dispute Report + Complaint PDF generators
│       │   └── aiProvider.ts           # Optional Gemini / OpenAI phrasing integration
│       └── tests/
│           └── engine.test.ts          # 6 automated tests (all passing ✅)
│
└── frontend/
    ├── Dockerfile
    ├── nginx.conf
    ├── vite.config.ts
    ├── index.html
    └── src/
        ├── main.tsx
        ├── App.tsx                     # Root router & session state manager
        ├── types.ts                    # Re-exports shared types + AppSection
        ├── api/
        │   └── client.ts               # Type-safe API client (Fetch-based)
        ├── hooks/
        │   ├── useVoiceAssistant.ts    # Web Speech API (mic + TTS) hook
        │   └── useSession.ts           # Session lifecycle (create/restore/demo/reset)
        ├── utils/
        │   └── i18n.ts                 # English & Hinglish UI copy (UI_COPY)
        └── components/
            ├── Header.tsx              # Nav, language toggle, AI status badge, session clear
            ├── WelcomeScreen.tsx       # Hero + voice visual + CTA + privacy notice
            ├── VoiceAssistantView.tsx  # Mic button, transcript, quick-reply chips, live summary
            ├── WageAssessmentView.tsx  # Editable worker form, step-by-step breakdown, payment ledger
            ├── EvidenceCentreView.tsx  # File upload, local OCR, editable extracted fields, preview
            ├── DisputeAnalysisView.tsx # 10-point analysis, checklist, government grievance channels
            ├── ComplaintGeneratorView.tsx # EN draft + Hinglish explanation, copy, PDF download
            └── ReportsView.tsx         # PDF report preview card + download
```

---

## 8. Quick Start – Local Development

**Prerequisites:** Node.js v22+, npm v10+

```bash
# 1. Clone the repository
git clone https://github.com/your-team/kaamkahisab-ai.git
cd kaamkahisab-ai

# 2. Install backend dependencies
npm --prefix backend install

# 3. Install frontend dependencies
npm --prefix frontend install

# 4. (Optional) Copy and configure environment variables
# App works fully without any API key
copy .env.example backend\.env

# 5. Start backend (port 4000)
npm --prefix backend run dev

# 6. In a second terminal: start frontend (port 5173)
npm --prefix frontend run dev

# 7. Open browser
# http://localhost:5173
```

For memory-heavy builds on Windows if Node reports heap exhaustion:

```powershell
$env:NODE_OPTIONS="--max-old-space-size=8192"
npm run build
```

---

## 9. Docker Compose Instructions

**The application starts completely without a `.env` file or any API key:**

```bash
# Build and start both services
docker compose up --build

# Or run in background
docker compose up --build -d

# Access the application
# Frontend: http://localhost:3000
# Backend API: http://localhost:4000/api/health

# Stop all services
docker compose down

# Stop and remove all data volumes (full reset)
docker compose down -v
```

**What runs:**
| Service | Port | Description |
|---|---|---|
| `frontend` | 3000 | nginx serving React SPA + reverse-proxy to backend |
| `backend` | 4000 | Express API (session, OCR, PDF, voice chat) |

---

## 10. Environment Variables

All variables have safe defaults. **No variable is required for the application to start.**

| Variable | Default | Description |
|---|---|---|
| `PORT` | `4000` | Backend listening port |
| `NODE_ENV` | `development` | `production` in Docker |
| `CORS_ORIGIN` | `http://localhost:3000,http://localhost:5173` | Comma-separated allowed origins |
| `MAX_UPLOAD_SIZE_MB` | `10` | Maximum evidence file size (1–25 MB) |
| `AI_PROVIDER` | `none` | Optional: `none`, `gemini`, or `openai` |
| `GEMINI_API_KEY` | _(empty)_ | Gemini API key for optional conversational polish |
| `OPENAI_API_KEY` | _(empty)_ | OpenAI API key for optional conversational polish |
| `AI_MODEL` | _(empty)_ | Override model (default: `gemini-2.0-flash` / `gpt-4o-mini`) |

> **Security:** API keys are loaded server-side only. They are never bundled into frontend JavaScript or logged anywhere.

---

## 11. Demo Mode & Sample Scenario

Click **"Explore Sample Demo (Ramesh)"** on the Welcome Screen to load a pre-populated fictional scenario:

| Field | Sample Value |
|---|---|
| Worker | Ramesh (Sample Worker) |
| Work Type | Construction work |
| Contractor | Mahendra Verma (Sample Contractor) |
| Work Site | Sector 45 Construction Site, Gurugram |
| Period | 2026-10-01 → 2026-10-30 |
| Agreed Daily Wage | ₹600 |
| Reported Working Days | 26 |
| Non-Working Days | 4 |
| Advance Payment | ₹4,000 (cash, 2026-10-10) |
| Partial UPI Payment | ₹6,000 (UPI, 2026-10-20) |
| **Expected Wages** | **₹15,600** |
| **Total Received** | **₹10,000** |
| **Potential Unpaid** | **₹5,600** |

A demo banner is shown throughout. The sample data is clearly labelled as fictional and must never be treated as a verified claim.

---

## 12. Wage Calculation Logic

```
Expected Wages = Reported Payable Working Days × Agreed Wage per Day
  (For daily rate:   days × rate)
  (For weekly rate:  days ÷ 7 × weekly_rate)
  (For monthly rate: days ÷ standard_days_per_month × monthly_rate)

Potential Unpaid Wages = Expected Wages − Total Payments Received

Overpayment Discrepancy = max(0, Payments − Expected)
  → Never reported as a negative worker claim
  → Flagged with explanation for the worker to verify
```

All arithmetic uses JavaScript `Number` with `Math.round((value + Number.EPSILON) × 100) / 100` for ₹-accurate rounding. Working days are split into confirmed and uncertain/estimated, with warnings whenever uncertain days affect the total.

---

## 13. Security & Privacy

- **No Aadhaar, bank password, OTP, or other credentials are requested or stored**
- Uploaded files are validated by MIME type, file extension, **and magic-byte signature** (prevents disguised executables)
- Session JSON files stored only on the local server; never sent to third parties without an explicit API key configuration
- API keys are loaded from server-side environment variables only — never bundled into frontend code
- Input validation on every API route via Zod schemas with strict typing
- All file download routes use `path.basename()` to prevent directory traversal
- Helmet middleware sets security-focused HTTP headers
- "Clear Session" button deletes the session JSON + all uploaded files from disk
- OCR runs fully locally (tesseract.js worker + local tessdata) — no image is sent externally

---

## 14. Current Limitations

| Limitation | Details |
|---|---|
| Speech recognition browser support | Requires Chrome, Edge, or Safari. Firefox has no Web Speech API support — text fallback always available |
| Hinglish speech accuracy | Varies by browser engine and device; en-IN locale works reasonably for Romanized Hinglish |
| Local OCR (tesseract.js) accuracy | Works well on clear printed screenshots; handwritten text and low-contrast images need manual correction |
| Scanned PDF images | pdf-parse extracts selectable text only; image-only PDFs need manual field entry |
| Session persistence | JSON files only; not production-database-backed |
| Multi-language OCR | English tessdata only; Devanagari text from Hindi screenshots requires manual extraction |
| Docker image size | Full tesseract.js model (~11 MB tessdata) is bundled in the backend image |
| No authentication | Prototype-grade; sessions are URL-identified, not user-authenticated |

---

## 15. Future Development

- Mobile-first Android PWA with offline mode
- Hindi (Devanagari) + other regional language (Tamil, Telugu, Marathi, Bengali) support
- State-specific minimum wage schedule integration (Ministry of Labour API)
- WhatsApp Business API integration for voice-note submission
- Witness statement collection and digital signing
- Integration with SAMADHAN portal API (if/when published)
- End-to-end encrypted session storage with worker-controlled PIN

---

## 16. Hackathon Deliverables

| Deliverable | Location |
|---|---|
| Application source code | `D:\KaamKaHisab\` |
| Docker Compose | `docker-compose.yml` |
| Environment example | `.env.example` |
| Automated tests (6/6 passing) | `backend/src/tests/engine.test.ts` |
| Frontend build (production) | `frontend/dist/` |
| Backend compiled build | `backend/dist/` |
| Pitch Deck | `docs/KaamKaHisab_AI_Pitch_Deck.md` |
| Demo Script | `docs/KaamKaHisab_AI_Demo_Script.md` |

---

*KaamKaHisab AI — Your Work. Your Wages. Your Rights. Just Speak.*
*Team Phoenix | Build for Bharat Round 2 | 2026*
