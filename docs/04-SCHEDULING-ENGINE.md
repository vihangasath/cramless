# 04 — Scheduling Engine

The engine turns `{ profile, modules, exams, checkIns?, now }` into a `Plan`. It is **pure, deterministic,
framework-free TypeScript** in `src/engine/`. No randomness (if tie-breaking needs it, use a seeded PRNG keyed on
`inputsHash`). No network. No dates from `new Date()` inside the engine — `now` is an input.

```
generatePlan(input) =
  1. normalize        → timeline of days & free slots
  2. estimateNeed     → hours per module (workload.ts)
  3. weigh            → priority weight per module (priority.ts)
  4. reserve          → exams, post-exam rest, final-revision windows, sleep, meals, commitments
  5. feasibility      → EDF prefix check; triage if needed (feasibility.ts)
  6. allocate         → hours per module per day (allocate.ts) — backward lower bounds + forward fill
  7. sessionize       → split each module's daily hours into typed sessions (sessions.ts)
  8. place            → put sessions into clock-time blocks within each day (place.ts)
  9. explain          → reason codes per block, plan health, warnings (explain.ts)
 10. verify           → run invariants (invariants.ts) — throw in dev, report in prod
```

All constants below live in `src/engine/constants.ts` so they can be tuned and tested.

---

## 1. Time model

- Granularity: **15-minute slots**. Blocks are multiples of slots.
- For each date from `profile.planStart` to the last exam date:
  - Day window = `[wakeTime + 30 min, sleepTime − 45 min]` (morning routine & wind-down protected).
    A bedtime after midnight extends the day past 24:00: with 09:00–02:00 the window is 09:30–01:15 and a 00:30
    session belongs to the evening before (stored as minute 1470 of that day; `studyParts()` maps a moment back).
  - Subtract meals, commitments, exam times, travel buffer around exams (60 min before, 30 min after).
  - Resulting free intervals = raw availability.
- **Daily cap**:
  - `normalMaxHours` normally.
  - `crunchMaxHours` if the day is within `crunchWindowDays` of *any* upcoming exam.
  - Exam day: cap = `min(crunchMaxHours, 5)` (post-exam fatigue); afternoon exams leave the morning for light review only.
  - Rest half-day (if enabled, only on days that are *not* crunch days): cap halved on `restWeekday`.
- **Usable capacity** = min(free minutes × focusEfficiency, cap) where focusEfficiency accounts for breaks
  inside the block style (25/5 → 0.83, 50/10 → 0.83, 90/20 → 0.82).
- **Buffer**: reserve `bufferRatio` (default 12%) of each day's capacity as a `buffer` block (planning-fallacy
  protection). Buffer is the first thing consumed by replans.

## 2. Workload estimation (`workload.ts`)

Constants (hours per unit, tunable, later personalised from actuals):

| type | h / lecture | min / slide | min / page | practice ratio | review ratio |
|---|---|---|---|---|---|
| theory | 1.0 | 1.2 | 3 | 0.15 | 0.15 |
| math | 1.6 | 2.5 | 6 | 0.35 | 0.15 |
| programming | 1.4 | 2.0 | 4 | 0.30 | 0.12 |
| mixed | 1.3 | 1.8 | 4 | 0.25 | 0.15 |
| memorization | 1.1 | 1.5 | 3.5 | 0.20 | 0.20 |
| practical | 1.2 | 1.5 | 3.5 | 0.25 | 0.12 |

```
base =
  hoursOverride                                      if present
  else mean of available estimates among:
       lectureCount × hPerLecture[type]
       slideCount × minPerSlide[type] / 60
       pageCount × minPerPage[type] / 60
  else credits × 6   (fallback; flagged as low-confidence in UI)

coverageLeft     = 1 − coverage / 10
difficultyFactor = 0.75 + 0.05 × difficulty            // 0 → 0.75, 5 → 1.0, 10 → 1.25
pastPaperFactor  = pastPapersAvailable > 0 ? 1.0 : 0.7

learn    = base × coverageLeft × difficultyFactor
practice = base × practiceRatio[type] × pastPaperFactor × difficultyFactor × (0.5 + 0.5 × coverageLeft)
review   = max(1.5, base × reviewRatio[type])           // even "covered" material needs retrieval
mock     = (stance ∈ {ace, solid} && pastPapersAvailable > 0) ? examDurationHours : 0
need     = round15(learn + practice + review + mock)
finalRevision = reserved separately (§4), not part of `need`
```

Sanity example (CM3311 AI, mixed, 12 lectures, coverage 3, difficulty 6, 3 past papers, stance solid, 3 h exam):
base 15.6 → learn 11.5, practice 3.4, review 2.3, mock 3 → **need ≈ 20.25 h** (+ final revision day).

## 3. Priority weight (`priority.ts`)

```
creditWeight     = credits > 0 ? credits / mean(credits of modules with credits > 0) : 0.5
stanceMultiplier = { ace: 1.35, solid: 1.0, pass: 0.7, "drop-if-needed": 0.35 }
weight           = creditWeight × stanceMultiplier

floorRatio       = { ace: 1.0, solid: 0.85, pass: 0.55, "drop-if-needed": 0.0 }
floor            = need × floorRatio                     // minimum hours we try to protect under triage
```

`pass` modules under triage are shifted toward **high-yield** sessions (past papers, key topics) — see §7.

## 4. Reservations (`reserve` step)

For each exam E (sorted by start):
1. **Exam block** (type: none, rendered as exam) + 60 min before (travel/settle) + 30 min after.
2. **Post-exam rest**: 2 h free after an exam (no blocks). Engine adds a "Rest — you earned it" item.
3. **Final revision window** for E:
   - If the full day before E has no other exam → that whole day (up to cap) is `final-revision` for E.
   - If the day before E *is* another exam day (back-to-back, e.g. 11→12→13→14 Jan) → final revision for E is
     the **evening after the previous exam** (after the 2 h rest), capped at 4 h.
   - If E is in the afternoon → also a light 60–90 min `review` on the morning of E (no new material).
   - Final revision hours = clamp(need × 0.25, 3, cap) — they are *additional* to `need`.
4. These reservations are fixed before allocation. Their module's **deadline** for regular study = the start of
   its final-revision window.

## 5. Feasibility & triage (`feasibility.ts`)

Earliest-Deadline-First prefix check (necessary & sufficient for single-resource deadline scheduling):

```
sort modules by deadline ascending
for k in 1..n:
  demand(k)   = Σ need_i  for i ≤ k  (remaining need after check-ins)
  capacity(k) = Σ usable capacity of all days before deadline_k, excluding reservations & buffer
  if demand(k) > capacity(k): deficit_k = demand(k) − capacity(k)
```

If any deficit:
1. Within the violating prefix, reduce modules in order of **lowest weight-per-hour** first
   (`weight / need`), each down to its `floor`, until the deficit is gone.
2. If still infeasible at floors → release buffer in that prefix (down to 5%).
3. If still infeasible → mark `health.status = "over-capacity"`, keep the floors for `ace` only, scale others
   proportionally to weight, and emit warnings with concrete options:
   - "Add 1.5 h/day for the next 9 days (crunch mode)"
   - "Move ‘Embedded Systems’ to *drop-if-needed*"
   - "Your plan covers 78% of the work — here's what's reduced"
4. Every reduction is recorded in `plan.triage[]` with a human reason.

Health: `comfortable` if total slack ≥ 15%, `tight` if 0–15%, `over-capacity` if triage below `need` happened.

## 6. Allocation — hours per module per day (`allocate.ts`)

Goal: meet every deadline (hard), spread each module over many days (spacing), interleave 2–3 modules/day,
put more weight on modules whose exam is near *and* on high-weight modules, avoid all-nighters.

### 6.1 Backward pass — lower bounds (guarantees deadlines)
Process days from the last day backwards, filling each day's capacity As-Late-As-Possible with modules ordered
by latest deadline first (reverse EDF). This yields, for each module m and day d, `mustHaveDoneBy[m][d]` — the
cumulative hours m must have received by the end of day d for the remainder to still fit. These are **lower
bounds**, not the plan.

### 6.2 Forward pass — actual allocation
```
for each day d (ascending):
  cap = usable capacity(d) − buffer(d) − reserved(d)
  // 1) forced hours (never miss a deadline)
  for m: forced[m] = max(0, mustHaveDoneBy[m][d] − done[m])
  assign forced first (if Σforced > cap → engine bug; invariant failure)
  // 2) fill remaining capacity by score
  candidates = modules with remaining > 0 and deadline > d
  score[m] = weight[m]^0.6 × urgency[m] × spacingBonus[m] × varietyPenalty[m]
    urgency[m]      = remaining[m] / max(1, capacityBetween(d, deadline[m]))      // share of future time needed
    spacingBonus[m] = 1.25 if m not studied in last 2 days, 1.0 otherwise
    varietyPenalty  = 0.6 if m already got ≥ 50% of today's cap
  pick top modules by score until day has 2–3 modules (MAX_MODULES_PER_DAY = 3; 4 in crunch if many exams)
  distribute remaining cap ∝ score, in 30-min quanta, min 60 min per chosen module per day
  update done / remaining
```

### 6.3 Exam-cluster pre-loading
When ≥ 3 exams fall within 4 days (e.g. 11, 12, 13, 14 Jan), the backward pass naturally front-loads those
modules. Additionally require each clustered module to have ≥ 70% of its `need` done before the cluster starts
(soft target, raises its urgency by ×1.3 in the 10 days before the cluster).

## 7. Sessionization — what kind of study (`sessions.ts`)

Each module's daily hours are split into typed sessions. The mix shifts as its exam approaches
(`t = days until deadline / days in horizon for that module`):

| Phase for the module | learn | practice | review | notes |
|---|---|---|---|---|
| Early (t > 0.6) | 70% | 15% | 15% | new material first, in topic order |
| Middle (0.25 < t ≤ 0.6) | 45% | 35% | 20% | start past-paper style questions |
| Late (t ≤ 0.25) | 15% | 55% | 30% | retrieval & problems; `mock` placed 2–4 days before exam |
| Final revision window | – | – | – | `final-revision` blocks: mixed recall, weak topics, formula sheets |

**Spaced reviews**: every `learn` block on day D schedules a 30-min `review` of the same topics on D+1, D+3 and
D+7 (if before deadline). Reviews are small and slot into low-energy times. Overlapping reviews of the same module
merge.

**Math/programming modules** get practice earlier (min 25% practice from the start): skills need doing, not reading.

**Pass / drop-if-needed under triage**: replace `learn` with `practice` on past papers / high-weight topics first
("high-yield mode"); topics with lowest weight are dropped first and listed in the module page.

**Topics** (when available): learn blocks consume topics in order, sized by `weight`; titles become
"Learn: Search algorithms (L4)". Without topics: "Learn: Lectures 4–5" by proportional lecture count.

## 8. Placement — clock times (`place.ts`)

Energy curve by chronotype (relative focus, used to order blocks):

| hour band | morning | neutral | evening |
|---|---|---|---|
| wake+0.5 → 11:30 | **high** | high | medium |
| 11:30 → 14:00 | medium | medium | medium |
| 14:00 → 16:00 | low (post-lunch dip) | low | medium |
| 16:00 → 19:00 | medium | high | **high** |
| 19:00 → sleep−1 | low | medium | high |

Rules (hard = must, soft = prefer):
- H1 Blocks only inside free intervals; never overlap; never inside sleep, meals, commitments, exams.
- H2 No study for module m after m's exam start.
- H3 Max **2 consecutive blocks** of the same module; max **3 consecutive blocks** total before a long break (30 min).
- H4 Break after every block per block style (5/10/20 min); long break every 3 blocks.
- H5 Last block ends ≥ 45 min before sleep; nothing heavier than `review` in the final hour.
- H6 Day total ≤ day cap.
- S1 Hardest work (math/programming `learn`, high difficulty) in high-energy bands.
- S2 `review` blocks in low-energy bands or as the first 30 min of the day (warm-up retrieval).
- S3 Alternate dissimilar types/modules (math ↔ theory) between consecutive blocks.
- S4 `mock` blocks use the exam's real time of day when possible (e.g. 09:00–12:00).
- S5 `buffer` block placed late afternoon (absorbs overruns) — labelled "Flex time".
- S6 Keep blocks on the same clock times day to day where possible (routine/habit).

Block length by style: pomodoro → 50 min units (2×25+5), deep → 60 min (50+10), ultradian → 110 min (90+20).
Blocks display the study time and the break separately.

## 9. Explanations (`explain.ts`)

Every block carries `reasons: ReasonCode[]`, rendered by the UI as plain-language "Why this?" text:

| code | UI text (template) |
|---|---|
| `EXAM_SOON` | "{module} exam is in {n} days" |
| `HIGH_WEIGHT` | "{credits} credits and you want to {stance}" |
| `SPACED_REVIEW` | "Quick recall of what you learned {n} day(s) ago — strengthens memory" |
| `INTERLEAVE` | "Switching subjects keeps your brain fresh" |
| `PEAK_ENERGY` | "Hard material at your best time of day" |
| `CLUSTER_PRELOAD` | "4 exams in 4 days later — getting ahead now" |
| `FINAL_REVISION` | "Day before the exam: recall, weak spots, early night" |
| `MOCK` | "Timed past paper at the real exam time" |
| `HIGH_YIELD` | "Short on time: focusing on what earns the most marks" |
| `BUFFER` | "Flex time for overruns — use it to catch up or rest" |

## 10. Replanning (`replan.ts`)

```
replan(doc, now) →
  1. Apply check-ins: done[m] += planned minutes × completedFraction (by session type)
     - learn progress raises effective coverage: coverage' = coverage + 10 × learnDone / learnNeedAtStart
     - understanding ≤ 2 on a block → add a 30-min review of those topics (+ difficulty +1, capped)
  2. Freeze: all blocks that started before `now`, plus blocks that are `locked` or checked in — on any day,
     including sessions checked in ahead of time. Frozen blocks still ahead are busy time with a 30-min break on
     each side, count against their day's cap, and any final revision / morning review they cover isn't reserved again
  3. Recompute need from remaining work; rerun steps 4–10 from `now` (rounded up to next 15-min slot)
  4. Stability: prefer previous plan's module-per-day assignment for the next 24 h (penalty for moving);
     never move tomorrow's first block unless necessary
  5. Return { plan, diff } where diff = { moved, added, removed, triageChanged[], healthBefore, healthAfter }
```

Triggers (UI asks before applying, except "I'm sick today" which applies immediately):
- ≥ 2 sessions skipped today, or behind by > 3 h on any module vs plan.
- Profile/availability changed, exam added/moved/removed, module edited.
- "I'm sick / lost today" → today's capacity = 0 → replan.
- Daily at first open: silently roll forward any unchecked past blocks as "unknown" and ask to check in.

## 11. Invariants (`invariants.ts`) — must always hold

1. No block overlaps another block, an exam, sleep, meals or commitments.
2. No block for module m starts after m's exam start.
3. Each day's study minutes ≤ that day's cap; sleep window ≥ 7 h every night.
4. Each module with stance `ace` receives ≥ its floor unless `health = over-capacity` and a warning exists.
5. Σ scheduled hours for m ≤ need_m + finalRevision_m + 10% (no over-allocation).
6. Every module with an exam ≥ 3 days after planStart appears on ≥ min(3, available days) distinct days.
7. Every exam with a non-exam day before it has a final-revision window for that module.
8. Max consecutive same-module blocks ≤ 2.
9. Plan is identical for identical inputs (hash test).
10. Replan never alters blocks that ended before `now` or are `locked`.

`scripts/check-plan.ts` runs these on every fixture; CI fails on violation.

## 12. Edge cases

| Case | Behaviour |
|---|---|
| Two exams same day (AM + PM) | PM module gets final revision the evening before + 60 min review at lunch |
| Exam already past | Ignore module, show "Completed" |
| Exam within 24 h of planStart | Only final-revision/high-yield for it; warning |
| Exam clash (overlapping times) | Block generation; ask user to fix in review table |
| Coverage 10 | need = review + practice + mock only |
| Credits 0 (non-GPA) | creditWeight 0.5; default stance `pass` suggested |
| No content size given | fallback base = credits × 6, flagged "estimate — refine for a better plan" |
| Very long horizon (> 60 days) | normal-mode cap; schedule weekly rest; reviews scale to +14 days |
| Zero capacity day (sick) | everything after shifts; triage re-evaluated |
| Timezone change mid-plan | plan stays in profile timezone; UI shows local time if different with notice |

## 13. Calibration & future learning

- Store planned vs actual minutes per module type (check-ins/focus timer) → after 5+ check-ins, adjust the user's
  personal `hPerLecture` multiplier (bounded 0.6×–1.6×) and show "Your estimates are now personalised".
- Keep constants versioned (`engineVersion`); a plan records the version that produced it.

## 14. Test fixture expectations (UoM B23S5, IT student, 9 modules, start 2026-12-07, 8 h normal / 10 h crunch)

- First exam 2026-12-28 09:00 (CM3311), last 2027-01-14 09:00 (IN3700).
- 27 Dec = final revision CM3311; 29 Dec = final revision IN3510; 31 Dec = final revision IS3610 (afternoon exam 1 Jan → also morning review on 1 Jan).
- 11–14 Jan cluster: IN3111 (11th), CM3131 (12th, elective) and IN3700 (14th) have ≥ 70% of need done by 10 Jan.
- No day > 10 h study; every night ≥ 7 h sleep window; every module on ≥ 3 distinct days.
- See `docs/13-TESTING-AND-QA.md` for the full list.
