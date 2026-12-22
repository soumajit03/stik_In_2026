# STIK — Project Context & Master Technical Specification

> **Status:** Initialized from verified repository state and Section 19 documentation protocol.  
> **Note:** Sections marked **Pending Specification** must be filled in with approved project requirements before implementing those areas. Do not invent or assume unspecified requirements.

---

## 1. Project Overview and Objectives

- **Project Name:** StikIn (workspace folder: `stikIn/`)
- **Overview:** Cross-platform productivity application bringing tasks, sticky notes, reminders, calendars, analytics, and dual-track gamification into one minimal workspace.
- **Core Objectives:**
  - Responsive productivity web application optimized for desktop and mobile.
  - Installable Windows desktop application using Electron.
  - Shared-account application with cloud synchronization.
  - Minimal green, black, and white visual identity with light and dark themes.

---

## 2. Complete Feature Requirements

*Pending Specification — core features, user flows, and acceptance criteria to be documented here once provided.*

- Core feature areas confirmed:
  - Task management
  - Sticky notes
  - Reminders
  - Calendars
  - Productivity analytics
  - Two separate gamification progression tracks
  - Shared user accounts and cloud synchronization
  - Light and dark theme support
- Detailed user flows, acceptance criteria, and MVP vs. post-MVP scope: *Pending Specification*
- Non-functional requirements (performance, security, accessibility): *TBD*

---

## 3. Architecture (Frontend, Backend, Desktop)

### Frontend (`frontend/`)
- **Verified state:** React 19 + TypeScript + Vite 8 + Tailwind CSS v4 + shadcn/ui (10 standardized components) + React Router + Zustand + ESLint + Prettier + centralized design system & theme foundation + modular **Application Shell and Navigation** + modular **Dashboard Skeleton & Overview** (`features/dashboard/` with typed centralized sample data, 8 focused components, derived overview stats, lightweight CSS weekly productivity chart, Today's Focus, Upcoming Deadlines, Recent Activity, and Quick Actions). Placeholder pages render inside the shared shell for `/tasks`, `/notes`, `/calendar`, `/achievements`, `/analytics`, `/profile`, and `/settings`, plus `NotFoundPage` for unknown routes. Real CRUD/API functionality is deferred to Sprint 2+.
- **Planned architecture:** Responsive web app optimized for desktop and mobile, using React Router, Zustand, Framer Motion, and Lucide React.

### Backend (`backend/`)
- **Verified state:** Empty directory (reserved for future sprints; not initialized yet).
- **Planned architecture:** Java Spring Boot with Spring Security, REST APIs, MongoDB, and Redis.

### Desktop (`desktop/`)
- **Verified state:** Empty directory (reserved for future sprints; not initialized yet).
- **Planned architecture:** Electron wrapper for an installable Windows desktop app with SQLite for local offline persistence.

---

## 4. Technology Stack

### Verified Installed Packages — Frontend (`frontend/package.json`)
| Package | Version | Purpose | Notes |
| --- | --- | --- | --- |
| `react` / `react-dom` | `^19.3.1` | UI library | Installed |
| `vite` | `^8.4.3` (built with `v8.4.4`) | Build tool / dev server | Configured with React + Tailwind + `@/` alias |
| `typescript` | `~6.0.3` | Static typing | Configured via `tsconfig*.json` with `@/*` path alias |
| `tailwindcss` / `@tailwindcss/vite` | `^4.3.5` | Styling | Wired into `vite.config.ts` and `src/index.css` |
| `tw-animate-css` | `^1.5.0` | shadcn/ui animations | Imported in `src/index.css` |
| `class-variance-authority` | `^0.7.1` | Component variants | Used by shadcn/ui components |
| `@radix-ui/react-*` | `avatar ^1.3.5`, `dialog ^1.3.6`, `dropdown-menu ^2.3.1`, `separator ^1.2.4`, `slot ^1.5.4`, `tooltip ^1.5.1` | Accessible UI primitives | Backing shadcn/ui components |
| `react-router-dom` | `^7.18.8` | Client-side routing | Configured via `src/router.tsx` and `src/main.tsx` |
| `zustand` | `^5.1.0` | Client state management | Minimal `useAppStore` (`theme`, `sidebarOpen`) wired to `App.tsx` |
| `framer-motion` | `^15.0.3` | Animations | Installed, ready for future transitions |
| `lucide-react` | `^1.94.0` | Icons | Used in `src/App.tsx` and UI components |
| `clsx` | `^2.1.1` | Conditional class names | Used in `src/utils/cn.ts` |
| `tailwind-merge` | `^3.7.3` | Tailwind class deduplication | Used in `src/utils/cn.ts` |
| `eslint` / `typescript-eslint` / `eslint-config-prettier` | `^10.17.0` / `^8.75.0` / `^10.2.0` | Linting | Configured via `eslint.config.js` (no Prettier conflicts) |
| `prettier` | `^3.10.3` | Code formatting | Configured via `.prettierrc` and `.prettierignore` |

### Confirmed Future Stack Decisions
- **Backend runtime & framework:** Java Spring Boot with Spring Security & REST APIs (future sprints)
- **Cloud database & cache:** MongoDB and Redis (future sprints)
- **Desktop framework & local DB:** Electron with SQLite (future sprints)
- **Testing frameworks (unit / integration / E2E):** *Pending Specification*
- **CI/CD & deployment:** *Pending Specification*

---

## 5. Folder Structure

### Verified Current Structure
```text
stikIn/
├── .git/                        # Initialized on Sprint 1 — Day 1 (no commits yet)
├── .gitignore
├── README.md
├── backend/                     # Empty — planned Java Spring Boot API
├── desktop/                     # Empty — planned Electron + SQLite desktop app
├── documentation/
│   ├── PROJECT_CONTEXT.md       # This file (master requirements & architecture)
│   ├── DEVELOPMENT_ROADMAP.md   # 6-sprint, 30-working-day plan & status tracking
│   └── IMPLEMENTATION_LOG.md    # Session history & AI handover log
└── frontend/
    ├── .gitignore
    ├── .prettierignore
    ├── .prettierrc
    ├── components.json          # shadcn/ui config (new-york, aliases -> @/)
    ├── eslint.config.js         # ESLint + eslint-config-prettier
    ├── index.html               # Title: "StikIn — Your Productivity Space"
    ├── package.json
    ├── package-lock.json
    ├── public/
    │   ├── favicon.svg
    │   └── icons.svg
    ├── src/
    │   ├── assets/
    │   ├── components/
    │   │   ├── common/
    │   │   │   └── ThemeToggle.tsx  # Reusable Lucide theme toggle with Tooltip
    │   │   ├── navigation/
    │   │   │   ├── AppHeader.tsx    # Route-aware header (section title, Search/Bell placeholders, ThemeToggle)
    │   │   │   ├── MobileNavigation.tsx # shadcn Sheet drawer for < lg viewports
    │   │   │   ├── Sidebar.tsx      # Persistent desktop sidebar (lg+)
    │   │   │   ├── SidebarContent.tsx # Shared logo, nav, settings & profile markup
    │   │   │   ├── SidebarItem.tsx  # NavLink with route-derived active state
    │   │   │   └── UserProfileCard.tsx # Static profile card linking to /profile
    │   │   └── ui/                  # 10 standardized shadcn/ui components
    │   ├── config/
    │   │   └── navigation.ts        # Single source of truth for routes, nav labels & icons
    │   ├── features/
    │   │   └── dashboard/
    │   │       ├── components/      # 8 modular dashboard overview components
    │   │       ├── data/
    │   │       │   └── dashboardMockData.ts # Single sample-data source & stat helpers
    │   │       └── types/
    │   │           └── dashboard.ts # Dashboard TypeScript interfaces
    │   ├── hooks/                   # Created (empty)
    │   ├── layouts/
    │   │   └── AppLayout.tsx        # Shared shell (Sidebar, MobileNavigation, AppHeader, Outlet)
    │   ├── pages/
    │   │   ├── DashboardPage.tsx    # Preserved StikIn dashboard layout preview
    │   │   ├── NotFoundPage.tsx     # 404 page inside AppLayout
    │   │   └── RoutePlaceholder.tsx # Clean in-shell placeholder card for upcoming sections
    │   ├── services/                # Created (empty)
    │   ├── stores/
    │   │   └── useAppStore.ts       # Minimal global theme & sidebar UI state
    │   ├── styles/
    │   │   ├── theme.css            # Light & dark semantic theme definitions
    │   │   └── tokens.css           # Brand palette, typography, spacing, radii & semantic mappings
    │   ├── types/                   # Created (empty)
    │   ├── utils/
    │   │   └── cn.ts                # clsx + tailwind-merge helper
    │   ├── App.css                  # Legacy Vite stylesheet (currently unused)
    │   ├── App.tsx                  # Minimal theme-sync wrapper rendering AppLayout
    │   ├── index.css                # Tailwind CSS v4 + design system entry
    │   ├── main.tsx                 # TooltipProvider + RouterProvider entry
    │   └── router.tsx               # Nested React Router config under AppLayout
    ├── tsconfig.app.json        # Includes @/* path alias
    ├── tsconfig.json            # Includes @/* path alias
    ├── tsconfig.node.json
    └── vite.config.ts           # React + @tailwindcss/vite + @ alias
```

> **Note:** Git repository is initialized in `stikIn/` with no commits made yet.

---

## 6. UI/UX and Branding Guidelines

- **Visual Identity:** Minimal **green, black, and white** palette with **light and dark themes**, restrained radii/shadows, subtle 1px borders, and consistent spacing.
- **Design System Architecture:**
  - `frontend/src/styles/tokens.css` — brand palette reference (`@theme`), Tailwind v4 semantic mappings (`@theme inline`), border radii (`--ds-radius-xs`..`xl`), border width, responsive spacing scale (`--space-page-x`, `--space-page-y`, `--space-card`, `--space-section-gap`, `--space-grid-gap`), control heights (`32px`/`40px`/`44px`), icon sizes (`14px`–`20px`), responsive typography scale (`--text-page-title`..`--text-meta`), and `.type-*` utility classes.
  - `frontend/src/styles/theme.css` — identical semantic token names across light and dark themes (`--bg`, `--surface`, `--surface-secondary`, `--text`, `--muted`, `--border`, `--input`, `--ring`, `--primary`, `--primary-hover`, `--primary-foreground`, `--primary-subtle`, `--destructive`, `--success`, `--warning`, and restrained shadow tokens).
  - `frontend/index.html` — loads `Inter` (400/500/600/700) from Google Fonts with local sans fallback, plus inline pre-paint script setting `data-theme` from `stikin-theme` (with legacy `stik-theme` migration) before React mounts.
  - `frontend/src/components/common/ThemeToggle.tsx` — reusable Lucide sun/moon toggle wired to `useAppStore` with accessible `aria-label`, `aria-pressed`, optional `showLabel`, and `Tooltip`.
- **Verified CSS Tokens:**
  - Brand reference palette (`@theme`): `--color-brand: #22c55e`, `--color-brand-dark: #16a34a`, `--color-brand-deep: #14532d`, `--color-black: #090909`, `--color-dark-surface: #141414`, `--color-white: #ffffff`, `--color-light-background: #f8faf9`, `--color-text-secondary: #888888`, `--color-border-light: #e5e7eb`, `--color-border-dark: #292929`
  - Primary font family: `Inter` (`'Inter', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif`)
  - Light theme (eye-friendly off-white preserved per user preference): `--bg: #eef2ef`, `--surface: #f7f8f6`, `--surface-secondary: #e5ebe6`, `--text: #1a1f1c`, `--muted: #5c6660`, `--border: #d5ddd7`, `--primary-foreground: #052e16`, `--destructive: #b91c1c`, `--success: #166534`, `--warning: #92400e`
  - Dark theme (`:root[data-theme="dark"]`): `--bg: #090909`, `--surface: #141414`, `--surface-secondary: #1c1c1c`, `--text: #f5f5f5`, `--muted: #888888`, `--border: #292929`, `--primary: #22c55e`, `--primary-foreground: #052e16`, `--destructive: #f87171`, `--destructive-foreground: #450a0a`, `--success: #22c55e`, `--warning: #eab308`
  - shadcn semantic variables mapped in `@theme inline` (`--color-muted` maps to `--surface-secondary` while `--color-muted-foreground` maps to `--muted`).
- **Naming consistency note:** Standardized visible branding to **StikIn** and migrated theme `localStorage` key from `stik-theme` to `stikin-theme` (with legacy fallback/cleanup in both `index.html` pre-paint script and `useAppStore.ts`).
- Detailed page/shell specs, logo assets, and motion rules: *Pending Specification*.

---

## 7. Database and Synchronization Architecture

- **Cloud database:** MongoDB (planned for Spring Boot backend)
- **Caching / ephemeral state:** Redis (planned for Spring Boot backend)
- **Desktop local persistence:** SQLite (planned for Electron app)
- **Synchronization:** Shared-account cloud sync across web and desktop.
- Detailed schemas, sync protocol, conflict-resolution strategy, migrations, and data retention rules: *Pending Specification*.

---

## 8. Authentication Requirements

- **Backend security framework:** Spring Security (planned for Spring Boot backend)
- **Account model:** Shared account across web and desktop clients.
- Detailed sign-up/login flows, token strategy, OAuth/SSO providers, guest/offline access, password recovery, and authorization rules: *Pending Specification*.

---

## 9. Gamification and Trophy-System Requirements

- **Core requirement:** Two separate gamification progression tracks.
- Detailed points/XP, streaks, levels, badges/trophies, unlock criteria, anti-cheat/validation rules, and notification behavior: *Pending Specification*.

---

## 10. Offline-First Requirements

*Pending Specification — offline read/write capabilities, local cache/queue storage, optimistic UI rules, background sync triggers, reconnection behavior, and conflict handling to be documented here.*

---

## 11. Future Features

*Pending Specification — post-MVP ideas, roadmap backlog, and planned extensions to be documented here.*

---

## 12. Development Rules and AI Handover Protocol

Every AI assistant working on STIK must treat `documentation/` as the shared source of truth:

- `PROJECT_CONTEXT.md` — Master product requirements and architecture.
- `DEVELOPMENT_ROADMAP.md` — Planned six-sprint, 30-working-day sequence and status.
- `IMPLEMENTATION_LOG.md` — Actual development history and current progress.

### Mandatory Handover Steps
1. Before starting development, read `PROJECT_CONTEXT.md` to understand the product and its requirements.
2. Read `DEVELOPMENT_ROADMAP.md` to identify the current sprint, day, and pending objectives.
3. Read `IMPLEMENTATION_LOG.md` to understand what has already been implemented, what has changed, and what remains unfinished.
4. Inspect the actual repository and compare it with the documentation. Do not assume documented work exists without verification when repository access is available.
5. Continue from the actual implementation state. Never repeat completed tasks unnecessarily.
6. After completing a meaningful development task, update the relevant documentation.
7. Record important technical decisions, package changes, bugs, and their solutions.
8. Update roadmap status only after verifying and testing the corresponding deliverables.
9. Before ending a development session, update `IMPLEMENTATION_LOG.md` with the exact next task.
10. If repository or documentation files are inaccessible, request the latest relevant context rather than inventing project progress.

### Source of Truth and Conflict Resolution
Priority order:
1. `PROJECT_CONTEXT.md` — Approved product requirements and architecture.
2. `DEVELOPMENT_ROADMAP.md` — Planned implementation sequence and schedule.
3. `IMPLEMENTATION_LOG.md` — Actual development history and current progress.
4. Existing source code — Actual implementation state.

If documentation conflicts with actual code, investigate and report the discrepancy instead of silently assuming either is correct. Document any new requirement changes and their reasoning here.

### Final Handover Requirement
At the end of every development session, report:
- What was completed.
- Which files were changed.
- What was tested.
- Any remaining errors or limitations.
- Which sprint and development day are currently active.
- The exact next task.

---

## 13. Change Log (Major Spec / Architecture Decisions)

| Date | Change | Reasoning |
| --- | --- | --- |
| 2026-12-21 | Initialized `documentation/` structure per Section 19 protocol. | Establish permanent cross-session continuity before starting feature development. |
| 2026-12-21 | Sprint 1 — Day 1: Recorded confirmed architecture (Java Spring Boot + Spring Security + MongoDB + Redis backend, Electron + SQLite desktop, dual-track gamification, green/black/white light+dark identity) and reconciled frontend docs with actual repository state. | Align `PROJECT_CONTEXT.md` with verified code and approved Sprint 1 Day 1 architectural requirements. |
| 2026-12-21 | Sprint 1 — Day 2: Configured shadcn/ui (`components.json`, Radix primitives, CVA, `tw-animate-css`, 10 UI components), `@/` path alias, modular React Router, minimal Zustand `useAppStore`, ESLint + Prettier integration, and preserved soft off-white light theme tokens alongside Day 2 brand reference tokens. | Establish a stable, maintainable frontend stack ready for Day 3 design system & theme foundation without breaking user comfort preferences. |
| 2026-12-21 | Sprint 1 — Day 3: Modularized design tokens (`src/styles/tokens.css`) and light/dark theme definitions (`src/styles/theme.css`), added `Inter` font loading + pre-paint theme script in `index.html`, created reusable `ThemeToggle`, standardized all 10 shadcn/ui components onto semantic tokens (with `success`/`warning` Badge variants and mobile-safe Dialog/Sheet sizing), and migrated `App.tsx` off hardcoded colors. | Establish a single-source-of-truth, theme-flash-free design system ready for Day 4 shell and navigation while preserving eye-friendly off-white light mode and existing dashboard structure. |
| 2026-12-22 | Sprint 1 — Day 4: Implemented shared `AppLayout`, centralized `src/config/navigation.ts`, modular `Sidebar` (`lg+`), `Sheet`-based `MobileNavigation` (`< lg`), `SidebarContent`, `SidebarItem`, `UserProfileCard`, `AppHeader`, `DashboardPage`, `RoutePlaceholder`, and `NotFoundPage` with nested React Router routes for `/`, `/dashboard`, `/tasks`, `/notes`, `/calendar`, `/achievements`, `/analytics`, `/profile`, `/settings`, and `*`. | Deliver a consistent, responsive, accessible application shell with zero duplicated navigation data and preserved dashboard styling, ready for Day 5. |
| 2026-12-22 | Sprint 1 — Day 5: Built modular `src/features/dashboard/` overview (types, centralized `MOCK_TASKS` + `computeDashboardStats`, `WelcomeSection`, `QuickActions`, `StatsGrid`, `StatCard`, `TodaysFocus`, `UpcomingDeadlines`, lightweight CSS `ProductivityOverview`, `RecentActivity`) with zero new dependencies and semantic tokens only. | Complete Sprint 1 with an API-ready dashboard skeleton that avoids fake CRUD and stays light, fast, and responsive. |
| 2026-12-22 | Sprint 1 QA: Adjusted light semantic tones (`--success: #166534`, `--warning: #92400e`, `--destructive: #b91c1c`) and dark `--destructive: #f87171` plus `text-success dark:text-primary` on tinted green text so every blended 12%-tint badge/nav pair passes WCAG AA (`>= 4.99:1`). | Fix real blended-alpha WCAG AA contrast failures uncovered during Sprint 1 QA without changing `#22C55E` brand fill or overall theme direction. |
