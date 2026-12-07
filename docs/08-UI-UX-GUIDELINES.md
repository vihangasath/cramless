# 08 — UI/UX Guidelines

## 1. Design principles

1. **Calm under pressure.** Users arrive stressed. Neutral chrome, generous spacing, soft motion, no alarms.
2. **One obvious next action.** Every screen answers "what do I do now?" with a single primary button.
3. **Show the maths, kindly.** Capacity vs need, triage and reasons are visible — framed as options, not verdicts.
4. **Defaults over questions.** Every input has a sensible default; "Skip" is always allowed.
5. **Forgiving by design.** Missed sessions are normal; replanning is one tap; undo everywhere.
6. **Trust through transparency.** "Why this?" on every block; "How we estimate" links on every number.
7. **Mobile for doing, desktop for setting up.** Daily use is on a phone; onboarding is great on both.
8. **Content is colorful, chrome is quiet.** Module colors carry meaning; UI stays neutral.

## 2. Layout & responsiveness

| Breakpoint | Layout |
|---|---|
| < 640 px (mobile) | Single column, bottom tab bar, sheets instead of modals, sticky primary CTA at bottom |
| 640–1023 px (tablet) | Two columns where useful (timeline + side panel), top nav |
| ≥ 1024 px (desktop) | Left sidebar (collapsible), main content max 1200 px, right rail for widgets |

- Spacing: 4 px base; section gaps 24–32 px; card padding 16 (mobile) / 20–24 (desktop).
- Touch targets ≥ 44 × 44 px. Sliders have large thumbs (28 px).
- Content width for reading text ≤ 70 ch.

## 3. Accessibility (WCAG 2.2 AA — required)

- Contrast: text ≥ 4.5:1, large text/UI components ≥ 3:1 (palettes are pre-checked; don't override).
- Color is never the only signal: module code text + session-type icon on every block; status has icon + text.
- Full keyboard support: logical tab order, visible focus ring (`--ring`, 2 px + offset), `Esc` closes sheets,
  arrow keys move between calendar blocks, `Enter` opens, `Space` toggles done.
- Sliders: `aria-valuetext` uses anchor labels ("5 — about half covered").
- Calendar: grid semantics (`role="grid"` or list of days with headings); each block's accessible name:
  "Learn, Automata Theory, 09:00 to 10:30, planned".
- Live regions for async (extraction progress, replan result).
- `prefers-reduced-motion`: replace movement with fades; no confetti.
- Respect `prefers-color-scheme`; manual override in settings.
- Text resizes to 200% without loss; no text in images.
- Forms: labels always visible (no placeholder-only), errors inline with icon + text, linked via `aria-describedby`.
- Optional readability font (Atkinson Hyperlegible / Lexend) toggle.

## 4. Microcopy & tone

Voice: a calm, competent senior student who has your back. Short sentences. Second person. No jargon.

| Instead of | Write |
|---|---|
| "You missed 3 sessions!" | "3 sessions didn't happen — want me to fit them in?" |
| "Error: invalid file" | "We can't read this file type. Try a PDF, a screenshot, or type your exams in." |
| "Over capacity" (alone) | "There's more to do than time available. Here are your options:" |
| "Failed to extract" | "This one's hard to read. Typing the exams takes about 2 minutes." |
| "Streak lost" | "Welcome back — let's pick up from here." |
| "Study AI" | "Learn: Search algorithms (Lectures 4–5)" |
| "Low priority" | "Drop if needed" |

Rules:
- Numbers: "≈ 18 h", "in 3 days", "09:00–10:30" (24-h by default; 12-h if locale prefers).
- Dates: "Mon 28 Dec" (locale-aware); relative + absolute for exams ("in 21 days · Mon 28 Dec").
- Buttons are verbs: "Build my plan", "Start session", "Fit it in", "Keep as is".
- Never promise grades. Use "research suggests" for science claims.
- Emoji: allowed sparingly in celebrations and empty states, never in errors.

## 5. Interaction patterns

| Pattern | Use for | Notes |
|---|---|---|
| Bottom sheet (mobile) / side sheet (desktop) | Block details, check-in, replan diff | Swipe down / Esc to close |
| Dialog | Destructive confirmation only | "Reset plan" with typed confirm not needed — use Undo instead where possible |
| Toast | Confirmations with Undo (10 s) | Max 1 at a time; never for errors that need action |
| Inline banner | Replan suggestion, extraction warnings | Dismissible, persists until resolved |
| Stepper/wizard | Onboarding | Progress indicator; Back always works; state persisted every step |
| Command palette (Cmd/Ctrl+K) | Desktop power users | "Go to module…", "Replan", "I'm sick today", "Export" |
| Drag & drop | Moving a block (v1.1) | Engine validates; invalid drop snaps back with reason |

## 6. Feedback & system status

- Any action > 300 ms shows progress; > 2 s shows staged messages.
- Optimistic UI for check-ins; reconcile after replan.
- Every automatic change (replan) is announced with a diff and Undo.

## 7. States checklist (every component/screen)

Default · Hover · Focus · Active/pressed · Disabled · Loading/skeleton · Empty · Error · Success ·
Long content (module names like "Wireless Communication & Mobile Networks") · Dark mode · RTL-safe layout (future).

## 8. Notifications (PWA, opt-in, v1.1)

- Max 3/day: morning "Today: 6 sessions, first at 08:40", session start (optional), evening check-in.
- Night before exam: calm checklist at 20:00.
- Never send guilt notifications. Quiet hours = sleep window.

## 9. Performance as UX

- Skeletons that match final layout; no layout shift.
- Engine in Web Worker; UI never freezes during generate/replan.
- Instant navigation between Today/Calendar/Modules (client state).
