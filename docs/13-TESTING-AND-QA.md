# 13 — Testing & QA

## 1. Test pyramid

| Level | Tool | Scope |
|---|---|---|
| Unit | Vitest | engine functions, utils (dates, file counting, ics), schema edge cases |
| Property | fast-check | engine invariants on random modules/exams/profiles |
| Golden | Vitest snapshots | fixture plan summaries (per module hours, day kinds, triage) |
| Component | Testing Library | onboarding controls, check-in sheet, block card states |
| E2E | Playwright | full journeys on desktop + mobile viewport |
| Accessibility | axe-core (Playwright) + manual keyboard/screen reader | every route |
| Visual | Playwright screenshots (375/1280 × light/dark) | key screens; review on UI PRs |
| Extraction eval | `scripts/eval-extract.ts` | real provider vs golden JSON |

## 2. Engine invariants (property tests)

Generators: 1–12 modules; exams 1–60 days ahead, 1–3 h, random times 08:00–17:00, some same-day pairs;
credits 0–4; coverage/difficulty 0–10; random stances; profiles with caps 2–12 h, random commitments.
For every generated input assert all invariants in `docs/04-SCHEDULING-ENGINE.md §11`, plus:
- determinism: `generatePlan(x)` deep-equals `generatePlan(x)`;
- monotonicity: increasing daily cap never reduces any module's scheduled hours;
- monotonicity: raising a module's stance never reduces its scheduled hours;
- replan with no check-ins and `now = planStart` ≈ original plan (same per-day module hours ±15 min).

## 3. Golden fixture: UoM B23S5, IT student

Input: `fixtures/uom-b23s5-dec2026.extracted.json` filtered by `fixtures/profile-it-student.json`
(9 modules: CM3311, IN3510, IS3610, CM3211, IN3101, IN3210, IN3111, CM3131, IN3700; planStart 2026-12-07;
normal 8 h, crunch 10 h; Asia/Colombo).

Expected:
- [ ] No study block for any module after its exam start.
- [ ] Final revision: 27 Dec → CM3311; 29 Dec → IN3510; 31 Dec → IS3610 (+ ≤ 90 min review morning 1 Jan before 13:00 exam);
      3 Jan → CM3211; 6 Jan → IN3101; **evening of 7 Jan → IN3210** (back-to-back); 10 Jan → IN3111;
      **evening of 11 Jan → CM3131** (back-to-back); 13 Jan → IN3700.
- [ ] 2 h rest after each exam.
- [ ] By end of 10 Jan, IN3111, CM3131, IN3700 each have ≥ 70% of `need` done (cluster pre-load).
- [ ] No day > 10 h of study; normal days (before 21 Dec, i.e. outside the 7-day crunch window) ≤ 8 h;
      half rest day on Sundays 13 Dec and 20 Dec (not on 27 Dec — crunch day + final revision).
- [ ] Every module appears on ≥ 3 distinct days; CM3311 (first exam) appears on ≥ 8 days.
- [ ] Health status reported and triage list empty or explained.

## 4. E2E journeys (Playwright)

1. **Happy path (manual)**: start → add 3 exams → module cards → time → generate → Today shows next block.
2. **Happy path (upload, mocked provider)**: upload fixture → programme picker selects "BScHons (IT)" →
   electives unticked → tick 2 electives → review → generate.
3. **Low confidence row**: mocked response with one row at 0.5 → row highlighted → must confirm.
4. **Clash**: two selected exams overlap → blocking message → fix → continue.
5. **Behind → replan**: skip 3 blocks → banner → diff sheet → apply → past blocks unchanged.
6. **Sick day**: tap "I'm sick today" → today cleared → plan shifted → undo works.
7. **Over capacity**: 9 modules, 5 days, 4 h/day → triage preview shown before generation.
8. **Persistence**: reload → same plan; export JSON → reset → import → same plan.
9. **Mobile**: all of the above at 375 × 812.

## 5. Manual QA checklist (each release)

- [ ] Light & dark mode on every screen; all palettes on `/dev/tokens`.
- [ ] Keyboard only: complete onboarding and a check-in.
- [ ] Screen reader (VoiceOver/NVDA): calendar blocks announce module, type, time, status.
- [ ] Reduced motion: no parallax/confetti; transitions become fades.
- [ ] 200% zoom: no clipped content.
- [ ] Copy review: no guilt language (search for "failed", "behind!", "you missed").
- [ ] Offline: app routes load; extraction shows friendly offline message.

## 6. Performance budgets

- JS for `/app` route ≤ 200 KB gz (excluding lazy chunks).
- LCP ≤ 2.0 s on 4G mid-range; INP ≤ 200 ms.
- Engine: generate ≤ 300 ms, replan ≤ 150 ms (12 modules × 60 days) on a mid-range phone (CPU throttle 4× in CI).
