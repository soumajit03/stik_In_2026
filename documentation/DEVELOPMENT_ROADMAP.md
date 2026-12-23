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
| Sprint 3 | Days 11–15 | *Pending Specification* | `Not Started` | 0 / 5 days |
| Sprint 4 | Days 16–20 | *Pending Specification* | `Not Started` | 0 / 5 days |
| Sprint 5 | Days 21–25 | *Pending Specification* | `Not Started` | 0 / 5 days |
| Sprint 6 | Days 26–30 | *Pending Specification* | `Not Started` | 0 / 5 days |

**Overall Progress:** 10 / 30 working days completed (**Sprint 1 & Sprint 2 Completed & Regression Audit Passed**; ready for **end-of-Sprint-2 GitHub checkpoint**, then `Sprint 3 — Day 11`).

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

## Sprint 3 (Days 11–15) — *Pending Specification*
**Sprint Status:** `Not Started`

| Day | Objective | Expected Deliverables | Dependencies | Status |
| --- | --- | --- | --- | --- |
| Day 11 | *Pending Specification* | *Pending Specification* | *TBD* | `Not Started` |
| Day 12 | *Pending Specification* | *Pending Specification* | *TBD* | `Not Started` |
| Day 13 | *Pending Specification* | *Pending Specification* | *TBD* | `Not Started` |
| Day 14 | *Pending Specification* | *Pending Specification* | *TBD* | `Not Started` |
| Day 15 | *Pending Specification* | *Pending Specification* | *TBD* | `Not Started` |

---

## Sprint 4 (Days 16–20) — *Pending Specification*
**Sprint Status:** `Not Started`

| Day | Objective | Expected Deliverables | Dependencies | Status |
| --- | --- | --- | --- | --- |
| Day 16 | *Pending Specification* | *Pending Specification* | *TBD* | `Not Started` |
| Day 17 | *Pending Specification* | *Pending Specification* | *TBD* | `Not Started` |
| Day 18 | *Pending Specification* | *Pending Specification* | *TBD* | `Not Started` |
| Day 19 | *Pending Specification* | *Pending Specification* | *TBD* | `Not Started` |
| Day 20 | *Pending Specification* | *Pending Specification* | *TBD* | `Not Started` |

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

1. Run **independent Sprint 2 regression review** across Days 6–10 and create the **end-of-Sprint-2 GitHub checkpoint** commit/push (once approved by project owner).
2. Begin **Sprint 3 — Day 11** once specified.
3. Populate Sprint 3–6 daily objectives, deliverables, and dependencies as confirmed.
