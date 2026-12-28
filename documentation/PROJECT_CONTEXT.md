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
  - Task management (including smart priority-dependent recurring tasks: `Low`/`Easy`/`Medium` expire into `Missed` history and advance; `High`/`Critical` carry forward and remind until completed without duplicating active tasks)
  - Task metadata:
    - **Priority levels (4 built-in):** `Low`, `Medium`, `High`, `Critical` (with legacy `'easy'` preserved for backwards compatibility and miss-on-expiry recurrence behavior)
    - **Built-in categories (4):** `Personal` (default), `Study`, `Health`, `Work` (legacy category values preserved; custom category management planned via Settings in a future phase)
    - **Multiple tags per task:** `tags?: string[]` architecture, display (Dashboard, My Tasks, Details, Calendar), search, filters, and persistence across edits/refresh/recurrence are retained. As of 2026-12-23, the Tags input and preset buttons were removed from `TaskFormDialog` to keep task creation compact; omitting `tags` on submit preserves existing task tags untouched.
    - **Create Task date/time defaults:** New tasks automatically default missing `dueDate` and `dueTime` to the user's current local date (`YYYY-MM-DD`) and local time (`toLocalTime24`, fallback evaluated at submit time if cleared). Calendar creation preserves the selected calendar date as `defaultDueDate`. Editing existing tasks never replaces missing dates or times.
    - **Task lifecycle statuses:** `Pending`, `Completed`, `Missed` (recurring expiry history), and derived `Overdue` (computed from due date + completion state, never stored as an unrelated permanent status)
  - Sticky notes (see **Section 2A. Sticky Notes Functional & Layout Specification** below for the approved section order, shared task synchronization, numbered-list editor rules, and deferred desktop shortcut)
  - Reminders
  - Calendars
  - Productivity analytics
  - Two separate gamification progression tracks
  - Shared user accounts and cloud synchronization
  - Light and dark theme support
- Detailed user flows, acceptance criteria, and MVP vs. post-MVP scope: *Pending Specification*
- Non-functional requirements (performance, security, accessibility): *TBD*

### 2A. Approved Sticky Notes Functional & Layout Specification

> **Status:** Approved and **completed** on `/notes` (**Sprint 3 — Days 11–15 completed 2026-12-25**). Exact 2-section layout, shared `taskService` sync, structured `noteBlocks.ts` numbered-list editor, interactive Note Canvas (drag/reposition, independent resize, 6-color palette, pin/unpin), lightweight groups (`General` default + custom groups), decoupled search/filtering (`noteSearchService.ts`), versioned `stikin-notes-v1` v2 local persistence, per-note reminders & scheduling (`noteReminders.ts`, `notificationAdapter.ts`, global `NoteReminderHost`), mobile/tablet UX polish, WCAG 2.2 AA accessibility hardening, and route-level code splitting are live; Windows Electron global shortcut remains deferred.

#### Exact Section Order *(updated 2026-12-23)*
The main Sticky Notes experience (`/notes`) renders these two sections in this **exact top-to-bottom order** (no separate "Today's Sticky Note" section above Daily Active Tasks):

1. **A. Daily Active Tasks**
   - Display active tasks due on the **current local calendar date** only (strictly exclude tomorrow's and yesterday's tasks; no UTC date drift).
   - Consume the **existing shared `taskService`** as the single source of truth — **never** duplicate task records or maintain a separate task copy.
   - Every task provides a working completion checkbox allowing users to **complete and reopen** tasks directly from Sticky Notes.
   - Completion/reopen changes synchronize **immediately** with **My Tasks**, **Dashboard**, and **Calendar**.
   - Clearly distinguish completed and pending tasks visually and accessibly.

2. **B. My Notes** *(immediately BELOW Daily Active Tasks — unified expandable/collapsible accordion)*
   - Expandable and collapsible accordion card (collapsed by default to stay compact; shows note count & preview when collapsed).
   - Contains **all independent sticky notes** inside the interactive **`NoteCanvas`** (reusing `noteService.ts` / `NoteStorageAdapter`, with Create, Edit, Delete confirmation, empty state, **drag & reposition**, **independent width/height resize**, **6-color muted theme-aware palette**, **pin/unpin prioritization**, **Arrange** reset, **lightweight groups** with safe deletion into `General`, **debounced search + color/pin/group filtering**, and **per-note reminders & scheduling** — creating a note auto-expands `My Notes`).
   - Also contains the structured **Quick pad** writing area with ordinary paragraphs, **numbered-list editor**, and **automatic saving**.
   - Preserves all notes and writing-pad content across collapsing, reopening, and refreshes.

#### Numbered-List Editor Requirements (`My Notes`)
- Includes a **numbered-list toolbar button** that activates numbered-list mode.
- Pressing **Enter** inside a numbered item automatically creates the next numbered paragraph.
- Pressing **Enter twice** exits numbered-list mode back to ordinary paragraph editing.
- Pressing **Backspace** on an empty numbered paragraph exits numbered-list mode.
- List numbering updates accurately when items are edited, inserted, or removed.
- Preserves ordinary paragraph editing alongside numbered lists.
- **Editor architecture:** Do **not** model the entire note as one unstructured plain-text string if that prevents reliable list editing — use a maintainable, structured block/list editor architecture extensible for future rich-text features.

#### Persistence & Synchronization
- Each sticky note has an independent identity, content, metadata, group assignment, and canvas layout persisted in a single versioned `localStorage` envelope (`stikin-notes-v1`, `schemaVersion: 2`) with automatic migration from legacy bare v1 arrays and partial-corruption sanitization (zero second note store).
- `Daily Active Tasks` store/render **references** to existing `taskService` records — zero duplicated task data.
- Storage remains modular behind `NoteStorageAdapter` so a future **Spring Boot REST API** and cloud synchronization can swap in seamlessly.
- Preserve offline-first readiness for the future Electron desktop application (local SQLite persistence + sync queue).

#### Deferred Windows Desktop Global Shortcut (Future Feature — NOT Sprint 3)
- After the **Electron** Windows desktop application is built, implement a configurable global keyboard shortcut that quickly creates a new note under **Today's Sticky Note**.
- **Do NOT** implement this global shortcut in the browser version.
- **Do NOT** add Electron or desktop dependencies during Sprint 3.

---

## 3. Architecture (Frontend, Backend, Desktop)

### Frontend (`frontend/`)
- **Verified state:** React 19 + TypeScript + Vite 8 + Tailwind CSS v4 + shadcn/ui (10 standardized components + custom `CustomSelect`, `DatePicker`, `TimePicker`) + React Router + Zustand + ESLint + Prettier + centralized design system & theme foundation + modular **Application Shell and Navigation** + functional **Dashboard Overview** + full **My Tasks** CRUD, smart priority-dependent recurring tasks, `Low`/`Medium`/`High`/`Critical` priorities, multi-tag support, and **Day 9** decoupled search/filtering/sorting/grouping + functional **Calendar View** (`/calendar` with Month, Week, and Day agenda views) + **Sprint 3 Day 11 Sticky Notes** (`/notes` with CRUD, confirmation dialog, responsive card/grid board, and modular `noteService.ts` / `NoteStorageAdapter`). Placeholder pages remain for `/achievements`, `/profile`, and `/settings`, plus `NotFoundPage` for unknown routes.
- **Planned architecture:** Responsive web app optimized for desktop and mobile, using React Router, Zustand, Framer Motion, and Lucide React.
- **Modular search service (implemented local adapter, backend-ready):** The frontend search UI communicates exclusively through the decoupled `services/taskSearchService.ts` contract (`SyncSearchAdapter` / `AsyncSearchAdapter`). Currently, search, multi-facet filtering, sorting, and grouping run locally against immutable snapshots from `taskService`; in the backend integration phase, the adapter will call Spring Boot REST search endpoints backed by **Elasticsearch** for tasks and sticky notes without rewriting UI components.

### Backend (`backend/`)
- **Verified state (Sprint 4 COMPLETED — Days 16–20, 2026-12-27):** Spring Boot `3.5.16` (Java `21.0.13.1` LTS, Apache Maven `3.10.0`) REST API, MongoDB persistence (`9.0.2`), Spring Security authentication, ownership-scoped Task/Note/Group/QuickPad APIs, and Profile endpoints under `com.stikin.backend`.
  - **Build & dependencies (`backend/pom.xml`):** Strictly minimal — `spring-boot-starter-web`, `spring-boot-starter-validation`, `spring-boot-starter-data-mongodb`, `spring-boot-starter-security`, `spring-boot-starter-test` (test), and `spring-security-test` (test). Redis and Elasticsearch are **not** added yet.
  - **Package layout:** `config` (`AppProperties`, `SecurityProperties`, `WebConfig` lowercase enum query converters, `MongoConfig`), `common` (`ApiResponse`, `ApiError`, `ResourceNotFoundException`, `ConflictException`, `GlobalExceptionHandler` with `400`/`401`/`403`/`404`/`409`/`503`/`500`, `HealthController`), `auth` (`AuthController`, `AuthService`, DTOs), `security` (incl. `ActiveUserCheckFilter` enforcing immediate revocation of disabled/deleted accounts across all protected routes), `users` (`UserDocument`, `AccountStatus`, `UserRepository`, `ProfileController`, `ProfileService`, DTOs), `tasks` (`TaskController`, `TaskService`, DTOs matching `TaskRecord`), and `notes` (`NoteController`, `NoteService`, `NoteGroupController`, `NoteGroupService`, `QuickPadController`, `QuickPadService`, DTOs matching `StickyNoteRecord`/`NoteGroup`/`MyNotesDocument`).
  - **Implemented REST APIs:**
    - Health: `GET /api/health` (public)
    - Auth: `GET /api/auth/csrf`, `POST /api/auth/{register,login,logout}`, `GET /api/auth/me`
    - Profile: `GET /api/profile`, `PUT /api/profile` (display name only; email, ID, status, and passwordHash immutable)
    - Tasks: `POST /api/tasks`, `GET /api/tasks` (filters: `completed`, `missed`, `dueDate`, `category`, `priority`, `recurrenceSeriesId`), `GET/PUT/DELETE /api/tasks/{id}`
    - Notes: `POST /api/notes`, `GET /api/notes` (filters: `groupId`, `pinned`, `color`, pinned-first sort), `GET/PUT/DELETE /api/notes/{id}`
    - Note Groups: `GET/POST /api/notes/groups`, `PUT/DELETE /api/notes/groups/{groupKey}` (default `General` protected; safe delete reassigns notes to `general` without data loss)
    - QuickPad: `GET/PUT /api/notes/quick-pad` (independent structured `paragraph`/`numbered` blocks with ID uniqueness validation)
  - **Authentication & session model:** BCrypt password hashing (`cost=12` default), normalized lowercase emails, server-side `HttpOnly` `STIKIN_SESSION` cookies, revocable MongoDB-backed `STIKIN_REMEMBER_ME` (`remember_me_tokens` TTL collection), SPA double-submit cookie CSRF (`XSRF-TOKEN` → `X-XSRF-TOKEN`), real-time active-account check (`ActiveUserCheckFilter`), and explicit-origin credentialed CORS (wildcards rejected).
  - **Ownership policy:** Every profile, task, note, group, and QuickPad operation derives `userId` solely from `@AuthenticationPrincipal StikInUserPrincipal` (never trusting client-supplied `userId`). Missing or cross-user records return `404 Not Found`.
- **Planned architecture:** Next milestones (Sprint 5+) cover frontend API integration, email verification, offline sync engine, Redis, **Elasticsearch**, and Electron desktop.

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
- **Search engine:** **Elasticsearch** (planned backend integration phase — task and sticky-note search, indexing, filtering, and advanced queries behind a modular frontend search service; NOT installed during Sprint 2 Day 8)
- **Desktop framework & local DB:** Electron with SQLite (future sprints)
- **Testing frameworks (unit / integration / E2E):** *Pending Specification*
- **CI/CD & deployment:** *Pending Specification*

---

## 5. Folder Structure

### Verified Current Structure
```text
stikIn/
├── .git/                        # main branch (Sprints 1–3 committed; Sprint 4 awaiting checkpoint)
├── .gitignore
├── README.md
├── backend/                     # Spring Boot 3.5.16 / Java 21 / Maven REST API (Sprint 4 complete)
│   ├── .env.example             # Safe environment variable template (no real secrets)
│   ├── README.md                # Backend setup, auth/CSRF, endpoints, and test guide
│   ├── pom.xml                  # Web, Validation, Data MongoDB, Security, Test starters
│   └── src/
│       ├── main/
│       │   ├── java/com/stikin/backend/
│       │   │   ├── StikInBackendApplication.java
│       │   │   ├── auth/        # AuthController, AuthService, EmailAlreadyExistsException, dto/
│       │   │   ├── common/      # ApiResponse, ApiError, HealthController, GlobalExceptionHandler, exceptions
│       │   │   ├── config/      # AppProperties, SecurityProperties, MongoConfig, WebConfig
│       │   │   ├── notes/       # Note*, NoteGroup*, QuickPad* docs/repos/services/controllers, dto/
│       │   │   ├── security/    # SecurityConfig, ActiveUserCheckFilter, Remember-Me, CSRF, error handlers
│       │   │   ├── tasks/       # TaskDocument, TaskRepository, TaskService, TaskController, enums, dto/
│       │   │   └── users/       # UserDocument, UserRepository, AccountStatus, ProfileService/Controller, dto/
│       │   └── resources/
│       │       ├── application.yml
│       │       ├── application-local.yml
│       │       └── application-prod.yml
│       └── test/
│           ├── java/com/stikin/backend/
│           │   ├── StikInBackendApplicationTests.java
│           │   ├── api/         # ProfileApiIntegrationTest, TaskAndNoteApiIntegrationTest
│           │   ├── auth/        # AuthIntegrationTest
│           │   ├── common/      # DomainValidationAndSerializationTest, HealthControllerTest
│           │   ├── config/      # MongoConfigTest
│           │   ├── persistence/ # MongoRepositoryIntegrationTest
│           │   └── security/    # SecurityConfigTest
│           └── resources/
│               └── application-test.yml
├── desktop/                     # Empty — planned Electron + SQLite desktop app
├── documentation/
│   ├── PROJECT_CONTEXT.md       # This file (master requirements & architecture)
│   ├── DEVELOPMENT_ROADMAP.md   # 6-sprint, 30-working-day plan & status tracking
│   └── IMPLEMENTATION_LOG.md    # Session history & AI handover log
└── frontend/                    # React 19 + TypeScript + Vite 8 + Tailwind CSS v4 (Sprints 1–3 complete)
    ├── .gitignore
    ├── .prettierignore
    ├── .prettierrc
    ├── components.json          # shadcn/ui config (new-york, aliases -> @/)
    ├── eslint.config.js         # ESLint + eslint-config-prettier
    ├── index.html               # Title: "StikIn — Your Productivity Space" + pre-paint theme script
    ├── package.json
    ├── package-lock.json
    ├── public/
    │   ├── apple-touch-icon.png
    │   ├── favicon.ico
    │   ├── favicon.svg          # Master vector StikIn logo
    │   ├── icons.svg
    │   ├── icons/               # icon-{16,32,48,64,128,192,256,512}x*.png
    │   └── site.webmanifest
    ├── src/
    │   ├── assets/
    │   ├── components/
    │   │   ├── common/          # ThemeToggle, shared UI helpers
    │   │   ├── navigation/      # AppHeader, MobileNavigation, Sidebar*, UserProfileCard
    │   │   └── ui/              # shadcn/ui primitives + CustomSelect, DatePicker, TimePicker
    │   ├── config/              # navigation.ts, routePages.tsx (lazy routes)
    │   ├── features/
    │   │   ├── calendar/        # components/, utils/ (Month/Week/Day views, local date helpers)
    │   │   ├── dashboard/       # components/, data/, types/ (overview, stats, mock data)
    │   │   ├── notes/           # components/, data/, types/, utils/ (canvas, groups, blocks, reminders)
    │   │   └── tasks/           # components/, data/ (CRUD dialogs, toolbar, metadata)
    │   ├── hooks/               # useDashboardData, useDebouncedValue, etc.
    │   ├── layouts/             # AppLayout.tsx
    │   ├── pages/               # DashboardPage, TasksPage, NotesPage, CalendarPage, ActivityPage, AnalyticsPage, RoutePlaceholder, NotFoundPage
    │   ├── services/            # taskService, taskSelectors, taskSearchService, recurrenceEngine, noteService, noteSearchService, myNotesService, notificationAdapter, dashboardService
    │   ├── stores/              # useAppStore.ts (theme, sidebarOpen)
    │   ├── styles/              # theme.css, tokens.css
    │   ├── types/
    │   ├── utils/               # cn.ts
    │   ├── App.css              # Legacy Vite stylesheet (unused)
    │   ├── App.tsx
    │   ├── index.css
    │   ├── main.tsx
    │   └── router.tsx
    ├── tsconfig.app.json        # Includes @/* path alias
    ├── tsconfig.json            # Includes @/* path alias
    ├── tsconfig.node.json
    └── vite.config.ts           # React + @tailwindcss/vite + @ alias
```

> **Note:** Sprints 1–3 are committed on `main` (`9415a23`). Sprint 4 (`backend/` and doc updates) is complete and awaiting approval for its GitHub checkpoint.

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
  - Light theme (soft warm grey & muted sage, eye-friendly): `--bg: #eef1ed`, `--sidebar: #e7ebe5`, `--surface: #f4f6f2`, `--surface-secondary: #e4eae1`, `--text: #202820`, `--muted: #535e54`, `--border: #d5ddd3`, `--input: #d5ddd3`, `--primary: #22c55e`, `--primary-hover: #16a34a`, `--primary-foreground: #052e16`, `--destructive: #b91c1c`, `--success: #166534`, `--warning: #92400e`
  - Dark theme (`:root[data-theme="dark"]`): `--bg: #090909`, `--sidebar: #141414`, `--surface: #141414`, `--surface-secondary: #1c1c1c`, `--text: #f5f5f5`, `--muted: #888888`, `--border: #292929`, `--primary: #22c55e`, `--primary-foreground: #052e16`, `--destructive: #f87171`, `--destructive-foreground: #450a0a`, `--success: #22c55e`, `--warning: #eab308`
  - shadcn semantic variables mapped in `@theme inline` (`--color-muted` maps to `--surface-secondary` while `--color-muted-foreground` maps to `--muted`).
- **Official Brand Logo & Assets:**
  - Approved mark: black rounded-square squircle (`#070807`–`#111311`, `#252925` border) with a counter-clockwise tilted green sticky note (`-11°`, `#119C44`–`#22D361`), lower-left folded corner with deep-green shadow (`#0A5C28`), and a bold white checkmark extending slightly past the top-right edge.
  - Master vector SVG: `frontend/public/favicon.svg` (`512×512` viewBox).
  - Generated PNG icon matrix (transparent outside squircle): `frontend/public/icons/icon-{16,32,48,64,128,192,256,512}x*.png`.
  - Additional web/PWA icons: `frontend/public/favicon.ico` (`16×16`/`32×32`/`48×48` PNG-in-ICO), `frontend/public/apple-touch-icon.png` (`180×180`), and `frontend/public/site.webmanifest`.
  - UI usage: `frontend/src/components/navigation/SidebarContent.tsx` renders `/favicon.svg` beside the `StikIn.` wordmark (reused across desktop Sidebar and mobile navigation drawer).
- **Naming consistency note:** Standardized visible branding to **StikIn** and migrated theme `localStorage` key from `stik-theme` to `stikin-theme` (with legacy fallback/cleanup in both `index.html` pre-paint script and `useAppStore.ts`).
- Detailed page/shell specs, logo assets, and motion rules: *Pending Specification*.

---

## 7. Database and Synchronization Architecture

- **Cloud database:** MongoDB (planned for Spring Boot backend)
- **Search & indexing engine:** **Elasticsearch** (planned for Spring Boot backend integration phase)
  - *Rationale:* Provide fast, relevance-ranked, typo-tolerant, and advanced query capabilities across tasks and sticky notes as data grows.
  - *Scope:* Task and sticky-note indexing, full-text search, multi-facet filtering (priority, category, tags, status, dates), and advanced query composition.
  - *Decoupled frontend boundary:* The React frontend search UI must communicate through a modular search service layer (local/mock implementation during frontend-only sprints; REST API adapter to Spring Boot + Elasticsearch during backend integration).
  - *Current phase note:* Elasticsearch is **not** installed and no backend search infrastructure is introduced during Sprint 2 — Day 8.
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

- **Windows Desktop Global Quick-Note Shortcut (Deferred until Electron Sprint):** Configurable global keyboard shortcut to quickly create a new note under **Today's Sticky Note** (not implemented in browser/Sprint 3; zero Electron dependencies during Sprint 3).
- **Custom Category & Tag Management in Settings:** Deferred to a future Settings phase.
- **Drag-and-Drop Calendar Rescheduling:** Deferred beyond Sprint 2.
- *Additional post-MVP ideas and backlog items: Pending Specification.*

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
| 2026-12-22 | Pre-Sprint 2 UI Refinement: Softened light theme to warm grey & muted sage (`#eef1ed` bg, `#e7ebe5` `--sidebar` token, `#f4f6f2` surface, `#e4eae1` secondary, `#202820` text, `#535e54` muted) preserving dark theme; converted desktop shell (`lg+`) to a one-screen `100dvh` desktop workspace keeping natural vertical scrolling on tablet/mobile. | Eliminate harsh white glare on extended use and deliver a true single-screen desktop workspace across `1024×768`–`1920×1080` while maintaining WCAG AA contrast (`>= 4.88:1`). |
| 2026-12-22 | Pre-Sprint 2 Refinement (Dashboard/Sidebar Split): Moved `Productivity Overview` to dedicated `/analytics` page (`AnalyticsPage.tsx`), removed `Activity` button/dropdown (`ActivityDropdown.tsx`) and permanent `Recent Activity` card from Dashboard, created dedicated `/activity` page (`ActivityPage.tsx`) reusing `RecentActivity` + `MOCK_RECENT_ACTIVITY`, and updated sidebar order to `Dashboard`, `My Tasks`, `Activity`, `Sticky Notes`, `Calendar`, `Analytics`, `Achievements`, `Profile`, `Settings`. | Keep the Dashboard focused on immediate action (Welcome, Quick Actions, Stats, Today's Focus, Upcoming Deadlines) while giving Activity and Analytics dedicated pages. |
| 2026-12-22 | Pre-Day 8 Milestone (Smart Recurring Tasks & Missed-Task Management): Approved permanent priority-dependent recurrence architecture — 8 frequencies (`none`, `daily`, `weekly`, `monthly`, `bimonthly`, `quarterly`, `quadrimester`, `yearly`), `TaskPriority` extended to `easy`/`low`/`medium`/`high`/`critical`, `TaskStatus` extended to `completed`/`missed`/`overdue`/`pending`, month-end/leap-year anchor clamping, deterministic occurrence IDs with Web Locks API reconciliation, `Missed History` preservation, and carry-forward reminders for `High`/`Critical` tasks. | Prevent habit-task clutter while ensuring high-priority recurring obligations are never silently missed or duplicated. |
| 2026-12-22 | Official Brand Logo & Favicon Identity: Replaced legacy Vite purple lightning favicon and generic Lucide `StickyNote` sidebar mark with the approved StikIn vector logo (`favicon.svg`), full PNG matrix (`16`–`512px`), `favicon.ico`, `apple-touch-icon.png`, and `site.webmanifest`. | Establish the permanent official StikIn visual identity across web, PWA, and future desktop builds. |
| 2026-12-22 | Sprint 2 — Day 8 (Task Metadata & Future Elasticsearch Decision): Standardized 4 built-in priorities to `Low`, `Medium`, `High`, `Critical` (keeping `'easy'` as legacy alias), added distinct `critical` Badge variant & shared `taskMetadata.ts`, added multiple case-insensitively deduplicated `tags?: string[]` with `TaskTagsInput` and consistent display across Dashboard/My Tasks/Details/recurrence, and approved **Elasticsearch** (behind Spring Boot & a modular frontend search service) for future task/sticky-note search, indexing, filtering, and advanced queries. | Complete Day 8 metadata foundation without overbuilding Settings screens or backend infrastructure, and lock in scalable search architecture ahead of Day 9+ and backend sprints. |
| 2026-12-22 | Sprint 2 — Day 10 (Calendar View): Implemented `/calendar` (`CalendarPage.tsx`) with modular `features/calendar/` (`MonthView`, `WeekView`, `DayAgendaView`, `CalendarTaskChip`, pure local-date `calendarUtils.ts`) and optional `defaultDueDate` prefill in `TaskFormDialog`. Reuses `taskService`, `TaskDetailsDialog`, `DeleteTaskDialog`, and `taskMetadata.ts` with zero new dependencies. | Complete Sprint 2 core productivity loop across Dashboard, My Tasks, Activity, Analytics, and Calendar with full local-calendar accuracy and responsive mobile agenda fallbacks. |
| 2026-12-23 | Sprint 3 — Day 11 (Sticky Notes CRUD & Board): Approved Sprint 3 Sticky Notes roadmap (Days 11–15) and implemented `/notes` (`NotesPage.tsx`) with `features/notes/` (`NoteCard`, `NoteFormDialog`, `DeleteNoteDialog`, starter mock data, types) and decoupled `services/noteService.ts` (`NoteStorageAdapter` contract, `stikin-notes-v1`, self-healing JSON, duplicate-ID guard, cross-tab sync, `useNotes` hook). Appearance/pinning, drag/resize, and organization/search intentionally deferred to Days 12–14. | Establish a clean, backend-ready Sticky Notes foundation while keeping Day 11 focused and modular. |
| 2026-12-23 | Approved Sticky Notes Requirements & Official ClickUp Sprint 3 Alignment (Docs Only): Documented exact section order (**Today's Sticky Note → Daily Active Tasks → My Notes** collapsible), structured numbered-list editor rules, shared `taskService` sync (no duplicate task data), deferred Electron global quick-note shortcut, and aligned Sprint 3 roadmap with the 5 official ClickUp titles. No code modified in this documentation update. | Ensure `PROJECT_CONTEXT.md`, `DEVELOPMENT_ROADMAP.md`, and `IMPLEMENTATION_LOG.md` match the approved product design and official ClickUp Sprint 3 schedule before continuing implementation. |
| 2026-12-23 | Sprint 3 — Day 12 (Add Note Canvas Interactions): Extended `StickyNoteRecord` / `NoteStorageAdapter` with optional `color`, `pinned`, and `layout` (`x`, `y`, `width`, `height`); added 6 muted theme-aware CSS-variable note presets in `theme.css` (`noteColors.ts`, all WCAG AA `>= 4.92:1` muted / `>= 12.67:1` text); built `NoteCanvas.tsx`, `NoteColorPicker.tsx`, and `noteLayout.ts` with pointer-captured mouse+touch drag/reposition (`4px` threshold, canvas bounds clamping), independent resize (`se`/`e`/`s` + keyboard arrows, `210×148` minimum, scrollable body preventing clipping), pin/unpin ordering & badge, and `Arrange` reset. Zero new dependencies or Electron code. | Deliver responsive, accessible, backend-ready sticky-note canvas interactions inside the unified `My Notes` accordion without creating a duplicate storage system. |
| 2026-12-23 | Sprint 3 — Day 13 (Add Note Organization & Local Persistence): Upgraded `stikin-notes-v1` to `schemaVersion: 2` envelope (`{ schemaVersion, notes, groups }`) with automatic migration from legacy v1 bare arrays and non-destructive partial-corruption recovery; added lightweight groups (`General` default, non-deletable + custom groups with create/rename/delete reassigning notes safely to `General`, preserving layouts/metadata); built decoupled `noteSearchService.ts` (multi-token case-insensitive search across note title, content, and `Quick pad` numbered-list items + composable group/color/pin filters, non-mutating) and compact `NoteToolbar`, `NoteGroupBar`, `NoteGroupDialog`, and 1-click move-to-group menu on `NoteCard`. Fixed tablet reflow overlap in `resolveCanvasLayouts`. Zero new dependencies, backend, MongoDB, Elasticsearch, or Electron code. | Prepare durable, sync-ready local note organization & search inside the single `NoteStorageAdapter` boundary while keeping `My Notes` compact and clutter-free. |
| 2026-12-24 | Sprint 3 — Day 14 (Add Note Reminders & Scheduling): Embedded optional `NoteReminder` metadata (`scheduledAt` UTC ISO, preserved `localDate`/`localTime` for DST safety, `scheduleId`, `notifiedAt`, `dismissedAt`) on `StickyNoteRecord` inside the existing `stikin-notes-v1` v2 envelope; built pure `noteReminders.ts`, decoupled `notificationAdapter.ts` (explicit user opt-in only, tag deduplication, Electron-ready boundary), global `NoteReminderHost` in `AppLayout` (missed-on-reopen detection, `visibilitychange`/`focus`/10s checks, idempotent notify-before-send, graceful in-app toast fallback), and compact `NoteReminderPopover` reusing `DatePicker`/`TimePicker` with quick presets & status pills. Zero new packages, backend APIs, or Electron code. | Deliver reliable browser-side note reminders without duplicating storage or falsely claiming closed-browser delivery. |
| 2026-12-25 | Sprint 3 — Day 15 (Mobile Note UX & Complete Sprint 3 QA): Polished mobile/tablet touch targets (`size-8 sm:size-7`), fixed mobile footer `Delete`/resize-grip clearance (`pr-8 sm:pr-6`), wrapped group pills in `NoteGroupBar` (removing mobile horizontal scrollbar), prevented `My Notes` header wrap at `320px` (compact `🔔 1` badge `< 420px`), improved ARIA (`role="group"` + `aria-pressed` on `NoteGroupBar`, `aria-roledescription="resize handle"`, `role="status"` on due/overdue pills, keyboard `scroll-mt-20 scroll-mb-24`), added `max-h` scrolling to `NoteReminderPopover` & `NoteReminderHost`, guarded `15s` `nowMs` polling to run only with active reminders, and added safe route-level code splitting via `config/routePages.tsx` (initial bundle `697.60 kB` → `574.03 kB`). Full Sprint 3 QA verified (`145/145` unit, `38/38` live Chrome across Days 11–15, 7 viewports). | Complete Sprint 3 with a stable, accessible, responsive Sticky Notes experience ready for the end-of-Sprint-3 GitHub checkpoint review. |
| 2026-12-27 | Sprint 4 — Day 16 (Initialize Spring Boot Backend): Initialized Maven Spring Boot `3.5.16` (Java `21` LTS) backend under `backend/` with `config`, `common`, and reserved `security`/`users`/`tasks`/`notes` packages, typed `@ConfigurationProperties` (`AppProperties`), env-driven CORS (`WebConfig`), standard `ApiResponse`/`ApiError`/`GlobalExceptionHandler`, `GET /api/health`, `application*.yml` profiles, `.env.example`, and JUnit/MockMvc tests. Chose Maven (`3.10.0` installed; Gradle absent). Zero MongoDB/Auth/CRUD code added prematurely; frontend unchanged. | Establish a clean, minimal, secret-free Spring Boot foundation aligned with the ClickUp Sprint 4 plan before implementing models, auth, and REST APIs on Days 17–20. |
| 2026-12-27 | Sprint 4 — Day 17 (Configure MongoDB & Domain Models): Added `spring-boot-starter-data-mongodb`, `MongoConfig` (UTC `Instant` auditing provider, 5s connection/selection timeouts, `prod` fail-fast check for missing `MONGODB_URI`), `409 Conflict` / `503 Service Unavailable` handlers in `GlobalExceptionHandler`, and 5 MongoDB collections + repositories matching frontend TypeScript contracts (`users`, `tasks`, `notes`, `note_groups`, `note_pads`) with validation, unique/compound indexes, and explicit `userId` ownership. Verified against local MongoDB `9.0.2` (`12/12` tests passing incl. isolated `@DataMongoTest` integration suite). Zero auth/REST CRUD code added prematurely; frontend unchanged. | Establish durable, ownership-scoped MongoDB persistence aligned with existing frontend contracts before implementing Spring Security (Day 18) and REST APIs (Days 19–20). |
| 2026-12-27 | Sprint 4 — Day 18 (Authentication & Spring Security): Added `spring-boot-starter-security` + `spring-security-test`, BCrypt password hashing (`cost=12` default), `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`, and `GET /api/auth/csrf`, server-side `HttpOnly` `STIKIN_SESSION` cookies with session-fixation rotation, revocable MongoDB-backed `STIKIN_REMEMBER_ME` persistent tokens (`remember_me_tokens` collection w/ TTL index & rotation), SPA double-submit cookie CSRF (`XSRF-TOKEN` → `X-XSRF-TOKEN`), single-source explicit-origin credentialed CORS (wildcards rejected), consistent JSON `401`/`403` security handlers, and `prod` fail-fast checks (`STIKIN_REMEMBER_ME_KEY >= 32`, `STIKIN_COOKIE_SECURE=true`). Verified `24/24` tests passing (incl. live MongoDB `9.0.2`), live JAR smoke checks, and frontend regression (`format:check`/`lint`/`build`). | Establish secure, revocable cookie-based authentication and CSRF/CORS foundation before secured Task/Note REST APIs (Day 19) and Profile endpoints (Day 20). |
| 2026-12-27 | Sprint 4 — Day 19 (Task & Note REST APIs): Implemented authenticated, ownership-scoped REST APIs using DTOs (no raw MongoDB documents exposed) mirroring frontend TypeScript contracts (`isCompleted`/`isMissed`/`isTodayFocus`, `groupKey` exposed as `id`, structured `QuickPad` blocks). Added `TaskController`/`TaskService`, `NoteController`/`NoteService`, `NoteGroupController`/`NoteGroupService` (protecting default `General` and safely reassigning notes to `general` on group delete), `QuickPadController`/`QuickPadService`, `ResourceNotFoundException`/`ConflictException`, and lowercase enum query converters in `WebConfig` + `400` type-mismatch handler. Verified `30/30` tests passing against live MongoDB `9.0.2` (isolated ephemeral DBs dropped automatically), live route auth smoke checks, and frontend `format:check`/`lint`/`build`. Zero frontend changes. | Complete core authenticated backend CRUD surface while preserving all existing frontend contracts and metadata invariants ahead of Day 20 Profile APIs & Sprint 4 QA. |
| 2026-12-27 | Sprint 4 — Day 20 (Profile Endpoints & Sprint 4 QA): Implemented `GET/PUT /api/profile` (safe `ProfileResponse`, validated trimmed `displayName`, email/ID/status/passwordHash kept immutable until verified email-change workflow exists) and added `ActiveUserCheckFilter` enforcing immediate session/remember-me revocation (`401`) for disabled or deleted accounts across all protected endpoints. Completed full Sprint 4 QA (`mvn -f backend/pom.xml clean test package` → `34/34 PASS`, `0` skipped; live JAR checks; prod fail-fast checks; MongoDB cleanup; secret scan; frontend `format:check`/`lint`/`build` PASS). Sprint 4 ready for user-approved GitHub checkpoint. | Complete Sprint 4 Authentication & Backend foundation cleanly before Sprint 5 planning. |
