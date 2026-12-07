# CLAUDE.md — Cramless (working name)

> Project memory for Claude Code. Read this first, every session.
> "Cramless" is a placeholder product name. It lives in `src/config/site.ts` only — never hard-code it elsewhere.

## What we are building

A public web app where a university student uploads their **exam timetable** (PDF, screenshot, or pasted table),
answers a short questionnaire about each module (credits, type, size, how much they've covered, how hard it is,
how much it matters to them), and gets a **day-by-day, time-blocked study schedule** that covers the syllabus
before each exam — built on proven study science — and **re-plans itself** when they fall behind.

Full spec: `docs/01-PRODUCT-SPEC.md`. If anything in this file conflicts with a doc, this file wins; tell the user.

## Golden rules

1. **The scheduler is plain, deterministic TypeScript — never an LLM.** Same inputs → same plan. It lives in
   `src/engine/` with zero React/Next/network imports. See `docs/04-SCHEDULING-ENGINE.md`.
2. **LLMs are used only for reading messy inputs**: timetable extraction and (optionally) lecture-notes topic
   extraction. Every LLM output is validated with Zod and shown to the user for confirmation before use.
3. **Validate at every boundary** with Zod (`src/schemas/`). Types are inferred from schemas, not duplicated.
4. **Design tokens only.** No raw hex values, no arbitrary Tailwind colors in components. Use the CSS variables
   defined in `src/styles/tokens.css` (see `docs/11-DESIGN-SYSTEM.md`).
5. **Accessibility is a requirement, not polish**: WCAG 2.2 AA, keyboard-first, color never the only signal,
   `prefers-reduced-motion` respected.
6. **Engine changes need tests.** Run `pnpm test:engine` and the invariant checker before you say you're done.
7. **Be kind in copy.** The user is a stressed student. No guilt, no shame, no red walls. See microcopy rules in
   `docs/08-UI-UX-GUIDELINES.md`.
8. Uploaded files are processed and discarded. Never log file contents or personal data.

## Tech stack

| Concern | Choice |
|---|---|
| Framework | Next.js (App Router, latest stable) + React + TypeScript `strict` |
| Styling | Tailwind CSS v4 + CSS variables (tokens) + shadcn/ui (Radix primitives) |
| Icons | lucide-react |
| Motion | `motion` (Framer Motion) — respect reduced motion |
| State | Zustand (+ `persist` to IndexedDB via `idb-keyval`) for MVP; repository interface so storage can swap to a DB |
| Validation | Zod |
| Dates | date-fns + date-fns-tz (all engine math in the user's IANA timezone) |
| Charts | Recharts |
| Drag & drop | dnd-kit |
| Files | react-dropzone, pdfjs-dist (page count/text), JSZip (pptx slide count) |
| Calendar export | `ics` |
| LLM | `@anthropic-ai/sdk` on the server only (model from `LLM_MODEL` env); provider interface in `src/server/llm/` |
| Tests | Vitest (+ fast-check for property tests), Testing Library, Playwright, axe-core |
| Deploy | Vercel |
| Later (Phase 7) | Supabase (auth + Postgres) behind the same repository interface |

Check the current docs of any library before using an API you are unsure about. Do not pin to APIs from memory.

## Commands

```bash
pnpm dev               # run the app
pnpm build             # production build
pnpm lint              # eslint + typescript
pnpm test              # all unit tests
pnpm test:engine       # engine unit + property tests only
pnpm check:plan        # run invariant checker on fixtures (scripts/check-plan.ts)
pnpm bench:engine      # engine performance benchmark
pnpm eval:extract      # timetable extraction accuracy vs fixtures (real provider, needs API key)
pnpm e2e               # playwright
```

## Folder structure

```
src/
  app/                    # Next.js routes (see docs/09-SCREENS-AND-FLOWS.md)
    (marketing)/          # landing page
    (app)/                # onboarding, dashboard, calendar, module pages
    api/extract-timetable/route.ts
    api/extract-topics/route.ts
  components/
    ui/                   # shadcn primitives (themed via tokens)
    dashboard/            # dashboard widgets (docs/10-DASHBOARD-SPEC.md)
    onboarding/           # wizard steps
    calendar/             # day/week/agenda views
    focus/                # focus timer
  engine/                 # PURE scheduling engine (no framework imports)
    workload.ts  priority.ts  feasibility.ts  allocate.ts  sessions.ts
    place.ts  replan.ts  explain.ts  invariants.ts  index.ts
  schemas/                # Zod schemas = source of truth for types
  server/llm/             # provider interface + Anthropic implementation + prompts
  lib/                    # file parsing, ics export, utils
  store/                  # zustand stores + repository interface
  styles/tokens.css       # design tokens (light/dark, palettes)
  config/site.ts          # product name, limits, feature flags
fixtures/                 # sample timetables + profiles (used by tests)
scripts/check-plan.ts     # invariant checker CLI
```

## Docs map — read the relevant one before working on an area

| Working on… | Read |
|---|---|
| Scope, features, user stories | `docs/01-PRODUCT-SPEC.md` |
| Architecture, APIs, storage | `docs/02-ARCHITECTURE.md`, `docs/03-DATA-MODEL.md` |
| Scheduling algorithm | `docs/04-SCHEDULING-ENGINE.md` + skill `scheduling-engine` |
| Study-science rules | `docs/05-STUDY-SCIENCE.md` + skill `study-science` |
| Timetable upload / AI extraction | `docs/06-TIMETABLE-EXTRACTION.md` + skill `timetable-extraction` |
| Module questionnaire, notes upload | `docs/07-ONBOARDING-AND-WORKLOAD.md` |
| UX principles, copy, a11y | `docs/08-UI-UX-GUIDELINES.md` + skill `ui-design-system` |
| Screens and flows | `docs/09-SCREENS-AND-FLOWS.md` |
| Dashboard widgets | `docs/10-DASHBOARD-SPEC.md` + skill `dashboard-widgets` |
| Tokens, palettes, components | `docs/11-DESIGN-SYSTEM.md`, `design/COLOR-PALETTES.md` |
| What to build next | `docs/12-BUILD-PLAN.md` |
| Testing | `docs/13-TESTING-AND-QA.md` + skill `plan-verification` |
| Deploy, env, costs, privacy | `docs/14-DEPLOYMENT-AND-OPERATIONS.md` |
| Design inspiration | `design/COMPETITOR-RESEARCH.md`, `design/DESIGN-IDEAS.md`, `design/palette-preview.html` |

## Glossary

- **Module** — a course with one exam (e.g. CM3311 Artificial Intelligence).
- **Stance** — how much the student cares about a module: `ace` | `solid` | `pass` | `drop-if-needed`.
- **Coverage** — 0–10 self-rating of how much of the module is already learned.
- **Need** — estimated study hours still required for a module.
- **Block** — one scheduled study session (default 90 min) of one session type for one module.
- **Session types** — `learn`, `practice`, `review`, `mock`, `final-revision`, `buffer`.
- **Triage** — what the engine does when there isn't enough time: reduce low-priority modules first, transparently.
- **Replan** — re-running the engine from "now" using check-in data, keeping completed work frozen.

## Definition of done (every task)

- Types check, lint passes, relevant tests pass (add tests for new logic).
- UI work: checked in light + dark mode, at 375px and 1280px wide, keyboard-navigable, no axe violations.
- Engine work: `pnpm check:plan` passes on all fixtures.
- Update the relevant doc if you changed behaviour.
