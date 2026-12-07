---
name: scheduling-engine
description: Use when creating, changing, debugging or tuning anything in src/engine/ (workload estimation, priority weights, feasibility/triage, allocation, sessionization, placement, replanning, invariants) or when a generated study plan looks wrong.
---

# Scheduling engine skill

The engine is the product's core. It must stay **pure, deterministic and verifiable**.

## Before you change anything
1. Read `docs/04-SCHEDULING-ENGINE.md` (algorithm + invariants) and `docs/05-STUDY-SCIENCE.md` (why the rules exist).
2. Run `pnpm test:engine` and `pnpm check:plan` to get a baseline. Save the plan summary output.

## Hard rules
- No imports from React, Next, browser APIs, `fetch`, or `Date.now()`/`new Date()` without args. `now` is a parameter.
- No `Math.random()`. Use the seeded PRNG in `src/engine/rng.ts` keyed on `inputsHash` if you need tie-breaks.
- All tunables live in `src/engine/constants.ts`. Never inline magic numbers.
- Time math uses date-fns-tz in `profile.timezone`. Work in 15-minute slots internally.
- Every new rule gets: a constant, a unit test, and (if it's a guarantee) an invariant in `invariants.ts`.
- Bump `ENGINE_VERSION` (semver) when output changes for the same input.

## Pipeline (keep the order)
normalize → estimateNeed → weigh → reserve → feasibility/triage → allocate (backward lower bounds, forward fill)
→ sessionize → place → explain → verify.

## Invariants checklist (must all pass)
- [ ] No overlaps with blocks, exams, sleep, meals, commitments
- [ ] No module studied after its exam starts
- [ ] Daily study ≤ cap; ≥ 7 h sleep window
- [ ] `ace` modules ≥ floor unless over-capacity warning exists
- [ ] No module over-allocated (> need + final revision + 10%)
- [ ] Each module on ≥ min(3, available days) distinct days
- [ ] Final-revision window before every exam that has a non-exam day before it (or the evening after a back-to-back exam)
- [ ] ≤ 2 consecutive same-module blocks
- [ ] Deterministic for identical inputs
- [ ] Replan never edits past or locked blocks

## Testing recipe
1. Unit test the function you changed with small hand-built inputs (2–3 modules, 3–5 days).
2. Property test with fast-check generators in `src/engine/__tests__/arbitraries.ts` (≥ 1,000 runs locally).
3. Golden fixture: `fixtures/uom-b23s5-dec2026.extracted.json` + `fixtures/profile-it-student.json` — compare
   plan summary (hours per module, final-revision days, health, triage) against `docs/13-TESTING-AND-QA.md §3`.
4. Performance: generate ≤ 300 ms, replan ≤ 150 ms for 12 modules × 60 days (`pnpm bench:engine`).

## Debugging a "weird plan"
- Print the plan with `pnpm check:plan --fixture <file> --verbose` (day-by-day table + reasons per block).
- Check, in order: need estimates (workload) → deadlines (reserve) → feasibility prefix table → backward lower
  bounds for the suspicious module → forward scores on the suspicious day → placement rules.
- If the user-facing explanation doesn't match the behaviour, fix `explain.ts`, not just the UI text.

## Never
- Never call an LLM from the engine. Never "fix" an invariant failure by deleting the invariant.
