# Competitor & Inspiration Research (Dec 2026)

Goal: learn what similar products do well, what to borrow for UX/UI, and where the gap is.
Sources are linked; feature claims come from the products' own pages/app-store listings or reviews at the time of
research and may change.

## 1. Direct & adjacent products

### MyStudyLife — student planner ([site](https://mystudylife.com/), [App Store](https://apps.apple.com/app/id910639339))
- **What**: classes, homework, exams, reminders, focus timer, widgets, iCal sync; web + mobile; very large user base.
- **Standout UX**: "Upcoming homework, exams and deadlines at a glance"; built "with executive function in mind".
- **Borrow**: at-a-glance upcoming-exams strip; cross-device continuity; widgets idea (PWA later).
- **Avoid**: it's a *planner you fill in* — no automatic study schedule. Dark mode/widgets behind paywall annoyed reviewers.

### Shovel — time-blocking study planner ([site](https://shovelapp.io), [Purdue overview](https://purdue.edu/teaching-learning/programs/sst/assets/Shovel%20-%20Overview.pdf), [Coursicle comparison](https://www.coursicle.com/blog/shovel-vs-coursicle/))
- **What**: estimates study time per task, finds your available study time, and **tells you whether the maths works** before a deadline; "turn due dates into do dates"; syllabus PDF import; "time cushion".
- **Borrow**: the *capacity vs demand* check (our Plan Health gauge); "do dates" language; cushion = our buffer.
- **Avoid**: paid-only after trial; mobile requires desktop setup first. We stay free/instant and mobile-first.

### Motion — AI auto-scheduling calendar ([calendar](https://usemotion.com/calendar), [auto-scheduling docs](https://www.usemotion.com/help/time-management/auto-scheduling))
- **What**: tasks + priorities + deadlines + availability → auto-placed calendar; re-plans when things change; flags at-risk deadlines and over-commitment.
- **Borrow**: "at-risk" alerts; one-tap replan; mental model *Tasks + Constraints + Availability → Schedule* (show it in onboarding).
- **Avoid**: reshuffling "dozens of times a day" — students need a stable plan they can trust; we replan only on triggers and keep tomorrow stable.

### Structured — visual timeline day planner ([site](https://structured.app/visual-planning), [App Store](https://apps.apple.com/app/structured-daily-planner/id1499198946))
- **What**: one vertical timeline per day, color + icon per block, drag & drop, "Replan" swipe for missed tasks, ADHD-friendly, suggestions for free time windows; much-loved check-off sound.
- **Borrow**: **Today view as a vertical timeline** with big icons and colors; swipe-to-replan on a missed block; satisfying (optional) check sound/haptic; dyslexia-friendly font option.
- **Avoid**: blank-page planning — we pre-fill the day for them.

### Seneca Revision Planner ([help article](https://help.senecalearning.com/en/articles/13972891-seneca-revision-planner-your-personalised-ai-study-plan))
- **What**: AI weekly revision plan from subjects + **target grades**, adapts to weekly schedule, ~2-minute setup, prompts when you fall off track, short game/mindful break as reward after daily revision.
- **Borrow**: target grade ↔ our **stance**; setup speed as a headline promise; *reward after completing today's plan* (small celebration / break suggestion).
- **Avoid**: school-only (GCSE/A-level) content tie-in — we're university, any syllabus.

### Save My Exams — Study Planner ([page](https://savemyexams.com/study-tools/study-planner/))
- **What**: day-by-day revision timetable from subjects + exam dates with a **progression from revision notes to mock exams**.
- **Borrow**: make the learn → practice → mock progression *visible* on the module page (stepper).

### Forest — gamified focus timer ([site](https://forestapp.cc/))
- **What**: a tree grows while you focus; leaving the app kills it; forest = record of focused time.
- **Borrow**: focus-mode visual that **grows** during a session; a visual "garden/syllabus map" of completed sessions.
- **Avoid**: punishment mechanics (withered tree) — stressed students don't need loss aversion; we pause gently instead.

### Generic AI planners (Taskade templates, StudyPlannr, Canva AI timetables, student projects)
- [Taskade revision timetable maker](https://www.taskade.com/generate/education/revision-timetable-maker) front-loads weak topics;
  [StudyPlannr](https://www.producthunt.com/posts/study-plannr) builds plans with ChatGPT;
  [Canva](https://www.canva.com/create/timetables/revision/) lets you drag sessions and recolour by subject or confidence;
  a [Devpost project](https://devpost.com/software/study-buddy-mr7f8u) used an SMT solver to regenerate the timetable when students fall behind.
- **Lesson**: LLM-only plans look nice but aren't checked against hard constraints; constraint-based regeneration
  (like the SMT project) is the right idea → our deterministic engine + invariants.
- **Borrow**: "recolour by confidence" → optional calendar color mode *by readiness* instead of by module.

## 2. Design-language inspiration (not competitors)

| Product | What to borrow | Palette notes |
|---|---|---|
| **Duolingo** ([color guide](https://design.duolingo.com/identity/color)) | Streaks with freezes, celebratory micro-interactions, chunky friendly buttons with solid "pressed" shadows, mascot-free friendliness | Feather green `#58CC02`, Macaw `#1CB0F6` |
| **Linear** | Dark-mode-first polish, Cmd+K command palette, keyboard shortcuts, restrained single accent | Indigo `#5E6AD2` on near-black |
| **Notion** | Calm neutral chrome so content colors pop; gentle typography | Ink `#37352F`, `#F6F5F4` |
| **Todoist** | Priority dots with clear labels; warm white; quick-add natural language | P1 `#E44332`, P2 `#FA8A00`, P3 `#246FE0` |
| **Headspace** | Warm, rounded, anti-anxiety tone for the night-before-exam screen and empty states | Orange/yellow/warm paper |
| **Quizlet** | Study-buddy friendliness; periwinkle-blue primary on soft grey | `#4255FF`, `#F6F7FB` |

## 3. Feature gap matrix

| Capability | MyStudyLife | Shovel | Motion | Structured | Seneca | **Cramless** |
|---|---|---|---|---|---|---|
| Upload exam timetable (scan/PDF/screenshot) | – | syllabus PDF | – | – | – | **✓ AI extraction + review** |
| Multi-programme timetable filter | – | – | – | – | – | **✓** |
| Credits / GPA weighting | – | – | priority | – | target grade | **✓ credits × stance** |
| Honest triage when time is short | – | warns | warns | – | – | **✓ explained, adjustable** |
| Auto time-blocked schedule | – | partial | ✓ | manual | weekly | **✓ hour-by-hour** |
| Study-science session types (spacing, retrieval, mocks) | – | – | – | – | partial | **✓** |
| Replan on missed sessions | – | manual | ✓ (constant) | swipe | prompts | **✓ triggered, stable, diffed** |
| Free, no account | freemium | paid | paid | freemium | free | **✓ (local-first)** |

## 4. Positioning

> **"Drop in your exam timetable. Get a plan that actually adds up."**
> The only study planner that reads your real university timetable, weighs modules by credits and what you care
> about, tells you honestly what fits, and rebuilds the plan when life happens — free, no sign-up.

## 5. UX takeaways (ranked)

1. **Show the maths** (Shovel): capacity vs need, before and after generating.
2. **Timeline Today view** (Structured): big, colorful, icon-led, one tap to start/finish.
3. **Stable plans, explicit replans** (anti-Motion): never surprise-move tomorrow.
4. **Fast setup is a feature** (Seneca): target < 5 minutes, defaults everywhere.
5. **Gentle gamification** (Duolingo/Forest minus guilt): streak freezes, growth visuals, celebrations.
6. **Calm chrome, colorful content** (Notion/Linear): neutral UI; module colors carry meaning.
7. **Explain everything**: "Why this?" on every block builds trust in an automated plan.
