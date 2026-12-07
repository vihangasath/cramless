# 12 — Build Plan (phases + prompts for Claude Code)

Build in this order. Each phase ends with a working, testable app. Paste the **Prompt** block into Claude Code
at the start of each phase. Don't start the next phase until the acceptance criteria pass.

> Tip: start each Claude Code session with "Read CLAUDE.md and docs/12-BUILD-PLAN.md. We are on Phase N."
> Use plan mode for phases 1, 3 and 4.

---

## Phase 0 — Scaffold & design tokens (½ day)

**Prompt**
```
Read CLAUDE.md, docs/02-ARCHITECTURE.md and docs/11-DESIGN-SYSTEM.md.
Scaffold the project: Next.js (latest, App Router, TypeScript strict, src/ dir), pnpm, Tailwind v4, shadcn/ui,
lucide-react, motion, zustand, zod, date-fns + date-fns-tz, vitest + fast-check, @testing-library/react,
playwright, eslint + prettier. Create the folder structure from CLAUDE.md.
Implement src/styles/tokens.css with the token set and palette "A — Focus Indigo" as default plus the other
palettes as [data-palette] variants, light and dark ([data-theme]). Add a ThemeProvider (system/light/dark) and a
hidden /dev/tokens page that renders every token, the module color scale and all button/card/badge variants.
Add the scripts from CLAUDE.md (test:engine and check:plan can be stubs for now).
```
**Accept**: `pnpm dev` runs; `/dev/tokens` shows all palettes in light/dark; lint + typecheck clean.

---

## Phase 1 — Schemas + scheduling engine (2–4 days) — the heart

**Prompt**
```
Read docs/03-DATA-MODEL.md, docs/04-SCHEDULING-ENGINE.md, docs/05-STUDY-SCIENCE.md and the
scheduling-engine skill. Use plan mode first and show me the plan.
1) Implement all Zod schemas in src/schemas/.
2) Implement the engine in src/engine/ exactly as specified (workload, priority, reserve, feasibility, allocate,
   sessions, place, explain, invariants, replan). Pure functions, `now` injected, constants in constants.ts.
3) Load fixtures/uom-b23s5-dec2026.extracted.json + fixtures/profile-it-student.json and generate a plan.
4) Write unit tests per file, property-based tests (fast-check) for the invariants with random inputs,
   and a golden test for the fixture (snapshot the plan summary, not every block).
5) Implement scripts/check-plan.ts that prints a readable day-by-day plan and invariant results.
Do not build UI in this phase.
```
**Accept**: all invariants hold on fixture + 1,000 random cases; `pnpm check:plan` prints a sensible plan;
fixture expectations in docs/13 pass; generation < 300 ms.

---

## Phase 2 — Manual onboarding → plan → calendar (3–4 days)

**Prompt**
```
Read docs/07-ONBOARDING-AND-WORKLOAD.md, docs/08-UI-UX-GUIDELINES.md, docs/09-SCREENS-AND-FLOWS.md and the
ui-design-system skill. Build the onboarding flow WITHOUT AI: /start (manual exam entry table + paste-text stub),
/start/modules (module cards with sliders and live hour estimate), /start/time, /start/generating (reveal).
Persist with zustand + IndexedDB via the repository interface. Run the engine in a Web Worker.
Build /app/calendar with Day, Week and Agenda views showing blocks colored by module and styled by session type.
Block click → side sheet with details, "Why this?" reasons and the technique tip for the session type.
Mobile-first; check 375px and 1280px; light/dark; keyboard; axe clean.
```
**Accept**: a user can type 9 exams, fill module cards, get a plan and browse it; reload keeps everything.

---

## Phase 3 — Dashboard, check-ins, replanning (3–4 days)

**Prompt**
```
Read docs/10-DASHBOARD-SPEC.md and the dashboard-widgets skill. Build /app (Today dashboard) with the widgets
in priority order. Implement check-ins (done / partial slider / skipped + "How did it go?" 1–5) on block cards
and in a daily wrap-up sheet. Implement replan triggers from docs/04 §10 with a confirmation sheet that shows the
diff ("3 sessions moved, 1 added, Embedded Systems reduced by 2 h"). Add "I'm sick today", "Replan now",
undo for 10 s. Add .ics export and JSON export/import in /app/settings.
```
**Accept**: skipping sessions → replan suggestion → diff → applied; past blocks never change; streak & readiness
update; Today view is useful at 375px.

---

## Phase 4 — AI timetable extraction (2–3 days)

**Prompt**
```
Read docs/06-TIMETABLE-EXTRACTION.md and the timetable-extraction skill. Implement /api/extract-timetable with
the LlmProvider interface and the Anthropic implementation (model from env LLM_MODEL, structured JSON output,
Zod validation, one repair retry, normalisation, rate limiting, file-hash cache, kill switch).
Client: dropzone (PDF/image/paste from clipboard/pasted text), preprocessing (text-layer detection, downscale,
EXIF strip), progress states, programme picker, module checklist with elective heuristic, editable review table
with low-confidence highlighting, date-format ambiguity question, clash detection.
Add scripts/eval-extract.ts that runs the provider on fixtures and reports accuracy vs the golden JSON.
```
**Accept**: UoM fixture extracts ≥ 95% correct; failure paths (blurry, wrong file, 429, provider down) all land
on manual entry gracefully.

---

## Phase 5 — Notes upload & topics (2 days, v1.1)

**Prompt**
```
Implement per-module notes upload: count pages/slides locally (pdfjs, JSZip for pptx, mammoth for docx),
estimate lectures, optional AI topic extraction via /api/extract-topics (text only), topic editor (rename,
reorder, merge, weight 1–5, coverage). Feed topics into engine sessions titles. Tests for counting utilities.
```

---

## Phase 6 — Polish: focus mode, motion, PWA, accessibility (3 days)

**Prompt**
```
Read design/DESIGN-IDEAS.md. Build /app/focus/[blockId]: full-screen timer with the block's goal, technique tip,
break prompts, pause, "finish early", auto check-in. Add micro-interactions from DESIGN-IDEAS (respect reduced
motion). Make it a PWA (manifest, icons, offline for app routes). Night-before-exam screen. Print stylesheet for
week view. Run a full accessibility pass (axe + keyboard + screen-reader labels) and Lighthouse ≥ 90.
```

---

## Phase 7 — Accounts & sync (optional, 3–4 days)

**Prompt**
```
Add Supabase auth (email magic link + Google) and a SupabaseRepository implementing PlanRepository with row-level
security. Anonymous users keep local storage; on sign-in, offer to upload local plan. Conflict policy:
last-write-wins per PlanDocument with a version counter; show a notice on conflict.
```

---

## Phase 8 — Landing page & launch (2 days)

**Prompt**
```
Build the landing page from design/DESIGN-IDEAS.md §Landing: hero with live demo plan, 3-step how-it-works,
study-science section with sources, privacy promise, FAQ, footer. SEO metadata, OG image, sitemap. Privacy page.
Set up Vercel envs, rate limiting store, analytics (privacy-friendly), error tracking.
```

---

## Suggested Claude Code workflow

- One phase per branch; commit after each green checkpoint.
- Ask Claude to run `pnpm lint && pnpm test && pnpm check:plan` before every commit.
- For UI, ask it to take Playwright screenshots at 375 and 1280 in light/dark and review them against
  docs/11-DESIGN-SYSTEM.md before saying done.
- Keep a `docs/DECISIONS.md` log of anything that changed from these specs.
