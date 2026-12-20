# Oris Study App — Privacy Policy

**Effective Date:** December 20, 2026

Oris is built local-first with zero advertising pixels and zero third-party analytics cookies.

## 1. Local Browser Storage (Default)
By default, your courses, study plates, spaced-repetition schedule, mistake ledger, study consistency log, and tutor voice preferences stay inside your browser's `localStorage`. Offline features (raw-note paste, Instant Offline Parse, Interactive Blueprint Diagram Lab, 5-Min Flash Sprint, Focus Timer, and A4 Formula Sheet) run completely on your device.

## 2. AI Inference (Vercel API + Groq)
Only when you trigger an AI action (Oris Tutor chat, Explain Simpler, Compare N1 vs N2, Quiz/Exam grading, Feynman evaluation, or AI Deck Compile), your prompt, relevant study plate or pinned note excerpts, and tutor style preferences are transmitted over HTTPS through our Vercel serverless API to **Groq** to generate a response.

## 3. Optional Cloud Sync (Neon Postgres)
Cloud Sync is strictly opt-in. If enabled, your workspace snapshot (courses, progress, mistakes, pinned excerpts, calibration, and any optional alias/department you provide) is stored in **Neon Postgres (`eu-central-1`)** linked only to a random Workspace ID and a SHA-256 hashed Sync Token — no email address, password, or legal name is required. Keep your Sync Code private.

## 4. Browser Voice Dictation
Optional microphone dictation in Feynman Teach-Back uses your browser's built-in Web Speech API under your browser vendor's privacy terms. Oris does not record or store audio files.

## 5. Export & Permanent Deletion
- **Export:** Download a complete `.oris.json` copy anytime inside Calibration (`Alt+P`).
- **Clear Local Data:** Wipe all browser data via *Clear All Saved Data* in Calibration.
- **Delete Cloud Data:** Permanently erase your Neon Postgres workspace and all synced child rows in one click via *Delete Cloud Copy* inside Cloud Sync (`DELETE /api/workspace`).
