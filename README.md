# Oris Study App — Frontend (Frontier v4)

An adaptable STEM study workbench built with **React 19**, **Vite 8**, **Tailwind CSS v4**, **Framer Motion**, **KaTeX**, and **FastAPI** — designed for structured recall, multi-note ingestion, interactive visual calculus/schematics, and customizable neurodivergent/neurotypical AI tutoring.

- **Live App (`main`):** [paradigm-frontend.vercel.app](https://paradigm-frontend.vercel.app)
- **Standalone Backend Repo:** [TheTarnished1/Paradigm-backend](https://github.com/TheTarnished1/Paradigm-backend)

---

## Core & Frontier v4 Capabilities

- **Drafting-Plate Study Sheets (`PLATE 00.00`):** Clean, zero-preloaded workspace where students import their own courses and notes into ruled plates with KaTeX-typeset formula tables, inline plate editing, exam traps, Highlight-to-Ask floating actions, and a 3-stage **Recall Gate** (`P` setup peek + canonical proof reveal).
- **Streaming Oris Tutor + Multi-Model Failover:** Real-time SSE token streaming (`POST /api/chat/stream`) with Stop/Pause + Continue, zero-duplicate Retry, live TTFT connection telemetry, automatic JSON `/api/chat` fallback, and offline local synthesis when disconnected.
- **Interactive Blueprint Diagram Lab:** Expandable zero-`eval()` SVG lab built directly into every study plate with three modes:
  - *Function & Calculus* (safe Shunting-Yard expression parser, parameter sliders `a/b/k`, live tangent `f'(x)` readout, and Simpson definite integral shading)
  - *2D Vector Lab* (draggable vectors `A` & `B`, resultant `R = A + B`, dot & cross product telemetry)
  - *Circuit / System Schematics* (RC charging/discharging transient, Series/Parallel resistor network, Carnot heat engine)
- **Active Recall Suite (4 Modes):**
  - *Plate Recall* — grounded single-plate active-recall questions
  - *Timed Exam* — closed-book past-question simulator with `Method /3 · Substitution /2 · Units /1` marking scheme
  - *Feynman Teach-Back* — sealed reference notes, Web Speech voice dictation + plain-words teach-back, streaming conceptual fidelity meter (`0–100%`), and automatic Mistake Ledger logging for gaps below `85%`
  - *5-Min Flash Sprint* — 100% offline urgency-ranked active-recall deck (`Space` flip, `1/2/3` rapid grading, accuracy & velocity telemetry)
- **Multi-Note Engine (`Ctrl+I`, `[N1]` / `[N2]`):** Upload `.pdf`, `.txt`, or `.md` files (or paste raw notes offline at `0 KB`), namespace chunks cleanly across multiple pinned documents (`N1·p.1`, `N2·p.1`), click citations to inspect source excerpts, and run **Compare N1 vs N2 Notes**.
- **Study Calibration (`Alt+P`):** 5 stigma-free reading & cognitive profiles (*Full Analytical*, *One Step at a Time*, *Easy Reading*, *Zero Ambiguity*, *Guided Steps*) plus Socratic Stance, Voice, Exam Format, Analogy Domain, and a 30-second first-visit setup.
- **Retention Analytics, Focus Timer & A4 Print Sheet:** Slide-over **Analytics Drawer** (14-day study consistency matrix, 5-category Mistake Ledger breakdown, per-course Exam Readiness %), wall-clock **Focus Timer** (`15/3`, `25/5`, `45/10`), and a crisp `@media print` A4 Formula & Trap Cheat Sheet.
- **Local-First PWA + Optional Neon Cloud Sync:** Installable offline PWA (`manifest.webmanifest` + network-first shell `sw.js`), `.oris.json` backup export/import, and optional cross-device sync backed by **Neon Lakebase Postgres**.

---

## Tech Stack

- **Frontend:** React 19, Vite 8, Tailwind CSS v4 (`@tailwindcss/vite`), Framer Motion, Lucide React, lazy-loaded KaTeX
- **API:** FastAPI, Pydantic v2, LangChain + Groq (3-model failover chain: `llama-3.3-70b-versatile` → `openai/gpt-oss-20b` → `llama-3.1-8b-instant`), `pypdf`, `psycopg`
- **Database:** Neon Lakebase Postgres (`oris_workspaces`, `oris_courses`, `oris_progress`, `oris_mistakes`, `oris_sources`)
- **Deployment:** Vercel (frontend static build + same-origin Python serverless API in `api/index.py`)

---

## Environment Variables (Vercel)

| Variable | Required | Notes |
| --- | --- | --- |
| `GROQ_API_KEY` | For AI routes | Groq API key |
| `GROQ_MODEL` | Optional | Primary model override (default `llama-3.3-70b-versatile`) |
| `DATABASE_URL` | For Cloud Sync | Neon Lakebase Postgres pooled connection string |
| `VERCEL_FORCE_PYTHON_STREAMING` | Recommended | Set to `1` so `@vercel/python` streams SSE frames without buffering |

---

## Local Development

```bash
# Install frontend dependencies
npm install

# Optional: proxy /api requests to a local uvicorn instance
# Create .env.local with: VITE_DEV_API_TARGET=http://127.0.0.1:8000

# Start dev server
npm run dev

# Lint and production build
npm run lint
npm run build
```

---

## Project Structure

```text
.
├── api/
│   ├── index.py                # FastAPI serverless API (/api/health, /api/chat, /api/chat/stream, /api/upload, /api/notes/compile, /api/workspace*)
│   └── requirements.txt        # Pinned Python dependencies
├── public/
│   ├── oris-mark.svg           # Oris geometric emblem & favicon
│   ├── manifest.webmanifest    # Installable PWA manifest
│   └── sw.js                   # Offline shell & font cache worker (never caches /api/*)
├── src/
│   ├── components/             # StudyPlate, DiagramLab, FeynmanPlate, FlashSprintPlate, QuizPlate, TutorDock, AnalyticsDrawer, FocusTimerPill, FormulaCheatSheet, SelectionActionPill, RichAcademicText, SourceIntakeModal, CalibrationModal, CloudSyncModal, CommandPalette
│   ├── data/courses.js         # Clean empty initial studio (zero hardcoded courses)
│   ├── lib/                    # api.js, connectionTelemetry.js, mathEval.js, mathTypeset.js, codeHighlight.js, sprintEngine.js, speechDictation.js, retention.js, presets.js, localDeckCompiler.js, retriever.js, pwa.js, storage.js
│   ├── App.jsx                 # Workbench shell, streaming state & keyboard shortcuts
│   ├── index.css               # Tailwind v4 tokens, KaTeX guards & @media print A4 rules
│   └── main.jsx                # React entry point + PWA service worker registration
├── index.html                  # App shell, favicon, PWA meta & typography links
├── vercel.json                 # Vercel routing & rewrites
└── vite.config.js              # Vite + Tailwind v4 + env-driven API proxy
```
