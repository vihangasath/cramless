# 10 — Dashboard Spec (Today `/app`)

The dashboard answers three questions in this order:
1. **What do I do right now?** 2. **How's today going?** 3. **Am I on track for my exams?**

## 1. Widget list (priority order = mobile stacking order)

| # | Widget | Purpose | Data | Size (desktop 12-col) |
|---|---|---|---|---|
| W1 | **Now / Next card** | The single most important element | current or next block, countdown, goal, technique tip | 8 cols, top |
| W2 | **Exam runway** | Countdown to every exam, clusters visible | exams, days until, readiness per module | 12 cols, very top strip (above W1 on desktop) |
| W3 | **Today timeline** | All blocks today with check-in controls | today's blocks + breaks + meals | 8 cols |
| W4 | **Plan health** | Need vs capacity, on-track/behind hours | plan.health, done vs scheduled to date | 4 cols right rail |
| W5 | **Readiness rings** | Per-module progress | per module: done/scheduled hours, coverage | 4 cols right rail |
| W6 | **Replan banner** (conditional) | Suggest replanning when behind | trigger result | 12 cols, under runway |
| W7 | **Streak & focus minutes** | Gentle motivation | streak days, freezes, focus minutes this week | 4 cols |
| W8 | **Upcoming reviews** | Small spaced-review queue | next 3 review blocks | 4 cols |
| W9 | **Week heat strip** | Hours per day this week & next | daily totals | 8 cols |
| W10 | **Quick actions** | I'm sick today · Replan · Add commitment · Export | – | inline menu / FAB on mobile |
| W11 | **Triage notice** (conditional) | Remind what's reduced | plan.triage | collapsible card |
| W12 | **Daily wrap-up** (evening) | Check in remaining blocks, tomorrow preview | unchecked blocks | sheet, auto after last block |

## 2. Widget details

### W1 Now / Next card
- States: **Now** (inside a block): progress bar of elapsed time, "Open focus mode", "Done", "Need 10 more min".
  **Next** (before a block): "Starts in 25 min · 09:00–10:30", "Start now". **Break**: "Break until 10:40 — stand
  up, drink water". **Done for today**: rest message + tomorrow's first block. **Exam day**: exam card (time,
  venue, checklist) + post-exam rest.
- Shows: module color edge, session-type icon + label, title ("Learn: Pumping lemma (L7)"), goal sentence,
  technique tip (collapsible), "Why this?".
- Primary button: Start / Done. Secondary: Skip (→ "Fit it in later?").

### W2 Exam runway
- Horizontal scroll on mobile. Gates = exams with module color, code, "in 14 d". Today marker at left.
- Gate fill = readiness (0–100%). Passed exams become ✓.
- Gap density shows clusters; a cluster gets a small label "4 exams in 4 days".
- Tap → module page.

### W3 Today timeline
- Vertical list with times; breaks/meals as thin muted rows; current time line.
- Each block: checkbox (done), long-press/menu: partial (slider), skip, notes.
- After check: "How did it go?" 1–5 faces (optional, one tap).
- Collapsed past blocks ("3 done ✓") to keep focus on what's next.

### W4 Plan health
- Semicircle gauge: Comfortable / Tight / Over capacity + text: "On track · 2.5 h ahead" or "1.5 h to catch up —
  buffer can cover it".
- Link "See the maths" → sheet with need vs capacity per exam prefix (bar chart).

### W5 Readiness rings
- Grid of small rings (module color): outer = done ÷ scheduled-to-date, inner = coverage/10.
- Sorted by exam date. Tap → module page. Accessible table alternative ("View as list").

### W6 Replan banner
- Copy: "A few sessions didn't happen. I can fit them in without touching your exams' revision days."
  Buttons: **Show me** (diff sheet) · Not now.

### W7 Streak & focus
- "🔥 6-day study streak · 2 freezes left" + "Focus: 11 h 20 m this week".

### W9 Week heat strip
- 14 cells (this + next week), intensity = planned hours, outline = done; exam days with cap icon.
- Recharts or plain CSS grid (prefer CSS for perf).

## 3. Layout

**Desktop (≥ 1024)**
```
┌───────────────────────── W2 Exam runway (12) ─────────────────────────┐
├──────────────── W6 Replan banner (conditional, 12) ───────────────────┤
│ W1 Now/Next (8)                              │ W4 Plan health (4)      │
│ W3 Today timeline (8)                        │ W5 Readiness rings (4)  │
│                                              │ W7 Streak (4)           │
│ W9 Week heat strip (8)                       │ W8 Upcoming reviews (4) │
└──────────────────────────────────────────────┴────────────────────────┘
```

**Mobile (< 640)**: W2 (compact) → W6 → W1 → W3 → W4+W7 (side by side) → W5 → W8 → W9. FAB = W10.

## 4. Widget contract (for implementation)

```ts
// src/components/dashboard/types.ts
export interface WidgetProps { doc: PlanDocument; now: Date; }
// every widget:
// - is a pure function of (doc, now) + local UI state
// - renders a Skeleton while doc is loading
// - has an Empty state and never crashes on missing data
// - exposes an accessible heading (h2) and a "view as list" alternative for visual charts
```

Derived data lives in selectors (`src/store/selectors.ts`), memoised: `selectNowBlock`, `selectTodayBlocks`,
`selectRunway`, `selectHealthToDate`, `selectReadiness`, `selectStreak`, `selectReplanTrigger`.

## 5. Charts conventions

- Module colors from tokens only; neutral gridlines `--border`; labels `--text-muted`; tabular numbers.
- Every chart has a text summary above it ("You studied 34 h this week, 4 h more than last week") and a table
  fallback.
- No pie charts for time (use bars). No 3D. Animate in ≤ 300 ms, off with reduced motion.

## 6. Other pages' dashboard-like views

- **Module page**: ring + numbers, progression stepper, sessions list, topics, triage note.
- **Insights (v2)**: planned vs actual by module type, best focus hours, estimate accuracy, exam outcomes.
