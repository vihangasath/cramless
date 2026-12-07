# 09 — Screens & Flows

## 1. Flow map

```
Landing (/)
  └─► Start (/start) ──upload──► Extracting… ──► Review (/start/review)
        │                                         ├─ Programme picker
        └─manual──► Manual exam table ────────────┤─ Module checklist (electives unticked)
                                                  └─ Editable table (+ clash / ambiguity checks)
                                                        ▼
                                   Modules (/start/modules)  — one card per module
                                                        ▼
                                   Your time (/start/time)
                                                        ▼
                                   Check & generate (/start/generating) — health preview, triage preview
                                                        ▼
                                   Plan reveal ──► Today (/app)
Today ◄──► Calendar (/app/calendar) ◄──► Modules (/app/modules/[id]) ◄──► Me/Settings (/app/settings)
Today ─► Block sheet ─► Focus (/app/focus/[blockId]) ─► auto check-in
Today ─► Replan banner ─► Diff sheet ─► Apply / Keep
```

## 2. Screens

### 2.1 Landing `/`
- Hero (headline, sub, dropzone, "Enter exams manually" link), demo animation, how-it-works, science, privacy,
  FAQ, footer. If a plan exists locally: top bar shows "Continue to your plan →".

### 2.2 Start `/start`
- Big dropzone (drag, click, paste). Accepted types listed. Size limit hint.
- Secondary: "Type exams instead" → manual table (rows: code, name, date, start, end; add row; paste rows from
  spreadsheet supported).
- Tertiary: "Paste a table as text".
- Extracting state: thumbnail + scanning line + staged messages + Cancel.

### 2.3 Review `/start/review`
1. **Programme picker** (only if > 1 programme detected): chips, plus "Mine isn't listed / show all".
2. **Your modules**: grouped by date; each row = checkbox · code · name · time · confidence dot · "Elective?" tag.
3. **Edit** inline: click any cell; date/time pickers; low-confidence cells amber outline + tooltip of the issue.
4. Banner for date ambiguity ("Is 05/01 the 5th of Jan?") and clashes (blocking).
5. Sticky footer: "9 modules · first exam Mon 28 Dec · last Thu 14 Jan" + **Continue**.

### 2.4 Modules `/start/modules`
- Mobile: swipeable card deck with progress dots ("3 of 9"). Desktop: grid of cards, each expandable.
- Card fields per `docs/07 §1`; live hour estimate pill; "Apply to all remaining" link.
- Footer: total ≈ hours, **Continue**.

### 2.5 Your time `/start/time`
- Grouped form per `docs/07 §3`; a mini "typical day" preview bar updates live (sleep, meals, study windows).

### 2.6 Check & generate `/start/generating`
- Pre-check: Plan Health gauge (need vs capacity). If tight/over: options list (add hours, change stances,
  accept triage) before generating.
- Generate → reveal animation → summary cards → **Go to today's plan**.

### 2.7 Today `/app` — see `docs/10-DASHBOARD-SPEC.md`

### 2.8 Calendar `/app/calendar`
- Views: **Day** (vertical timeline), **Week** (7 columns, 06:00–24:00, blocks as colored cards), **Agenda**
  (list grouped by day), **Month heat** (intensity grid).
- Toolbar: Today · ‹ › · view switch · color by: Module / Session type / Readiness · filter modules.
- Exams shown as full-color bars with cap icon; final-revision days have a subtle banner.
- Block click → sheet: title, time, module, type, goal, technique tip, "Why this?" reasons, actions
  (Start · Done · Partial · Skip · Move (v1.1)).

### 2.9 Module page `/app/modules/[id]`
- Header: color monogram, code, name, exam countdown, stance chip (editable), credits.
- Readiness ring + numbers: need, scheduled, done; progression stepper Learn → Practice → Mock → Final revision.
- Upcoming sessions list; topics (v1.1) with coverage; triage note if reduced ("What's cut and why").
- Edit inputs (coverage, difficulty, size) → replan prompt.

### 2.10 Focus `/app/focus/[blockId]` — see `design/DESIGN-IDEAS.md §7`

### 2.11 Settings `/app/settings`
- Profile & availability (same controls as onboarding), block style, theme (System/Light/Dark), palette picker
  (if multiple shipped), readability font, sounds, notifications, export (.ics, JSON), import JSON,
  reset plan (with Undo), about & science sources, privacy.

### 2.12 Night before exam (modal route from Today after 18:00 on final-revision day)

## 3. Navigation

- Mobile bottom tabs: Today · Calendar · Modules · Me.
- Desktop sidebar: same + Insights (v2). Cmd/Ctrl+K palette.
- Onboarding has its own minimal header (logo + step indicator + "Save & exit").

## 4. Key wireframes (ASCII)

**Module card (mobile)**
```
┌───────────────────────────────────────┐
│ ● CM3211  Automata Theory    in 28 d  │
│ Credits   [1][2][3][4][Non-GPA]       │
│ Type      [📖][∑][</>][⧉][🧠][🛠]      │
│ Size      Lectures ‹ 12 ›   Past papers ‹ 3 › │
│ Covered   ─────●──────────  2 · Went to some lectures │
│ Hard for me ───────────●──  8 · Tough │
│ Goal      [Ace][Solid✓][Pass][Drop]   │
│                      ≈ 24 h of study  │
│            [ Back ]  [ Next module → ]│
└───────────────────────────────────────┘
```

**Replan diff sheet**
```
┌ Your plan, updated ──────────────────────┐
│ 3 sessions moved · 1 added · 0 removed   │
│ Health: Tight → Tight                    │
│ • Learn · NetProg moved Tue 10:40 → Wed 08:40 │
│ • Review · AI added Wed 16:00            │
│ • IS3610 reduced 9 h → 8 h (Just pass)   │
│        [ Keep old plan ]  [ Apply ]      │
└──────────────────────────────────────────┘
```
