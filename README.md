# Oris Study App — Frontend

An adaptable STEM study workbench built with **React 19**, **Vite 8**, **Tailwind CSS v4**, **Framer Motion**, and **FastAPI** — designed for structured recall, lecture note ingestion, and neurodivergent/neurotypical AI tutoring.

- **Live App:** [paradigm-frontend.vercel.app](https://paradigm-frontend.vercel.app)
- **Standalone Backend Repo:** [TheTarnished1/Paradigm-backend](https://github.com/TheTarnished1/Paradigm-backend)

---

## Core Capabilities

- **Drafting-Plate Study Sheets:** 5 seeded university STEM courses (`PHY 102`, `PHY 103`, `MTH 102`, `MTH 103`, `COS 102` — 62 topics) rendered as ruled plates with formula specification tables, exam traps, and a 3-stage **Recall Gate** (local scratchpad, setup peek, and canonical proof reveal).
- **Note Import Engine (`Ctrl+I`):** Upload `.pdf`, `.txt`, or `.md` files (or paste raw notes offline at `0 KB` data cost) to either pin citation-indexed chunks for the Tutor/Quiz or compile notes into native Oris Study Plates (AI-structured with instant offline parser fallback).
- **Neurodivergent & Neurotypical Calibration (`Alt+P`):** 5 coordinated cognitive profiles (`Deep Academic`, `Focus & Flow` / ADHD, `Lexical Clarity` / Dyslexia-friendly, `Direct & Literal` / Autism, `Step Scaffolding` / Dyscalculia) that calibrate both UI reading ergonomics and server-side AI Tutor pedagogy.
- **Grounded Oris Tutor:** Persistent desktop workbench dock / mobile bottom sheet supporting citation chips (`[PLATE·F1]`, `[S1·p.1]`), strict-notes vs hybrid grounding, and structured `ADD_COURSE` / `REMOVE_COURSE` actions with undo.
- **Local-First Persistence:** Versioned `localStorage` caching for mastery marks, custom/imported decks, pinned sources, cognitive calibration, and chat history.

---

## Tech Stack

- **Frontend:** React 19, Vite 8, Tailwind CSS v4 (`@tailwindcss/vite`), Framer Motion, Lucide React
- **API:** FastAPI, Pydantic v2, LangChain + Groq (`openai/gpt-oss-20b` JSON Schema structured output), `pypdf`
- **Deployment:** Vercel (frontend build + same-origin Python serverless API in `api/index.py`)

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
│   ├── index.py                # FastAPI serverless API (/api/health, /api/chat, /api/upload, /api/notes/compile)
│   └── requirements.txt        # Pinned Python dependencies (pypdf, fastapi, langchain-groq)
├── public/
│   └── favicon.svg             # Oris geometric mark
├── src/
│   ├── components/             # StudyPlate, RecallGate, QuizPlate, TutorDock, SourceIntakeModal, CalibrationModal, CommandPalette
│   ├── data/courses.js         # Seeded STEM curriculum with deterministic slug IDs
│   ├── lib/                    # api.js, presets.js, localDeckCompiler.js, retriever.js, storage.js
│   ├── App.jsx                 # Workbench shell & keyboard shortcuts
│   ├── index.css               # Tailwind v4 tokens & reading ergonomics variables
│   └── main.jsx                # React entry point
├── index.html                  # App shell & typography links
├── vercel.json                 # Vercel routing & rewrites
└── vite.config.js              # Vite + Tailwind v4 + env-driven API proxy
```
