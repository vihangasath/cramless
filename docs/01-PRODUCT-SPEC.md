# 01 — Product Spec

## 1. One-liner

Upload your exam timetable → answer a few questions per module → get a realistic, science-backed,
hour-by-hour study plan that finishes your syllabus before each exam and adapts when life happens.

## 2. The problem

University students in exam season typically have 6–10 modules, exams spread over 2–4 weeks, uneven gaps
between papers, and modules that differ wildly in size, difficulty, credits and personal importance.
They plan in their head or in a spreadsheet, under-estimate how long things take (planning fallacy),
over-study the modules they like, cram the night before, and abandon their plan the first time they fall behind.

Existing tools either (a) are generic calendars/to-do apps, (b) are school-level (GCSE/A-level) revision planners
tied to a fixed curriculum, or (c) are AI chat prompts that produce a pretty but un-checked plan that doesn't
add up. None take a real university exam timetable, weigh modules by **credits + personal stance**, and
**triage honestly** when there isn't enough time.

## 3. Target users

| Persona | Situation | What they need |
|---|---|---|
| **Kasun, 3rd-year IT undergrad** (primary) | 9 modules, first exam in 3 weeks, last exam 5 weeks out, a few modules half-covered during the semester | A plan he trusts, that tells him exactly what to do today, and what to deprioritise |
| **Amaya, high achiever** | Wants an A in every 4-credit module, has time | Maximise GPA impact, mock exams, spaced review |
| **Nimal, behind** | Missed lectures, 10 days to first exam | Honest triage: "you can't cover everything — here's the best use of your time" |
| **Repeat/old-syllabus students** | Only 1–3 exams | Quick setup, no wasted steps |

Primary market at launch: Sri Lankan state universities (timetable format like University of Moratuwa — see
`fixtures/uom-b23s5-dec2026.extracted.json`), but nothing is university-specific in the product.

## 4. Core user journey (MVP)

1. **Land** → "Upload your exam timetable" (or "Enter exams manually").
2. **Upload** PDF / image / pasted table → AI extracts all rows.
3. **Pick your programme & modules** — timetables often list many programmes; the student selects theirs
   (auto-filter by programme column if detected) and ticks their modules.
4. **Review** the extracted exams in an editable table (date, time, code, name). Low-confidence cells highlighted.
5. **Describe each module** (one card per module, ~30 s each):
   credits, module type, content size (lectures/slides/pages or upload notes), coverage 0–10,
   difficulty 0–10, stance (ace / solid / pass / drop-if-needed).
6. **Describe your time**: start date, wake/sleep, chronotype, hours per day (normal vs crunch),
   fixed commitments, break style, rest preference.
7. **Generate** → plan reveal: total hours, plan health, triage summary, "why this plan".
8. **Dashboard** daily use: today's sessions, start a focus timer, check in (done / partial / skipped +
   how well it went), exam countdowns, readiness per module.
9. **Replan** automatically suggested when behind, or on demand ("I was sick today").
10. **Export** to calendar (.ics) / print / share image.

## 5. Feature list & priority

### Must have (MVP)
- F1 Timetable upload (PDF, PNG/JPG, screenshot paste from clipboard, pasted text table) + AI extraction.
- F2 Manual exam entry & editing (always available; also the fallback).
- F3 Programme filter + module selection.
- F4 Module questionnaire (credits, type, size, coverage 0–10, difficulty 0–10, stance).
- F5 Availability questionnaire (incl. "I study all day near exams" crunch mode).
- F6 Deterministic scheduling engine with study-science rules + triage + explanations.
- F7 Plan views: Today, Week calendar, Agenda list, Module detail.
- F8 Dashboard with exam countdowns, readiness, plan health.
- F9 Check-ins per session + automatic replanning with change summary.
- F10 Local persistence (IndexedDB), no account needed. Export/import plan JSON.
- F11 Light/dark mode, responsive (mobile-first daily use, desktop setup), accessible.
- F12 .ics export.

### Should have (v1.1)
- F13 Lecture-notes upload → page/slide counting (no AI) → optional AI topic extraction → topic-level sessions.
- F14 Focus mode (timer with Pomodoro/50-10/90-20 presets, session goal, break prompts).
- F15 Drag to move a block; engine re-validates and repairs the rest of the day.
- F16 PWA install + reminders (web push where supported).
- F17 Shareable plan image / print view.

### Could have (v2)
- F18 Accounts + sync across devices (Supabase).
- F19 Topic-level coverage tracking and per-topic confidence.
- F20 Past-paper tracker; mock exam scoring feeds back into stance.
- F21 Study groups / shared timetables by programme ("Your batch uploaded this timetable already").
- F22 Insights: where time went, estimate accuracy (planned vs actual), personalised hours-per-lecture.
- F23 Google Calendar two-way sync.

### Won't do (now)
- Training our own ML model (see `docs/02-ARCHITECTURE.md §6`).
- Content generation (flashcards/quizzes) — maybe later; stay focused on planning.

## 6. Key product decisions

| Decision | Choice | Why |
|---|---|---|
| Who builds the schedule | Deterministic engine | Correct, explainable, free, instant, replannable |
| Where AI is used | Extraction of timetable + topics only | Messy, varied inputs; vision LLM reads scans well |
| Accounts at launch | None; local storage | Lowest friction; privacy; cheaper |
| Coverage input | 0–10 slider with anchored labels | Fast, intuitive (user requirement) |
| Granularity | Time blocks within the day (e.g. 09:00–10:30) | User requirement; makes plan actionable |
| Daily hours | Asked, with crunch-mode near exams | Students do study all day near exams — but with breaks & sleep protected |
| Triage | Explicit, explained, user-adjustable | Trust; "ignore for the greater good" made deliberate |

## 7. Success metrics

- Activation: % of visitors who generate a plan (target > 35% of uploaders).
- Time-to-plan: median < 5 min from landing.
- Extraction accuracy: ≥ 95% of rows correct before user edits on the eval set.
- Retention through exam period: % of users with ≥ 1 check-in on ≥ 50% of days until their last exam.
- Replan usage: users who fall behind and replan vs abandon.
- Self-reported: "I felt more in control" (post-exam micro-survey).

## 8. Non-functional requirements

- Plan generation < 300 ms for 12 modules × 60 days on a mid-range phone.
- Extraction round-trip < 20 s p95; clear progress UI.
- Works offline after first load (except extraction).
- WCAG 2.2 AA. Lighthouse ≥ 90 on all categories.
- No PII stored server-side in MVP; uploaded files never persisted.

## 9. Open questions (track here)

- Do we show GPA impact estimates? (needs grading scheme per university — maybe a settings preset)
- Rest day: enforce a half-day off per week before the exam period? Default on, user can disable.
- Do we support group/batch sharing of extracted timetables (privacy + moderation)?
