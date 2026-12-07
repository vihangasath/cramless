---
name: plan-verification
description: Use before declaring any phase, feature or bug fix done — to verify generated plans against invariants and fixture expectations, run the test suites, and do the visual/accessibility review of changed screens.
---

# Plan verification skill

A task isn't done until it's verified. Follow the relevant sections.

## 1. Always
```bash
pnpm lint && pnpm test
```

## 2. If engine, schemas or store changed
```bash
pnpm test:engine
pnpm check:plan            # all fixtures, prints invariant results
pnpm check:plan --fixture fixtures/profile-it-student.json --verbose
```
- Compare the summary with `docs/13-TESTING-AND-QA.md §3` checkboxes; tick each explicitly in your reply.
- If any invariant fails: fix the engine, don't relax the check.
- If plan output changed intentionally: bump `ENGINE_VERSION`, update golden snapshots, note why in `docs/DECISIONS.md`.

## 3. If UI changed
- Playwright screenshots: 375×812 and 1280×800, light + dark, for each changed route.
  Look at every screenshot yourself and list concrete issues (overlap, truncation, contrast, spacing, hierarchy).
- `pnpm e2e` for affected journeys; axe must report 0 violations.
- Keyboard pass: Tab order, focus visible, Esc closes sheets, Enter/Space work.
- Grep for raw hex in components: none outside token files.

## 4. If extraction changed
- `pnpm eval:extract` — row F1 must not drop on any fixture.
- Error paths still land on manual entry (mock provider: 422, 429, 5xx).

## 5. Report format (end of task)
- What changed (1–3 bullets) · Verification run (commands + pass/fail) · Fixture checklist ticks ·
  Screens reviewed · Known gaps / follow-ups.
