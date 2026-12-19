# Oris Study App — Frontend

An interactive AI-powered study workspace built with **React** and **Vite**, designed for managing courses, uploading study PDFs, and chatting with an AI study assistant.

- **Live App:** [paradigm-frontend.vercel.app](https://paradigm-frontend.vercel.app)
- **Backend API:** [TheTarnished1/Paradigm-backend](https://github.com/TheTarnished1/Paradigm-backend)

---

## Key Features

- **Interactive Study Workspace:** Clean single-page interface for organizing courses, notes, and study sessions.
- **AI Study Assistant:** Connects to the FastAPI backend (`/api/chat`) to explain concepts and execute structured course actions (`ADD_COURSE`, `REMOVE_COURSE`).
- **Document Upload Flow:** Uploads PDF and text study materials (`/api/upload`) to ground assistant answers in your course content.
- **Vercel API Proxy:** Routes frontend API calls cleanly via `vercel.json` and serverless proxy handlers in `api/`.

---

## Tech Stack

- **Framework:** React 19, Vite 8
- **Language & Styling:** JavaScript (ES Modules), CSS
- **Tooling & Deployment:** ESLint, Vercel

---

## Local Development

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Run linter
npm run lint

# Build for production
npm run build
```

---

## Project Structure

```text
.
├── api/             # Serverless proxy routes for backend API calls
├── public/          # Static public assets
├── src/
│   ├── App.jsx      # Main Oris Study App workspace & views
│   ├── App.css      # Component styles
│   ├── index.css    # Base styles & theme tokens
│   └── main.jsx     # React entry point
├── index.html       # App shell
├── vercel.json      # Vercel routing & rewrites
└── vite.config.js   # Vite build configuration
```
