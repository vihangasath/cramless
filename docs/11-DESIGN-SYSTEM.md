# 11 — Design System

Source of truth for tokens: `src/styles/tokens.css` (start from `design/tokens.reference.css`).
Palette options and contrast data: `design/COLOR-PALETTES.md`. Visual comparison: `design/palette-preview.html`.

## 1. Tokens

### Color roles (per palette, light + dark)
`--bg` page background · `--surface` cards · `--surface-2` subtle fills, inputs, hover · `--border` hairlines ·
`--text` primary text · `--text-muted` secondary text · `--primary` / `--primary-hover` / `--on-primary` main
actions · `--accent` / `--on-accent` secondary highlight (links, info chips, focus visuals) ·
`--success` `--warning` `--danger` `--info` semantic · `--module-0…11` module scale · `--ring` focus ring.

**Rules**
- Components use roles, never hex. Tailwind utilities map to roles (`bg-surface`, `text-muted`, `bg-module-3`).
- Module colors: dots, borders, icons, rings, 14% tints. Text on module fills stays `--text` (never white on tint).
- Only exam blocks use a solid module fill; use `--on-primary`-style text computed per module (white in light
  palettes for dark module colors; check contrast in `/dev/tokens`).

### Typography (default T1)
| Token | Size / line-height | Weight | Use |
|---|---|---|---|
| `display` | 36/40 (mobile 28/34) | 700 | Landing hero, plan reveal |
| `h1` | 28/34 | 700 | Page titles |
| `h2` | 20/28 | 650 | Widget/section titles |
| `h3` | 16/24 | 600 | Card titles |
| `body` | 15/24 (mobile 16/24) | 400 | Default |
| `small` | 13/20 | 500 | Meta, labels |
| `micro` | 12/16 | 600, +2% tracking, uppercase optional | Badges |
| `numeric` | any | tabular-nums | Times, countdowns, hours |

Fonts: Plus Jakarta Sans (headings), Inter (body) via `next/font` (self-hosted, `display: swap`).
Readability option: Atkinson Hyperlegible.

### Spacing, radius, elevation, motion
- Spacing: 4 px scale (Tailwind default). Common: 8, 12, 16, 24, 32, 48.
- Radius: sm 6 (chips), md 10 (inputs, blocks), lg 14 (cards), xl 20 (sheets, hero cards), full (pills).
- Elevation: prefer borders; shadows only for floating (sheets, popovers, FAB, dragging block).
- Motion: `--dur-fast 120ms` (hover/press), `--dur-base 200ms` (sheets, toggles), `--dur-slow 360ms` (reveal);
  ease `--ease-out`; spring for celebratory only. Reduced motion → fades ≤ 120 ms.

## 2. Components (shadcn/ui based, themed by tokens)

| Component | Variants / notes |
|---|---|
| Button | primary · secondary (surface-2) · ghost · destructive · link; sizes sm/md/lg; loading state; icon-only needs `aria-label` |
| Card | default · interactive (hover lift) · highlighted (module color edge) |
| Badge/Chip | neutral · module (dot + code) · session type (icon + label) · status (done/partial/skipped) · confidence (high/low) |
| Slider010 | 0–10, anchors, `aria-valuetext`, haptic tick (vibrate 5 ms on mobile if allowed) |
| Segmented control | credits, stance (as cards variant), view switcher |
| IconTileGroup | module type picker (icon + label, radio semantics) |
| Stepper (number) | lectures, past papers; long-press repeat |
| Dropzone | idle · drag-over · processing (scan line) · error · done (thumbnail) |
| EditableTable | review table; cell states normal/low-confidence/error; keyboard editing |
| BlockCard | props: block, module, compact; states: planned/now/done/partial/skipped; session-type styling via `.block[data-type]` |
| TimelineDay | vertical timeline with now-line, breaks, meals |
| WeekGrid | 7-day columns; virtualised rows; drag (v1.1) |
| Ring | progress ring, dual (outer/inner), sizes 32/48/96; accessible label |
| Gauge | plan health semicircle |
| RunwayStrip | exam gates, scrollable, clusters |
| Sheet | bottom (mobile) / side (desktop) |
| Toast | with Undo |
| Banner | info · warning (replan) · success |
| EmptyState | illustration slot + title + body + action |
| Skeletons | match each widget's shape |
| CommandPalette | cmdk |
| FocusTimer | big numerals, progress ring, controls |

Each component gets a story section on `/dev/tokens` (or Storybook if you prefer) showing all states in light/dark.

## 3. Session-type styling

Implemented in `tokens.css` as `.block[data-type="…"]` with `--m` set to the module color:
learn (tint), practice (stripes), review (dashed outline), mock (inset ring), final-revision (gradient),
buffer (neutral hatch); status done (72% opacity + check), skipped (50% + strike). Always include the
session-type icon and label text.

## 4. Iconography

lucide-react, stroke 1.75, size 16/20/24. Session types: BookOpen (learn), PencilLine (practice), RotateCcw
(review), Timer (mock), Flag (final revision), Coffee (buffer), GraduationCap (exam). Module types: BookText
(theory), Sigma (math), Code2 (programming), Shapes (mixed), Brain (memorization), Wrench (practical).

## 5. Dark mode

- Not an inversion: dark palettes have their own values (see COLOR-PALETTES). Surfaces step up in lightness for
  elevation (bg < surface < surface-2).
- Module colors switch to their lighter dark-mode variants automatically.
- Images/illustrations: provide dark variants or use `currentColor` SVGs.

## 6. Theming implementation

```tsx
// <html data-theme="light|dark" data-palette="focus-indigo|fresh-growth|warm-calm|paper-minimal|night-owl|ocean-coral">
// ThemeProvider: reads settings (system/light/dark + palette), sets attributes before paint (inline script in
// layout to avoid flash), listens to prefers-color-scheme when "system".
```

## 7. Quality bar for UI PRs

- Screenshots at 375 & 1280, light & dark, attached/reviewed.
- No raw hex / arbitrary colors (`grep -E "#[0-9a-fA-F]{3,6}" src/components` should only hit token files).
- axe: 0 violations. Keyboard path tested. Long module names don't break layout.
