# Cramless

**Your exam timetable, turned into a day-by-day study plan you can actually follow.**

Cramless is a full-stack exam timetable and study schedule planner. Upload an exam timetable (PDF or screenshot), paste a table, or enter exams manually—answer a brief questionnaire per module—and get a deterministic, spaced-repetition study plan with one-tap replanning when life gets in the way.

---

## Key Features

### Timetable Intake & Confirmation
- **Multiple input modes**: Upload a PDF (up to 6 pages / 10 MB) or image (`PNG`, `JPEG`, `WebP`, `GIF`), paste a raw table, type exams manually, or load the built-in sample timetable.
- **Validated AI extraction**: Optional server-side extraction via **Google Gemini** or **Anthropic Claude** (`src/app/api/extract-timetable/route.ts`), strictly validated with Zod (`src/schemas/extraction.ts`) and always presented for user review before scheduling.
- **Shared extraction cache & rate limiting**: Built-in request rate limiting and optional Supabase-backed extraction caching (`public.timetable_cache`).

### Deterministic Study Scheduling Engine
- **Zero-LLM scheduling (`src/engine/`)**: Pure, deterministic TypeScript with no React, Next.js, or network imports—identical inputs always produce the identical study plan.
- **Workload & priority modeling**: Factors in module credits, type, syllabus size, current coverage (`0–10`), difficulty, and target stance (`ace`, `solid`, `pass`, `drop-if-needed`).
- **Study-science session mix**: Schedules `learn`, `practice`, `review`, `mock`, `final-revision`, and `buffer` (flex) blocks across your available study windows in your IANA timezone.
- **Transparent triage & invariants**: When capacity is tight, lower-priority modules are scaled back transparently, and every generated plan is verified against strict structural invariants (`src/engine/invariants.ts`).
- **Web Worker execution**: Plan generation and replanning run off the main thread (`src/workers/engine.worker.ts`).

### Daily Workflow & Adaptive Replanning
- **Dashboard (`/app`)**: Today's blocks, plan health gauge, module readiness rings, exam cluster alerts, weekly workload heatmap, and upcoming review sessions.
- **Calendar (`/app/calendar`)**: Day, Week, and Agenda views with an interactive block inspection sheet.
- **Modules (`/app/modules`)**: Per-module readiness breakdown, scheduled vs. completed hours, and difficulty/stance adjustments.
- **Focus Timer (`/app/focus/[blockId]`)**: Distraction-free countdown timer with pause/resume and post-session check-in.
- **One-tap replanning**: Log completed/missed sessions or mark a sick day; replanning freezes past and locked sessions and rebuilds only future days.

### Exports, Auth & Cross-Platform Support
- **1-click exports**: Download an iCalendar file (`.ics`), a styled multi-page A4 `task-list.pdf` generated client-side, or a full JSON backup (with JSON import and print support).
- **Accounts & profile sync**: Email/password registration and login (`/register`, `/login`) with signed session cookies (`src/middleware.ts` protects `/start/*` and `/app/*`). Stores profiles in **Supabase Postgres** when configured, or automatically falls back to local **SQLite** (`.data/cramless.db` via `node:sqlite`) for zero-setup development.
- **Theming & accessibility**: Light, Dark, and System modes across 7 color palettes (`forest-lime`, `focus-indigo`, `fresh-growth`, `warm-calm`, `paper-minimal`, `night-owl`, `ocean-coral`), optional readable font toggle, and WCAG 2.2 AA design tokens.
- **PWA & Native Apps**: Installable Progressive Web App (`public/manifest.webmanifest`, service worker, `/offline` fallback) plus a **Tauri v2** wrapper (`src-tauri/`) with CI workflows for macOS (`.dmg`), Windows (`.exe`/`.msi`), and Android (`.apk`).

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 16 (App Router), React 19, TypeScript (`strict`) |
| Styling | Tailwind CSS v4, CSS Design Tokens (`src/styles/tokens.css`), Motion |
| State & Storage | Zustand, IndexedDB (`idb-keyval`), SQLite (`node:sqlite`) / Supabase Postgres |
| Validation & Dates | Zod v4, `date-fns`, `date-fns-tz` |
| AI Extraction | Google Gemini API & `@anthropic-ai/sdk` (server-side only) |
| Testing | Vitest, `fast-check` (property tests), Testing Library, Playwright |
| Desktop / Mobile | Tauri v2 (`src-tauri/`) + PWA (`public/sw.js`) |

---

## Architecture

Cramless splits **messy input reading** (optional server-side LLM extraction) from **schedule computation** (100% deterministic TypeScript running locally in a Web Worker):

```mermaid
flowchart TB
  subgraph Client["Client (Web / PWA / Tauri v2)"]
    UI["Next.js App Router UI<br/>/start/*, /app/*, /login, /register"]
    Store["Zustand Store + IndexedDB<br/>(src/store, idb-keyval)"]
    Worker["Web Worker<br/>(src/workers/engine.worker.ts)"]
    Engine["Pure Scheduling Engine<br/>(src/engine/: workload, priority,<br/>allocate, place, replan, invariants)"]
    Exports["Local Exports<br/>(.ics, task-list.pdf, JSON)"]

    UI <--> Store
    UI --> Exports
    Store -->|"generate / replan"| Worker
    Worker -->|"validated Plan + diff"| Store
    Worker --> Engine
  end

  subgraph Server["Next.js Server (Middleware & API Routes)"]
    MW["Session Cookie Guard<br/>(src/middleware.ts)"]
    ExtractAPI["/api/extract-timetable<br/>Rate limit + sniff + Zod repair"]
    AuthAPI["/api/auth/* & /api/account"]
    ProfileAPI["/api/profile"]
  end

  subgraph External["AI Providers & Persistence"]
    LLM["Gemini / Anthropic API<br/>(src/server/llm/)"]
    DB["DB & Cache Layer<br/>(src/server/db.ts, shared-cache.ts)"]
    Supa["Supabase Postgres<br/>(app_users, app_sessions,<br/>study_profiles, timetable_cache)"]
    SQLite["Local SQLite Fallback<br/>(.data/cramless.db)"]

    DB -->|"when SUPABASE_* set"| Supa
    DB -->|"local / fallback"| SQLite
  end

  UI -->|"route protection"| MW
  UI -->|"upload PDF / image / text"| ExtractAPI
  UI -->|"sign in / account"| AuthAPI
  Store <-->|"profile & plan sync"| ProfileAPI

  ExtractAPI -->|"cache lookup / store"| DB
  ExtractAPI -->|"timetable extraction only"| LLM
  AuthAPI --> DB
  ProfileAPI --> DB
```

---

## Getting Started

### Prerequisites
- **Node.js 22+** (required for built-in `node:sqlite` and CI compatibility)
- **pnpm** (`pnpm@12.26.0` configured in `package.json`)
- *(Optional)* **Rust toolchain** if building Tauri desktop/Android bundles locally

### 1. Install dependencies

```bash
pnpm install
```

### 2. Configure environment variables

Copy `.env.example` to `.env.local` and fill in any optional keys:

```bash
cp .env.example .env.local
```

| Variable | Required | Description |
|---|---|---|
| `GEMINI_API_KEY` | Optional | Enables AI timetable reading from PDFs/images using Gemini. |
| `ANTHROPIC_API_KEY` | Optional | Enables AI timetable reading using Anthropic Claude. |
| `LLM_PROVIDER` | Optional | `gemini` or `anthropic` (defaults to whichever key is set, Gemini first). |
| `LLM_MODEL` | Optional | Override the default extraction model (e.g. `gemini-flash-latest`). |
| `EXTRACTION_ENABLED` | Optional | Set to `false` to disable AI extraction (manual/paste/sample still work). |
| `SESSION_SECRET` | Recommended in prod | Secret for signing auth session cookies (dev fallback used locally if omitted). |
| `SUPABASE_URL` | Optional | Supabase project URL for Postgres persistence & shared extraction cache. |
| `SUPABASE_SERVICE_ROLE_KEY` | Optional | Server-only Supabase service-role key (falls back to local `.data/cramless.db` if omitted). |
| `NEXT_PUBLIC_SITE_URL` | Optional | Canonical public URL for sitemap, robots, and Open Graph metadata. |

> **Note:** Cramless runs fully out of the box without API keys or Supabase—manual entry, pasted tables, the sample timetable, local SQLite auth/profiles, and the scheduling engine all work locally.

### 3. Run the development server

```bash
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## Scripts

| Command | Description |
|---|---|
| `pnpm dev` | Start the Next.js development server |
| `pnpm build` | Create a production Next.js build |
| `pnpm start` | Start the production server |
| `pnpm lint` | Run ESLint and TypeScript type-checking (`tsc --noEmit`) |
| `pnpm test` | Run all Vitest unit and property tests |
| `pnpm test:engine` | Run scheduling engine tests only (`src/engine`) |
| `pnpm check:plan` | Run the schedule invariant checker against fixtures (`scripts/check-plan.ts`) |
| `pnpm eval:extract` | Evaluate timetable extraction accuracy against `fixtures/` (requires LLM API key) |
| `pnpm e2e` | Run Playwright end-to-end tests |

---

## Project Structure

```text
.
├── src/
│   ├── app/                  # Next.js App Router pages & API routes
│   │   ├── page.tsx          # Public landing page (plus /login, /register, /privacy, /offline)
│   │   ├── start/            # Onboarding flow (upload, review, modules, time, generate)
│   │   ├── app/              # Protected workspace: dashboard, calendar, modules, focus, settings
│   │   └── api/              # /api/auth/*, /api/account, /api/profile, /api/extract-timetable
│   ├── components/           # UI primitives, landing sections, onboarding, calendar, PWA
│   ├── config/               # Site metadata and upload/rate limits (src/config/site.ts)
│   ├── engine/               # Pure deterministic scheduling engine & invariant checker
│   ├── lib/                  # ICS export, PDF task-list generator, parsers, helpers
│   ├── schemas/              # Zod schemas (single source of truth for types)
│   ├── server/               # Auth, SQLite/Supabase DB layer, rate limiter, LLM providers
│   ├── store/                # Zustand store & persistence repository
│   ├── styles/               # Design tokens (tokens.css) and landing styles
│   └── workers/              # Web Worker wrapper for off-thread plan generation
├── src-tauri/                # Tauri v2 desktop & mobile wrapper configuration
├── supabase/                 # Postgres schema for Supabase deployment (schema.sql)
├── fixtures/                 # Sample timetable & student profile fixtures for testing
├── scripts/                  # CLI tools for plan invariant checks & extraction evals
├── docs/                     # Product specs, architecture, study science, & design docs
└── .github/workflows/        # CI workflow for macOS, Windows, and Android builds
```

---

## Database & Native App Builds

### Supabase Setup (Production Postgres)
If deploying with Supabase instead of local SQLite, run [`supabase/schema.sql`](./supabase/schema.sql) once in the **Supabase SQL Editor** to create `timetable_cache`, `app_users`, `app_sessions`, and `study_profiles` with row-level security enabled.

### Tauri Native Builds (macOS, Windows, Android)
The [`.github/workflows/build-apps.yml`](./.github/workflows/build-apps.yml) workflow builds native wrappers via Tauri v2 on version tags (`v*`) or manual `workflow_dispatch`:
- **macOS**: Universal `.dmg` (`aarch64-apple-darwin` + `x86_64-apple-darwin`)
- **Windows**: `.exe` / `.msi` installer (`x86_64-pc-windows-msvc`)
- **Android**: Debug or release `.apk`

Set the `CRAMLESS_APP_URL` repository variable (or pass `app_url` on dispatch) to point the native wrapper at your hosted HTTPS deployment.

---

## Documentation

Detailed specifications and design decisions live in [`docs/`](./docs) and [`CLAUDE.md`](./CLAUDE.md):
- [`docs/01-PRODUCT-SPEC.md`](./docs/01-PRODUCT-SPEC.md) — Product scope and user journeys
- [`docs/02-ARCHITECTURE.md`](./docs/02-ARCHITECTURE.md) — System design and API architecture
- [`docs/04-SCHEDULING-ENGINE.md`](./docs/04-SCHEDULING-ENGINE.md) — Scheduling algorithm and invariants
- [`docs/05-STUDY-SCIENCE.md`](./docs/05-STUDY-SCIENCE.md) — Evidence-based study rules
- [`docs/11-DESIGN-SYSTEM.md`](./docs/11-DESIGN-SYSTEM.md) — Design tokens, palettes, and typography
- [`docs/14-DEPLOYMENT-AND-OPERATIONS.md`](./docs/14-DEPLOYMENT-AND-OPERATIONS.md) — Deployment, costs, and privacy
