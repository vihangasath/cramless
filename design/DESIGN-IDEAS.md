# Design Ideas — keep all options open

Everything here is an option, not a decision. Mark your picks with ✅ when you finalise, and move them into
`docs/11-DESIGN-SYSTEM.md`.

## 1. Overall look — three directions

| Direction | Feel | Typography | Shapes | Best with palette |
|---|---|---|---|---|
| **1. "Calm Command Center"** | Linear-like precision, dense but quiet, dark-mode-first | Inter + Plus Jakarta Sans headings, tabular numbers | 10–14 px radii, hairline borders, almost no shadows | A Focus Indigo, E Night Owl |
| **2. "Friendly Coach"** | Duolingo/Headspace warmth, rounded, encouraging, playful moments | Nunito / Plus Jakarta Sans, larger sizes | 16–20 px radii, chunky buttons with solid pressed shadow | B Fresh Growth, C Warm Calm |
| **3. "Paper Planner"** | Notion/stationery: white paper, ink, colored tabs per module, subtle grid | Inter + a serif for headings (Fraunces / Newsreader) | Small radii, dotted grids, tab stickers | D Paper Minimal, F Ocean & Coral |

A safe combo: **Direction 1 for structure + Direction 2's celebrations and copy tone.**

## 2. Signature visual ideas (pick 1–2 to be memorable)

- **The Exam Runway** — a horizontal strip across the top of the dashboard: today on the left, each exam as a
  "gate" with a countdown; the gap between gates shows free days; clusters (e.g. 11–14 Jan) visibly bunch up.
  Tap a gate → module page.
- **Readiness rings** — one ring per module (like activity rings): outer = hours done vs plan, inner = coverage
  self-rating. All modules at a glance as a "ring garden".
- **Syllabus Mountain** — a progress illustration where each completed session moves a climber up; summit = last
  exam. Calm, motivating, non-competitive.
- **Plan Health gauge** — a soft semicircle: Comfortable (green-ish) / Tight (amber) / Over capacity (amber +
  options). Never a red siren.
- **Heat-calendar** — GitHub-style grid of days, intensity = study hours; exam days marked with a cap icon.
- **Topic map** (v1.1) — module page shows topics as tiles that fill as you learn/review them.

## 3. Layout concepts for the main screen

**Concept A — Timeline-first (Structured-like)** *(recommended for mobile)*
```
┌──────────────────────────────┐
│ Mon 14 Dec        🔥 6 days   │
│ ▸ Exam runway  CM3311 in 14d …│
├──────────────────────────────┤
│ 08:00 ● Review · AI   30m  ✓ │
│ 08:40 ● Learn · Automata 90m │  ← NOW card, large, "Start"
│ 10:20   break                │
│ 10:40 ● Practice · NetProg   │
│ …                            │
├──────────────────────────────┤
│ [Today] [Calendar] [Modules] [Me] │
└──────────────────────────────┘
```

**Concept B — Command center (desktop)**
```
┌ Sidebar ┬──────────────── Exam runway ────────────────┬──────────┐
│ Today   │ NOW: Learn · Automata Theory 09:00–10:30 [Start] │ Plan     │
│ Calendar│ Today timeline (vertical)                        │ health   │
│ Modules │                                                  │ gauge    │
│ Insights│                                                  │ Rings    │
│ Settings│                                                  │ Streak   │
└─────────┴──────────────────────────────────────────────────┴──────────┘
```

**Concept C — Mission cards (game-like)**
Today = 4–6 "mission" cards stacked; swipe right = done, left = later/replan; finishing all → celebration + "rest
earned" card. Fun on mobile; less precise for clock times. Could be an alternative "Focus list" mode.

## 4. Onboarding ideas

- Hero dropzone that accepts **drag, click, paste (Ctrl/Cmd+V a screenshot)** and shows a tiny animated
  "scanning" line over the uploaded thumbnail while extracting.
- Extraction result appears **row by row** (staggered) — feels alive, builds trust.
- Programme picker as large chips; electives shown with a soft "Elective?" tag.
- Module cards as a **swipeable deck** on mobile, with progress dots; desktop shows a 3-column grid.
- Sliders with **emoji/anchor labels** and haptic ticks on mobile.
- Live "≈ 18 h" estimate pill that animates as sliders move.
- "Build my plan" → calendar fills in day by day (1.5 s), then summary cards slide up.

## 5. Micro-interactions (respect reduced motion)

| Moment | Interaction |
|---|---|
| Check off a session | Checkbox morphs to tick, block fills with module color, soft "pop" sound (off by default), ring increments |
| Finish all today's sessions | Small confetti burst in module colors + "Rest earned" card |
| Module fully covered | Ring completes with a shimmer; module page shows "Ready for revision" badge |
| Missed session | Block greys gently; inline chip "Fit it in later?" |
| Replan applied | Blocks animate to new positions (FLIP), diff toast "3 moved · 1 added" with Undo |
| Exam passed | Gate on the runway turns into a check; "How did it go?" quick mood check |
| Hover a block | Lift 1 px + show reason tooltip |

## 6. Gamification (gentle)

- **Study streak** (days with ≥ 1 completed session) with automatic **freezes** on rest/sick days. Never shows
  "You lost your streak!" — shows "Welcome back, let's pick up from here".
- **Focus minutes** total + weekly bar.
- **Milestones**: first session, first mock exam, all modules started, every exam reached with a revision day.
- **Garden/Forest-like visual** in focus mode: a plant grows during a session; pausing doesn't kill it.
- No leaderboards by default (anxiety); optional "study with friends" later.

## 7. Focus mode

- Full-screen, minimal: module color glow at the edges, large timer, session goal ("Explain A* search without
  notes"), technique tip, "I'm done early" / "Need 10 more min".
- Break screen suggestions: stand up, water, look 20 m away, breathe 4-7-8 (30 s animation).
- Optional ambient sound (rain, café, brown noise) — v2.

## 8. Night-before-exam screen (Headspace-style calm)

- Warm palette regardless of theme, soft gradient.
- Checklist: admission card/ID, pens, calculator, venue & time, water, alarm set.
- 10-min "dump your worries" text box (stays on device) with a line about why it helps.
- "Sleep is part of your plan" + suggested lights-out time.
- Tomorrow's exam: time, venue, travel time reminder.

## 9. Empty, loading & error states

| State | Idea |
|---|---|
| No plan yet | Illustration of a blank runway + "Drop your timetable here" |
| Extraction running | Thumbnail with scanning line + rotating friendly messages ("Finding your exam dates…") |
| Extraction failed | "This one's hard to read. Want to type the exams in? It takes about 2 minutes." + keep the image visible to copy from |
| Offline | "You're offline — your plan still works. Uploading needs internet." |
| All done for today | "That's today done. 🌙 Rest is part of the plan." |
| Exams over | Celebration + "How did it go?" + export summary |

## 10. Landing page sections

1. Hero: headline *"Drop in your exam timetable. Get a plan that actually adds up."*, sub-line, dropzone right in
   the hero, mini animated demo plan (real UoM-style example).
2. "How it works" — 3 steps with tiny looping animations: Upload → Tell us about each module → Follow & adapt.
3. "Built on study science" — spacing, retrieval, interleaving, sleep — with sources.
4. "Honest when time is short" — triage visual.
5. Privacy promise — "No sign-up. Your plan lives on your device."
6. FAQ, footer.

## 11. Iconography & illustration

- Icons: lucide-react, 1.75 px stroke, 20 px default; session types have fixed icons (see COLOR-PALETTES §5).
- Illustrations: simple geometric shapes in palette colors (runway gates, mountain, plant) — no mascots that
  resemble other brands' characters. Could commission or generate custom SVGs later.
- Module "avatars": 2-letter monogram from code (e.g. "CM" "IN") in module color circle.

## 12. Typography options

| Option | Headings | Body | Notes |
|---|---|---|---|
| T1 | Plus Jakarta Sans 700 | Inter 400/500 | Modern, friendly-professional (default) |
| T2 | Geist | Geist | Very clean, dev-ish |
| T3 | Nunito 800 | Nunito 400 | Rounded, playful (Direction 2) |
| T4 | Fraunces 600 | Inter | Paper-planner character (Direction 3) |
| Accessibility | Lexend or Atkinson Hyperlegible as a user setting | | Readability/dyslexia-friendly option |

Use `font-variant-numeric: tabular-nums` for times, countdowns and hours.

## 13. Mobile navigation

Bottom tab bar: **Today · Calendar · Modules · Me**. Floating "Now" pill when scrolled away from the current
session. Pull-to-refresh = "check in on past sessions".

## 14. Share / export ideas

- "Share my plan" image: week grid in module colors + exam runway, no personal info.
- Print view: A4 landscape week-at-a-glance, or one page per day with checkboxes.
- .ics export (Google/Apple Calendar).

## 15. Things to avoid

- Red everywhere / alarm language ("You're behind!").
- Streak guilt, loss mechanics, leaderboards by default.
- Dense spreadsheet calendars on mobile.
- Generic AI sparkle everywhere — AI is a helper for reading files, not the brand.
- Copying any brand's mascot, logo or exact palette.
