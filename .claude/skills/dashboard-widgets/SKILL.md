---
name: dashboard-widgets
description: Use when building or changing the Today dashboard (/app), its widgets (Now/Next card, exam runway, timeline, plan health gauge, readiness rings, streak, heat strip, replan banner), selectors that derive dashboard data, or charts anywhere in the app.
---

# Dashboard widgets skill

Spec: `docs/10-DASHBOARD-SPEC.md` (widget list, priority order, layouts, contract). Design ideas for visuals:
`design/DESIGN-IDEAS.md §2–3`.

## Widget contract
- Signature: `({ doc, now }: WidgetProps) => JSX` + local UI state only. Derived data comes from memoised
  selectors in `src/store/selectors.ts` (add one per new derived value; unit-test it with fixture docs).
- `now` is injected (from a `useNow(intervalMs)` hook) so widgets are testable with fixed times.
- Each widget renders: skeleton (same shape), empty state, error boundary fallback, and an `h2` heading.
- Visual charts/rings/gauges have an accessible text summary and a "View as list" table alternative.

## Priority & layout
- Mobile stacking order = priority order in the spec. The Now/Next card must be visible without scrolling at
  375×812 (runway may be compact).
- Desktop: 12-col grid, main 8 / rail 4. Runway full width at the top.

## Data rules
- Times displayed in profile timezone with tabular numbers; relative + absolute for exams.
- Readiness: outer = done ÷ scheduled-to-date; inner = coverage/10. Never show 0% with red — use neutral track.
- Plan health colors: comfortable = success, tight/over = warning. Never danger.
- Replan banner only when `selectReplanTrigger` returns a trigger; dismissal persists until the trigger changes.

## Charts
- Recharts or CSS; module colors via tokens; gridlines `--border`; labels `--text-muted`; ≤ 300 ms animation;
  disabled with reduced motion. No pies for time, no 3D.

## Test checklist
- [ ] Fixed-time tests: before first block, during a block, during a break, after last block, exam day, after last exam.
- [ ] Empty doc, doc without plan, plan with triage, over-capacity plan.
- [ ] Screenshots 375/1280 × light/dark; axe clean.
