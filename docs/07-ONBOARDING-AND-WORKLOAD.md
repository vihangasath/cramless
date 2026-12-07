# 07 — Onboarding Questionnaire & Workload Inputs

Goal: collect enough to make a good plan in **under 5 minutes**, with smart defaults so a student can skip
anything. Every question shows *why we ask* in one short line.

## 1. Module card (one per module, swipe/next on mobile, grid on desktop)

Header: module code + name + exam date chip ("in 21 days") + module color dot.

| # | Question | Control | Default | Why we ask (shown) |
|---|---|---|---|---|
| 1 | **Credits** | Segmented: 1 · 2 · 3 · 4 · Other · Non-GPA | 3 | "Higher credits affect your GPA more" |
| 2 | **What kind of module is it?** | 6 icon tiles: Theory 📖 · Maths/Problems ∑ · Programming `</>` · Mixed · Memorise lots 🧠 · Practical/Case studies | Mixed | "Different modules need different study styles" |
| 3 | **How big is it?** | Tabs: *Lectures* (stepper) · *Slides/pages* (number) · *Upload notes* (dropzone) · *I know the hours* (number) | Lectures = 12 | "So we know how much there is to learn" |
| 4 | **Past papers available?** | Stepper 0–10 | 2 | "Past papers are the best practice" |
| 5 | **How much have you covered?** | **Slider 0–10** with anchor labels (below) | 3 | "We'll only plan what's left" |
| 6 | **How hard is it for you?** | Slider 0–10 with anchors | 5 | "Harder modules get more time and your best hours" |
| 7 | **What's your goal for it?** | 4 cards: **Ace it** · **Solid grade** · **Just pass** · **Drop if needed** | Solid | "When time is short, we protect what matters most" |

### Coverage slider anchors (0–10)
`0` Haven't started · `2` Went to some lectures · `4` Understand some parts · `5` About half ·
`7` Could probably pass now · `9` Just need revision · `10` Exam-ready

### Difficulty slider anchors
`0` Very easy for me · `3` Fine · `5` Average · `7` Tough · `10` Very hard for me

### Stance cards copy
- **Ace it** — "Top priority. Full coverage, mock exam, extra review."
- **Solid grade** — "Cover everything properly." *(default)*
- **Just pass** — "Focus on high-yield topics and past papers."
- **Drop if needed** — "Only gets time if there's room. You'll see exactly what's cut."

Quick-fill: "Apply these answers to all remaining modules" link (then tweak). Smart suggestion: credits 0 → suggest
"Just pass". Live preview chip on each card: "≈ 18 h of study" updating as sliders move (uses `workload.ts`).

## 2. Upload notes (optional, per module)

- Dropzone accepts PDF, PPTX, DOCX, multiple files. Processing **in the browser**: count pages/slides,
  show "We found 214 slides across 11 files ≈ 12 lectures". User can correct.
- Optional toggle "Find the topics with AI" (v1.1) → sends extracted text only → topic list editor.
- Files are not uploaded unless the AI toggle is on, and even then only text is sent. Say so in the UI.

## 3. Your time (single screen, grouped)

| Group | Questions | Defaults |
|---|---|---|
| Start | "When do you want to start?" date | Today |
| Day shape | Wake up / Sleep times (time pickers) | 06:30 / 23:00 |
| Energy | "When do you focus best?" Morning · Afternoon/Neutral · Night — with mini quiz link (3 questions) | Neutral |
| Hours | "Normal days, how many hours can you *really* study?" slider 2–10 | 6 |
| | "In the last week before exams, how many hours?" slider 4–12 (copy: "Most students study most of the day near exams — we'll still protect breaks and sleep") | 9 |
| Session style | 25/5 Pomodoro · 50/10 · 90/20 deep work | 50/10 |
| Meals | Lunch & dinner times | 12:30 / 19:30, 45 min |
| Commitments | "Anything fixed? Lectures, job, tuition, prayer, gym, travel" → add recurring/one-off blocks | none |
| Rest | "Take a half day off each week until exams start?" toggle + weekday | On, Sunday |

Mini chronotype quiz: 1) "If you had no obligations, when would you wake up?" 2) "When do you feel sharpest?"
3) "When is studying hardest for you?" → map to morning/neutral/evening.

## 4. Review before generating

Summary screen: modules sorted by exam date with estimated hours, total need vs available capacity bar,
"Plan looks: Comfortable / Tight / Over capacity". If over capacity: show triage preview *before* generating and
let the user adjust stances or hours right there.

## 5. Plan reveal

Animated build (respect reduced motion): calendar fills day by day for ~1.5 s → summary cards:
- "**142 h** of study planned across **27 days**"
- "Every exam has a revision day before it"
- "4 exams in 4 days on 11–14 Jan — we're getting ahead early"
- Triage card if any: "Embedded Systems: 6 h of 14 h (you chose *drop if needed*). [Change]"
Primary CTA: "Go to today's plan".

## 6. Editing later

Everything is editable from Settings or the module page; edits trigger a replan with a change summary.
