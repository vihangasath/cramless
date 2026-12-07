---
name: ui-design-system
description: Use for any UI work — building or restyling pages, components, onboarding steps, calendar views, sheets, empty/loading/error states, theming (light/dark/palettes), motion, accessibility fixes or microcopy.
---

# UI & design system skill

Read first: `docs/08-UI-UX-GUIDELINES.md`, `docs/11-DESIGN-SYSTEM.md`, `docs/09-SCREENS-AND-FLOWS.md`.
Inspiration (options, not rules): `design/DESIGN-IDEAS.md`, `design/COLOR-PALETTES.md`, `design/palette-preview.html`.

## Non-negotiables
- **Tokens only**: use role utilities (`bg-surface`, `text-muted`, `border-border`, `bg-primary text-on-primary`,
  `bg-module-3`). No raw hex, no `text-gray-500`, no arbitrary color values in components.
- **Accessible**: WCAG 2.2 AA; visible focus ring; keyboard paths; labels; `aria-valuetext` on sliders;
  color never the only signal (module code text + session-type icon on blocks); reduced motion respected.
- **Responsive**: design mobile (375 px) first, then 768 and 1280. Touch targets ≥ 44 px. Sheets on mobile.
- **All states**: default, hover, focus, active, disabled, loading (skeleton matching layout), empty, error,
  success, long text, dark mode.
- **Tone**: calm, kind, specific. Use the microcopy table in docs/08 §4. Buttons are verbs.

## Building a component
1. Start from shadcn/ui primitive if one exists; restyle via tokens; keep Radix accessibility.
2. Props typed from Zod-inferred types where data-bound. No data fetching inside presentational components.
3. Add it to `/dev/tokens` (or Storybook) with every state in light + dark and at least 2 palettes.
4. Session-type styling uses `.block[data-type]` classes from tokens.css with `--m` = module color.
5. Motion: `motion` with durations from tokens (`--dur-fast/base/slow`), `--ease-out`; wrap in a
   `useReducedMotion` check.

## Visual review loop (do this before saying "done")
1. Run the app; capture Playwright screenshots at 375×812 and 1280×800 in light and dark.
2. Look at them. Check: hierarchy (one primary action), spacing rhythm (4 px scale), alignment, truncation of
   long module names ("Wireless Communication & Mobile Networks"), contrast, focus ring visibility.
3. Run axe; fix violations. Tab through the screen.
4. Grep for raw hex in `src/components` and `src/app` — must be zero outside token files.

## Theming
- `<html data-theme="light|dark" data-palette="…">`, set before paint by an inline script to avoid flashes.
- Default palette `focus-indigo` until the owner finalises (see design/COLOR-PALETTES.md §6).
