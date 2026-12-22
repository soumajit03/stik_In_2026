# StikIn

StikIn is a cross-platform productivity application designed to bring tasks, sticky notes, reminders, calendars, analytics, and dual-track gamification into one minimal workspace.

## Current Development Status

**Sprint 1 — Day 1 (Foundation & Repository Audit).**

The project is in early foundation setup:
- **Frontend (`frontend/`):** React + TypeScript + Vite + Tailwind CSS v4 starter workspace with an initial static layout preview (`App.tsx`) and light/dark theme tokens. Core features (task CRUD, sticky notes, reminders, calendar, analytics, auth, sync, and gamification) are **not yet implemented**.
- **Backend (`backend/`):** Reserved for future sprints (not initialized yet).
- **Desktop (`desktop/`):** Reserved for future sprints (not initialized yet).
- **Documentation (`documentation/`):** Shared source of truth for project context, roadmap, and session history.

## Planned Technology Stack

### Frontend (Installed)
- React 19
- TypeScript
- Vite 8
- Tailwind CSS v4 (`@tailwindcss/vite`)
- React Router DOM
- Zustand
- Framer Motion
- Lucide React
- `clsx` & `tailwind-merge`

### Backend (Planned — Future Sprints)
- Java Spring Boot
- Spring Security
- REST APIs
- MongoDB
- Redis

### Desktop (Planned — Future Sprints)
- Electron
- SQLite (local offline persistence)

## Repository Structure

```text
stikIn/
├── frontend/          # Web frontend (React + TypeScript + Vite + Tailwind CSS v4)
│   └── src/
│       ├── assets/
│       ├── components/
│       ├── features/
│       ├── hooks/
│       ├── layouts/
│       ├── pages/
│       ├── services/
│       ├── stores/
│       ├── styles/
│       ├── types/
│       └── utils/
├── backend/           # Planned Java Spring Boot API (not initialized yet)
├── desktop/           # Planned Electron + SQLite desktop app (not initialized yet)
├── documentation/
│   ├── PROJECT_CONTEXT.md
│   ├── DEVELOPMENT_ROADMAP.md
│   └── IMPLEMENTATION_LOG.md
├── README.md
└── .gitignore
```

## Getting Started (Frontend)

Prerequisites: Node.js and npm.

```bash
cd frontend
npm install
npm run dev
```

Other available frontend scripts:

```bash
npm run build      # Type-check with tsc -b and build production bundle
npm run lint       # Run ESLint
npm run preview    # Preview the production build locally
```

> **Note:** Backend and desktop setup instructions will be added in later sprints once those applications are initialized.

## Project Identity & Themes

- Minimal **green, black, and white** visual identity.
- Light and dark theme support via `data-theme` CSS custom properties.

## Documentation

See the [`documentation/`](./documentation/) folder for:
- [`PROJECT_CONTEXT.md`](./documentation/PROJECT_CONTEXT.md) — Approved product requirements and technical architecture.
- [`DEVELOPMENT_ROADMAP.md`](./documentation/DEVELOPMENT_ROADMAP.md) — Six-sprint, 30-working-day development schedule and status.
- [`IMPLEMENTATION_LOG.md`](./documentation/IMPLEMENTATION_LOG.md) — Dated implementation history and AI handover record.
