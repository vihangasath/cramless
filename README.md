# Cramless — Claude Code build pack

A complete spec pack for building an exam-timetable → study-schedule web app with Claude Code.
"Cramless" is a working name — rename it in `CLAUDE.md` and later in `src/config/site.ts`.

## How to use

1. Create an empty project folder and copy **everything** from this pack into it (keep the folder structure,
   including the hidden `.claude/` folder).
2. Open the folder in Claude Code. It reads `CLAUDE.md` automatically, and the skills in `.claude/skills/` load
   when relevant.
3. Open `docs/12-BUILD-PLAN.md` and paste the **Phase 0** prompt. Continue phase by phase; don't skip the
   acceptance checks.
4. Open `design/palette-preview.html` in your browser to compare the six color palettes (light/dark) on a mini
   dashboard. When you decide, note it in `docs/DECISIONS.md` and tell Claude Code to set the default palette.
5. Optional: put your real timetable PDF next to its fixture as `fixtures/uom-b23s5-dec2026.pdf` for the
   extraction eval (git-ignore it if you don't want it in the repo).

## What's inside

```
CLAUDE.md                              ← project memory: rules, stack, commands, docs map
docs/
  01-PRODUCT-SPEC.md                   ← problem, users, journey, features (MVP → v2), metrics
  02-ARCHITECTURE.md                   ← system design, API routes, why-not-a-local-model decision
  03-DATA-MODEL.md                     ← Zod schemas for exams, modules, profile, plan, check-ins
  04-SCHEDULING-ENGINE.md              ← the algorithm: workload, priority, triage, allocation, placement, replan, invariants
  05-STUDY-SCIENCE.md                  ← evidence → engine rules & UI rules, technique playbook, references
  06-TIMETABLE-EXTRACTION.md           ← AI extraction pipeline, prompt, schema, validation, eval
  07-ONBOARDING-AND-WORKLOAD.md        ← module questionnaire (credits, type, size, 0–10 coverage…), time questions
  08-UI-UX-GUIDELINES.md               ← principles, accessibility, microcopy, patterns, states
  09-SCREENS-AND-FLOWS.md              ← every screen, flows, wireframes
  10-DASHBOARD-SPEC.md                 ← dashboard widgets, layouts, widget contract, charts
  11-DESIGN-SYSTEM.md                  ← tokens, type, components, session-type styling, theming
  12-BUILD-PLAN.md                     ← 9 phases with paste-ready Claude Code prompts + acceptance criteria
  13-TESTING-AND-QA.md                 ← test strategy, invariants, golden fixture expectations, E2E journeys
  14-DEPLOYMENT-AND-OPERATIONS.md      ← env vars, costs, privacy, runbook, launch checklist
  DECISIONS.md                         ← decision log (fill in as you go)
design/
  COMPETITOR-RESEARCH.md               ← similar apps, what to borrow/avoid, gap matrix, positioning
  COLOR-PALETTES.md                    ← 6 palettes (light+dark, contrast-checked), module colors, brand references
  DESIGN-IDEAS.md                      ← layout directions, signature visuals, micro-interactions, landing page…
  tokens.reference.css                 ← ready-to-use CSS tokens for all palettes (Tailwind v4)
  palette-preview.html                 ← open in a browser: live palette/dark-mode switcher on a mock dashboard
fixtures/
  uom-b23s5-dec2026.extracted.json     ← your timetable, hand-transcribed (all 29 rows, 6 programmes)
  profile-it-student.json              ← example IT student with 9 modules (credits etc. are placeholders)
.claude/skills/
  scheduling-engine/SKILL.md
  timetable-extraction/SKILL.md
  study-science/SKILL.md
  ui-design-system/SKILL.md
  dashboard-widgets/SKILL.md
  plan-verification/SKILL.md
```

## Decisions still open (yours)

- Final name, palette (A–F), typography (T1–T4), layout direction (1–3), signature visual — see `design/`.
- Real module credits for the fixture profile.
- Whether to ship accounts (Phase 7) before or after launch.
