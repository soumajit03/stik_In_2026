# STIK — Development Roadmap (6 Sprints / 30 Working Days)

> **Status:** Initialized — awaiting detailed sprint/day specifications from the project owner.  
> **Rule:** Do **not** mark a day or sprint `Completed` unless its deliverables have actually been implemented and tested.

## Status Legend
- `Not Started` — Work has not begun.
- `In Progress` — Actively being implemented.
- `Completed` — Deliverables implemented and verified/tested.
- `Blocked` — Waiting on a dependency, decision, external setup, or blocker fix.

> **Pre-Day 8 Milestone — Smart Recurring Tasks & Missed-Task Management (2026-12-22):** Implemented & verified (`46/46` recurrence engine tests, `format:check`/`lint`/`build` exit `0`, live headless Chrome QA across `6` viewports × `2` themes with `0` console errors/warnings/exceptions). Priority-dependent recurrence (`Easy`/`Low`/`Medium` expire into `Missed History` & advance; `High`/`Critical` carry forward & remind until completed), all `8` repeat frequencies, month-end/leap-year clamping, idempotent reconciliation with deterministic IDs & Web Locks API, series edit/stop/delete dialogs. **Sprint 2 — Day 8 remains `Not Started`** (awaiting final independent sign-off).

---

## Sprint Completion Overview

| Sprint | Days | Focus | Status | Progress |
| --- | --- | --- | --- | --- |
| Sprint 1 | Days 1–5 | Foundation, architecture & core setup | `Completed` | 5 / 5 days |
| Sprint 2 | Days 6–10 | Dashboard functionality, Task CRUD, Metadata, Search/Filter/Sort/Group & Calendar View | `Completed` | 5 / 5 days |
| Sprint 3 | Days 11–15 | Sticky Notes (ClickUp Sprint 3 Schedule) | `Completed` | 5 / 5 days |
| Sprint 4 | Days 16–20 | Authentication & Backend (ClickUp Sprint 4 Schedule) | `Completed` | 5 / 5 days |
| Sprint 5 | Days 21–25 | *Pending Specification* | `Not Started` | 0 / 5 days |
| Sprint 6 | Days 26–30 | *Pending Specification* | `Not Started` | 0 / 5 days |

**Overall Progress:** 20 / 30 working days completed (**Sprints 1–3 Completed & Pushed**; **Sprint 4 Completed — Days 16–20 awaiting GitHub checkpoint approval**; next is `Sprint 5 — Day 21`).

> **Sprint 1 QA Status (2026-12-22):** `PASS` — Verified via static checks (`lint`, `format:check`, `build`), `.gitignore` check, blended WCAG AA contrast audit, and live headless Chrome (`Chrome/159.0.8154.108` via CDP) across 6 viewports (`1440×900`, `1280×800`, `1024×768`, `768×1024`, `390×844`, `320×700`), all 10 routes, light/dark themes, migration, mobile drawer, quick actions, console errors (`0`), and 12 screenshots. Two real defects caught and fixed (`SidebarItem` `aria-current="page"` on `/` and blended-alpha WCAG AA contrast ratios). Ready for GitHub checkpoint review (no commit created yet).

> **Pre-Sprint 2 UI Refinement (2026-12-22):** Completed soft warm-sage light theme (`--sidebar` token added), one-screen desktop viewport layout (`lg+` `100dvh`), removed `Productivity Overview` (moved to `/analytics`) and `Recent Activity` / `Activity` button (moved to dedicated `/activity` page), updated sidebar to the 9-item order (`Dashboard`, `My Tasks`, `Activity`, `Sticky Notes`, `Calendar`, `Analytics`, `Achievements`, `Profile`, `Settings`), and made `Upcoming Deadlines` collapsible (collapsed by default with red attention badge). Verified across desktop, tablet, and mobile viewports in headless Chrome with `0` errors.

---

## Sprint 1 (Days 1–5) — Foundation & Core Setup
**Sprint Status:** `Completed`

| Day | Objective | Expected Deliverables | Dependencies | Status |
| --- | --- | --- | --- | --- |
| Day 1 | Project foundation and repository audit | Environment verification (Node, npm, Git); root structure & `frontend/src/` foundational directories; Git initialized & root `.gitignore` verified; root `README.md`; frontend build & lint verified; docs updated | None | `Completed` |
| Day 2 | Frontend technology stack and configuration | Tailwind CSS v4 + `tw-animate-css`; shadcn/ui (`components.json` + 10 initial components); `@/` alias in Vite & TypeScript; React Router with root + 7 placeholder routes; minimal Zustand store; ESLint + Prettier configured & scripts added; lint, format, build, and dev server verified | Sprint 1 — Day 1 | `Completed` |
| Day 3 | Design System and Theme Foundation | Centralized tokens (`src/styles/tokens.css`) & light/dark themes (`src/styles/theme.css`); `Inter` typography + `.type-*` scale; pre-paint theme script in `index.html` with `stikin-theme` migration; reusable `ThemeToggle`; standardized 10 shadcn/ui components (`success`/`warning` badges, mobile-safe Dialog/Sheet); `App.tsx` migrated to semantic tokens; lint, format, build & CSS token verification passed (live browser visual check noted as unavailable) | Sprint 1 — Day 2 | `Completed` |
| Day 4 | Application Shell and Navigation | Shared `AppLayout`; centralized `config/navigation.ts`; desktop `Sidebar` (`lg+`), mobile/tablet shadcn `Sheet` `MobileNavigation` (`< lg`), `SidebarContent`, `SidebarItem`, `UserProfileCard`, `AppHeader`; nested routes (`/`, `/dashboard`, `/tasks`, `/notes`, `/calendar`, `/achievements`, `/analytics`, `/profile`, `/settings`, `*` 404); `DashboardPage`, `RoutePlaceholder`, `NotFoundPage`; lint, format, build, and SPA HTTP checks passed (live interactive browser testing noted as unavailable) | Sprint 1 — Day 3 | `Completed` |
| Day 5 | Dashboard Skeleton and Overview | Modular `features/dashboard/` (types, centralized `dashboardMockData.ts` with derived stats, `WelcomeSection`, `QuickActions`, `StatsGrid`, `StatCard`, `TodaysFocus`, `UpcomingDeadlines`, CSS `ProductivityOverview` bar chart labeled sample data, `RecentActivity`); wired `DashboardPage`; zero hardcoded colors; `format:check`, `lint`, `build` & mock count checks passed (live multi-viewport browser testing noted as unavailable) | Sprint 1 — Day 4 | `Completed` |

---

## Sprint 2 (Days 6–10) — Functional Dashboard & Core Productivity
**Sprint Status:** `Completed`

| Day | Objective | Expected Deliverables | Dependencies | Status |
| --- | --- | --- | --- | --- |
| Day 6 | Functional Dashboard and Mock Data Services | Strongly typed `TaskRecord`, `DashboardOverview`, and `ProductivitySummary`; pure date-aware selectors (`services/taskSelectors.ts`); API-ready read-only `dashboardService.ts` with `localStorage` persistence (`stikin-tasks-v1`) and validation fallback; date-anchored `createMockTasks` (12 tasks: 6 completed, 4 pending, 2 overdue); derived stats, Today's Focus, collapsible Upcoming Deadlines, empty states across Dashboard/Activity/Analytics; `lint`, `format:check`, `build`, and independent QA (`37/37` date checks, `16` viewport×theme runs, `5` defects fixed) passed | Sprint 1 — Day 5 | `Completed` |
| Day 7 | Task CRUD Implementation | Extended `TaskRecord` (`description`, optional `dueDate`, `createdAt`, `updatedAt`), `CreateTaskInput`/`UpdateTaskInput`, `TASK_CATEGORIES`; dedicated `services/taskService.ts` (`getTasks`, `getTaskById`, `createTask`, `updateTask`, `deleteTask`, `getRecentActivity`, single `storage` listener + in-memory fallback + duplicate-ID guard); `useSyncExternalStore` hooks (`hooks/useDashboardData.ts`); `TasksPage` (`/tasks`) with `TaskFormDialog` (Create/Edit + `aria-required` + inline validation), `TaskDetailsDialog`, `DeleteTaskDialog`, `TaskListItem`; cross-feature sync to Dashboard & Activity; `format:check`, `lint`, `build`, and independent QA (`PASS`, `6` defects fixed, `0` console errors/warnings) passed | Sprint 2 — Day 6 | `Completed` |
| Day 8 | Task Metadata Implementation & Search Architecture Decision | Standardized 4 built-in priorities (`Low`, `Medium`, `High`, `Critical`, retaining `'easy'` as legacy alias) with visually distinct `critical` Badge variant and centralized `taskMetadata.ts`; verified 4 built-in categories (`Personal` default, legacy preserved); added multi-tag support (`tags?: string[]`) with `TaskTagsInput` (preset + existing reuse, custom entry, case-insensitive deduplication, removal), display across My Tasks/Dashboard/Today's Focus/Task Details, and recurrence occurrence inheritance; documented future **Elasticsearch** search architecture decision in `PROJECT_CONTEXT.md` (not installed now); `format:check`, `lint`, `build`, `qa-recurrence.mjs` (`46/46`), and live Chrome `qa-day8.mjs` (`PASS`, `0` console errors/warnings/exceptions) | Sprint 2 — Day 7 | `Completed` |
| Day 9 | Advanced Task Search, Filtering, Sorting & Grouping | Decoupled Elasticsearch-ready `services/taskSearchService.ts` (`SyncSearchAdapter`/`AsyncSearchAdapter`, local mock engine, multi-token case-insensitive partial search across title/description/category/tags/priority, multi-facet OR-within/AND-across filtering for status/priority/category/tags/due-date incl. specific date & legacy values, deterministic non-mutating sorting across 4 fields + asc/desc, 5 grouping modes with collapsible groups); `hooks/useDebouncedValue.ts`; compact responsive `TaskToolbar.tsx` (collapsible filter panel, active filter chips, clear-all); wired `TasksPage.tsx` with smart `Missed History` auto-expand & inline `Status`/missed filtering; `format:check`, `lint`, `build`, `qa-search-unit.mjs` (`43/43`), `qa-recurrence.mjs` (`46/46`), and live Chrome `qa-day9.mjs` (`8/8 PASS`, `0` console errors/warnings/exceptions) | Sprint 2 — Day 8 | `Completed` |
| Day 10 | Calendar View | Functional `/calendar` (`CalendarPage.tsx`) with modular `features/calendar/` (`MonthView`, `WeekView`, `DayAgendaView`, `CalendarTaskChip`, local-date `calendarUtils.ts`); optional `defaultDueDate` prefill in `TaskFormDialog`; Month/Week/Day views, Today/Prev/Next across month & year boundaries, all-day vs timed slots (auto-expanding hours), overlapping slot stacking, undated task exclusion with link to My Tasks, overdue/completed/missed visual states, direct completion sync across Calendar/My Tasks/Dashboard, compact mobile dot-grid + selected-day agenda; `format:check`, `lint`, `build`, `qa-calendar-unit.mjs` (`25/25`), `qa-search-unit.mjs` (`43/43`), `qa-recurrence.mjs` (`46/46`), and live Chrome `qa-day10.mjs` (`7/7 PASS`, `0` console errors/warnings/exceptions) | Sprint 2 — Day 9 | `Completed` |

---

## Sprint 3 (Days 11–15) — Sticky Notes (Official ClickUp Schedule)
**Sprint Status:** `Completed`

> **Implementation Note (2026-12-23):** Sprint 3 titles below match the official ClickUp schedule verbatim. **Day 11 — Sticky Note CRUD** is implemented and QA-verified with the corrected 2-section **Daily Active Tasks → My Notes** layout (all independent sticky notes + numbered-list Quick pad unified inside the collapsible `My Notes` accordion; no separate `Today's Sticky Note` section).
>
> **Deferred Desktop Feature (NOT Sprint 3):** Configurable Electron Windows global shortcut to quickly create a note under **Today's Sticky Note** (zero Electron dependencies during Sprint 3).

| Day | Objective | Expected Deliverables | Dependencies | Status |
| --- | --- | --- | --- | --- |
| Day 11 | Sticky Note CRUD | Multiple independent notes (titles, content, modular `NoteStorageAdapter` persistence); **exact layout order:** **A. Today's Sticky Note**, **B. Daily Active Tasks** (current local date only, live `taskService` single source of truth, working complete/reopen checkboxes syncing with My Tasks/Dashboard/Calendar, zero duplicate tasks), **C. My Notes** (always **below** Daily Active Tasks, collapsible accordion/dropdown, autosave, structured `noteBlocks.ts` **numbered-list editor** with toolbar button, Enter continuation, double-Enter & empty-Backspace exit, dynamic renumbering); `format:check`, `lint`, `build`, `qa-noteblocks-unit.mjs` (`10/10`), Sprint 2 unit suites (`46/46`, `43/43`, `25/25`), and live Chrome `qa-day11.mjs` (`9/9`) + `qa-notes-v2.mjs` (`5/5`, `0` console errors/warnings/exceptions) | Sprint 2 — Day 10 | `Completed` |
| Day 12 | Add Note Canvas Interactions | Interactive `NoteCanvas` (`noteLayout.ts`, `NoteColorPicker.tsx`, upgraded `NoteCard.tsx`): mouse + touch drag/reposition with `4px` threshold & bounds clamping, independent width/height resize (`se`/`e`/`s` + keyboard arrows, `210×148` min, internal scroll preventing clipping), 6 muted theme-aware preset colors (`theme.css` + `noteColors.ts`, WCAG AA `>= 4.92:1` muted / `>= 12.67:1` text), pin/unpin prioritization + `"Pinned"` badge + `Arrange` reset; backwards-compatible optional `color`/`pinned`/`layout` on `StickyNoteRecord` & `noteService.ts`; preserved 2-section layout, `Quick pad`, live `Daily Active Tasks` sync, and custom gradient scrollbar; `format:check`, `lint`, `build`, unit suites (`8/8`, `10/10`, `46/46`, `43/43`, `25/25`), and live Chrome `qa-day12.mjs` (`11/11 PASS`, `0` console errors/warnings/exceptions) | Sprint 3 — Day 11 | `Completed` |
| Day 13 | Add Note Organization & Local Persistence | Lightweight note groups (`noteGroups.ts`, `NoteGroupBar.tsx`, `NoteGroupDialog.tsx`, 1-click move-to-group on `NoteCard`, non-deletable `General` default, safe group deletion moving notes to `General` with layouts/metadata intact); decoupled `noteSearchService.ts` (debounced multi-token partial search across title, content, and `Quick pad` numbered-list items + composable group/color/pin filters + `Clear filters` + empty search state, zero mutation); durable versioned `stikin-notes-v1` v2 envelope (`{ schemaVersion: 2, notes, groups }`) with automatic v1 bare-array migration, partial-corruption sanitization & duplicate-ID dedup; responsive tablet reflow overlap fix in `resolveCanvasLayouts`; `format:check`, `lint`, `build`, unit suites (`6/6`, `8/8`, `10/10`, `46/46`, `43/43`, `25/25`), and live Chrome `qa-day13.mjs` (`8/8 PASS`) + `qa-day12.mjs` (`11/11 PASS`, `0` console errors/warnings/exceptions) | Sprint 3 — Day 12 | `Completed` |
| Day 14 | Add Note Reminders & Scheduling | Embedded `NoteReminder` metadata inside existing `stikin-notes-v1` v2 envelope (`scheduledAt` UTC ISO, DST-safe `localDate`/`localTime`, `scheduleId`, `notifiedAt`, `dismissedAt`); pure `noteReminders.ts` (validation rejecting invalid/past/DST-gap times, `upcoming`/`due`/`overdue`/`dismissed` status, missed-on-reopen detection, local formatting, quick presets); decoupled `notificationAdapter.ts` (explicit opt-in permission only, OS tag dedup, Electron-ready); global `NoteReminderHost` in `AppLayout` (10s interval, `visibilitychange`, `focus`, mount catch-up, idempotent mark-before-send, graceful in-app fallback banner with `Open Notes`/`Dismiss`/`Dismiss all`); compact `NoteReminderPopover` reusing `DatePicker`/`TimePicker` + card status pills + collapsed header attention badge; `format:check`, `lint`, `build`, unit suites (`7/7`, `6/6`, `8/8`, `10/10`, `46/46`, `43/43`, `25/25`), and live Chrome `qa-day14.mjs` (`7/7`), `qa-day13.mjs` (`8/8`), `qa-day12.mjs` (`11/11`, `0` console errors/warnings/exceptions) | Sprint 3 — Day 13 | `Completed` |
| Day 15 | Mobile Note UX & Sprint 3 QA | Mobile/tablet polish across `320`–`1440px` (`size-8 sm:size-7` touch targets, `pr-8 sm:pr-6` clearing mobile Delete/resize-grip collision, wrapped `NoteGroupBar` removing mobile horizontal scrollbar, single-line `My Notes` header at `320px` with compact `< 420px` badge, scrollable `NoteReminderPopover`/`NoteReminderHost`, keyboard `scroll-mt-20 scroll-mb-24`); ARIA hardening (`role="group"`+`aria-pressed` on `NoteGroupBar`, `aria-roledescription="resize handle"`, `role="status"` on due/overdue pills); conditional `15s` reminder ticker; route-level code splitting via `config/routePages.tsx` (`index` `697.60 kB` → `574.03 kB`, `NotesPage` `59.76 kB`); `format:check`, `lint`, `build`, all 7 unit suites (`145/145 PASS`), and all 5 live Chrome suites (`qa-notes-v3` `5/5`, `qa-day12` `11/11`, `qa-day13` `8/8`, `qa-day14` `7/7`, `qa-day15` `7/7` — `0` console errors/warnings/exceptions) | Sprint 3 — Day 14 | `Completed` |

---

## Sprint 4 (Days 16–20) — Authentication & Backend (ClickUp Schedule)
**Sprint Status:** `Completed`

| Day | Objective | Expected Deliverables | Dependencies | Status |
| --- | --- | --- | --- | --- |
| Day 16 | Initialize Spring Boot Backend | Maven Spring Boot `3.5.16` (Java `21` LTS) foundation under `backend/`; package structure (`config`, `common`, reserved `security`/`users`/`tasks`/`notes`); env-driven `application*.yml` + `.env.example` + `.gitignore` verified; `AppProperties`, `WebConfig` (CORS), `ApiResponse`, `ApiError`, `GlobalExceptionHandler`, `GET /api/health`; JUnit/MockMvc tests (`3/3 PASS`), `mvn test package` (`BUILD SUCCESS`), live `java -jar` startup + health/404 smoke test, and frontend `format:check`/`lint`/`build` + unit suites (`145/145`) passed | Sprint 3 — Day 15 | `Completed` |
| Day 17 | MongoDB Models & Repositories | Added `spring-boot-starter-data-mongodb`, `MongoConfig` (UTC auditing, 5s timeouts, `prod` fail-fast on missing `MONGODB_URI`), updated `application*.yml`/`.env.example`/`backend/README.md`, `409`/`503` Mongo error handlers; 5 domain collections & repositories mirroring frontend TS contracts (`users`, `tasks`, `notes`, `note_groups`, `note_pads`) with Bean Validation, unique/compound indexes, and `userId` ownership; verified `mvn test package` (`12/12 PASS`, `0` skipped incl. live MongoDB `9.0.2` `@DataMongoTest`), prod fail-fast (`exit 1`), local `GET /api/health` (`200`) & `/api/missing` (`404`), and frontend `format:check`/`lint`/`build` (`PASS`) | Sprint 4 — Day 16 | `Completed` |
| Day 18 | Authentication & Spring Security | Added `spring-boot-starter-security` + `spring-security-test`, BCrypt (`12`), `/api/auth/{csrf,register,login,logout,me}`, `HttpOnly` `STIKIN_SESSION` w/ session-fixation rotation, revocable MongoDB `remember_me_tokens` TTL persistence (`STIKIN_REMEMBER_ME` w/ rotation & logout revocation), SPA double-submit CSRF (`XSRF-TOKEN` → `X-XSRF-TOKEN`), explicit-origin credentialed CORS (wildcards rejected), JSON `401`/`403` security handlers, `prod` fail-fast security checks; verified `mvn test package` (`24/24 PASS`, `0` skipped incl. live MongoDB `9.0.2`), live smoke checks, prod fail-fast (`exit -1`), and frontend `format:check`/`lint`/`build` (`PASS`) | Sprint 4 — Day 17 | `Completed` |
| Day 19 | Task & Note REST APIs | Authenticated, ownership-scoped DTO-based REST APIs for `/api/tasks`, `/api/notes`, `/api/notes/groups` (default `General` protected; safe reassignment on delete), and `/api/notes/quick-pad` (structured `paragraph`/`numbered` blocks); lowercase enum query converters in `WebConfig` + `400` type-mismatch handling; verified `mvn test package` (`30/30 PASS`, `0` skipped incl. live MongoDB `9.0.2`), live route auth checks (`200`/`401`), and frontend `format:check`/`lint`/`build` (`PASS`) | Sprint 4 — Day 18 | `Completed` |
| Day 20 | Profile Endpoints & Sprint 4 QA | `GET/PUT /api/profile` (safe `ProfileResponse`, trimmed `displayName`, email/ID/status/passwordHash immutable); `ActiveUserCheckFilter` enforcing immediate `401` + session/remember-me revocation for disabled/deleted accounts across all protected routes; post-QA cleanup resolved all 3 advisories (`PROJECT_CONTEXT.md` folder tree, 4 `package-info.java` descriptions, strict `HH:mm` `dueTime` validation on `TaskDocument`/`CreateTaskRequest`/`UpdateTaskRequest`); `mvn -f backend/pom.xml clean test package` (`36/36 PASS`, `0` skipped incl. live MongoDB `9.0.2`), live JAR + restart QA (`24/24 PASS`), prod fail-fast, secret scan, MongoDB cleanup, frontend `format:check`/`lint`/`build` (`PASS`), and 7 frontend unit suites (`145/145 PASS`) | Sprint 4 — Day 19 | `Completed` |

---

## Sprint 5 (Days 21–25) — *Pending Specification*
**Sprint Status:** `Not Started`

| Day | Objective | Expected Deliverables | Dependencies | Status |
| --- | --- | --- | --- | --- |
| Day 21 | *Pending Specification* | *Pending Specification* | *TBD* | `Not Started` |
| Day 22 | *Pending Specification* | *Pending Specification* | *TBD* | `Not Started` |
| Day 23 | *Pending Specification* | *Pending Specification* | *TBD* | `Not Started` |
| Day 24 | *Pending Specification* | *Pending Specification* | *TBD* | `Not Started` |
| Day 25 | *Pending Specification* | *Pending Specification* | *TBD* | `Not Started` |

---

## Sprint 6 (Days 26–30) — *Pending Specification*
**Sprint Status:** `Not Started`

| Day | Objective | Expected Deliverables | Dependencies | Status |
| --- | --- | --- | --- | --- |
| Day 26 | *Pending Specification* | *Pending Specification* | *TBD* | `Not Started` |
| Day 27 | *Pending Specification* | *Pending Specification* | *TBD* | `Not Started` |
| Day 28 | *Pending Specification* | *Pending Specification* | *TBD* | `Not Started` |
| Day 29 | *Pending Specification* | *Pending Specification* | *TBD* | `Not Started` |
| Day 30 | *Pending Specification* | *Pending Specification* | *TBD* | `Not Started` |

---

## Delayed Tasks and Schedule Adjustments

| Date | Task / Day | Reason for Delay | Adjustment |
| --- | --- | --- | --- |
| — | None yet | — | — |

---

## Upcoming Development Objectives

1. Review and approve the **Sprint 4 GitHub checkpoint** (`Days 16–20`).
2. Populate **Sprint 5–6** daily objectives, deliverables, and dependencies as confirmed.
