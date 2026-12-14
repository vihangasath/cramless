# Color Palettes — options to choose from later

Six complete palettes (light + dark) are wired as `data-palette` variants in `design/tokens.reference.css`, so you
can switch live and decide later. Open `design/palette-preview.html` in a browser to compare them on a mini
dashboard. **All text pairs below were checked for WCAG AA (≥ 4.5:1)**; module colors are ≥ 3:1 against the
surface (enough for borders/icons; module names are always printed in the normal text color).

> Brand-inspired ≠ brand copy. We borrow the *feeling* and adjust values for contrast and originality. Don't use
> other companies' logos, mascots or exact brand systems.

## 1. Reference brand colors found in research

| Product | Colors (hex) | Notes |
|---|---|---|
| Duolingo | Feather Green `#58CC02`, Mask Green `#89E219`, Macaw blue `#1CB0F6`, Eel text `#4B4B4B`, streak orange `#FF9600` | Bright green with white text is only **2.1:1** — fails AA for text, so palette B uses a deeper green for buttons and keeps bright green for illustrations/progress fills |
| Linear | Indigo `#5E6AD2`, near-black canvas `#08090A`, Oslo gray `#8A8F98` | Dark-first, single accent |
| Quizlet | Blue `#4255FF` (also documented `#4257B2`), Ebony Clay `#303545`, soft bg `#F6F7FB` | Study-buddy friendliness |
| Notion | Black/white, ink `#37352F`, surface `#F6F5F4`, gray `#787774`; AI purple `#5645D4` | Content provides the color |
| Todoist | Ink `#25221E`, warm white `#FEFDFC`, red `#E44332`; priorities red/orange `#FA8A00`/blue `#246FE0`/gray | Warm, calm, priority dots |
| Headspace | Orange `#FF7E1D`, yellow `#FFCE00`, blue `#0C6FF9`, warm paper `#FFF7EE` | Calm, anti-anxiety warmth |

Values come from public brand-color references (Mobbin, brand-guideline breakdowns, design.md collections) and
may be approximate.

## 2. Our palettes

### A — Focus Indigo  
`data-palette="focus-indigo"` · Inspired by: **Linear, Quizlet** · Mood: Calm, precise, 'serious productivity'. Dark mode feels premium.

| Token | Light | Dark |
|---|---|---|
| `--bg` | `#F6F7FB` | `#0B0C12` |
| `--surface` | `#FFFFFF` | `#14161F` |
| `--surface-2` | `#EEF0F8` | `#1C1F2B` |
| `--border` | `#DCDFEB` | `#2A2E3D` |
| `--text` | `#171A2B` | `#ECEDF5` |
| `--text-muted` | `#565B73` | `#9AA0B8` |
| `--primary` | `#4F5BD5` | `#8790FF` |
| `--primary-hover` | `#4350C4` | `#9DA4FF` |
| `--on-primary` | `#FFFFFF` | `#0B0C12` |
| `--accent` | `#0B7F75` | `#3FD3C3` |
| `--on-accent` | `#FFFFFF` | `#0B0C12` |

Contrast (light / dark): text on bg **16.1** / **16.7** · muted on bg **6.2** / **7.5** · button text on primary **5.5** / **6.9**

### B — Fresh Growth  
`data-palette="fresh-growth"` · Inspired by: **Duolingo** · Mood: Playful, energetic, motivating; great for streaks & gamification.

| Token | Light | Dark |
|---|---|---|
| `--bg` | `#F7FBF3` | `#0E140D` |
| `--surface` | `#FFFFFF` | `#162016` |
| `--surface-2` | `#EDF6E5` | `#1E2A1D` |
| `--border` | `#D7E6CC` | `#2C3B2A` |
| `--text` | `#1C2718` | `#EAF3E4` |
| `--text-muted` | `#526049` | `#9DB096` |
| `--primary` | `#2D7F18` | `#72D63C` |
| `--primary-hover` | `#266D14` | `#86E052` |
| `--on-primary` | `#FFFFFF` | `#0E140D` |
| `--accent` | `#1474B8` | `#4CB8FF` |
| `--on-accent` | `#FFFFFF` | `#0E140D` |

Contrast (light / dark): text on bg **14.8** / **16.4** · muted on bg **6.4** / **8.1** · button text on primary **5.0** / **10.1**

### C — Warm Calm  
`data-palette="warm-calm"` · Inspired by: **Headspace, Todoist** · Mood: Friendly, soothing, anti-anxiety. Warm paper backgrounds.

| Token | Light | Dark |
|---|---|---|
| `--bg` | `#FFF8F0` | `#1A1714` |
| `--surface` | `#FFFFFF` | `#24201C` |
| `--surface-2` | `#FCEEDD` | `#2E2924` |
| `--border` | `#EEDDC8` | `#3D362F` |
| `--text` | `#2D2A26` | `#F6EEE6` |
| `--text-muted` | `#665D54` | `#B8AA9C` |
| `--primary` | `#B9501A` | `#FF9A5C` |
| `--primary-hover` | `#A14515` | `#FFAD7A` |
| `--on-primary` | `#FFFFFF` | `#1A1714` |
| `--accent` | `#2F62C9` | `#8FB1FF` |
| `--on-accent` | `#FFFFFF` | `#1A1714` |

Contrast (light / dark): text on bg **13.6** / **15.5** · muted on bg **6.1** / **7.9** · button text on primary **5.0** / **8.5**

### D — Paper Minimal  
`data-palette="paper-minimal"` · Inspired by: **Notion** · Mood: Content-first, monochrome UI; module colors provide all the color.

| Token | Light | Dark |
|---|---|---|
| `--bg` | `#FFFFFF` | `#191919` |
| `--surface` | `#FFFFFF` | `#202020` |
| `--surface-2` | `#F6F5F4` | `#2A2A2A` |
| `--border` | `#E9E7E4` | `#363636` |
| `--text` | `#37352F` | `#E6E5E3` |
| `--text-muted` | `#6F6E69` | `#9B9A97` |
| `--primary` | `#2F2E2B` | `#E6E5E3` |
| `--primary-hover` | `#45433F` | `#FFFFFF` |
| `--on-primary` | `#FFFFFF` | `#191919` |
| `--accent` | `#1F6FC5` | `#5AA9FF` |
| `--on-accent` | `#FFFFFF` | `#191919` |

Contrast (light / dark): text on bg **12.3** / **14.0** · muted on bg **5.1** / **6.2** · button text on primary **13.6** / **14.0**

### E — Night Owl  
`data-palette="night-owl"` · Inspired by: **Original (dark-first for late-night study)** · Mood: Low-glare navy with mint; easy on eyes at 1 a.m.

| Token | Light | Dark |
|---|---|---|
| `--bg` | `#F4F7FC` | `#0A1020` |
| `--surface` | `#FFFFFF` | `#111A2E` |
| `--surface-2` | `#E9EFF8` | `#18233B` |
| `--border` | `#D3DCEB` | `#26324D` |
| `--text` | `#0F1A2E` | `#E8EEFA` |
| `--text-muted` | `#4E5C77` | `#95A3C0` |
| `--primary` | `#0B7D68` | `#4FE3C1` |
| `--primary-hover` | `#096B59` | `#72EACE` |
| `--on-primary` | `#FFFFFF` | `#06231C` |
| `--accent` | `#B45309` | `#FFB86B` |
| `--on-accent` | `#FFFFFF` | `#1F1300` |

Contrast (light / dark): text on bg **16.2** / **16.3** · muted on bg **6.3** / **7.5** · button text on primary **5.1** / **10.3**

### F — Ocean & Coral  
`data-palette="ocean-coral"` · Inspired by: **Original (coastal: teal sea, coral, sand)** · Mood: Fresh, local, optimistic; distinct from big brands.

| Token | Light | Dark |
|---|---|---|
| `--bg` | `#FAF7F2` | `#0B1514` |
| `--surface` | `#FFFFFF` | `#12201F` |
| `--surface-2` | `#F1ECE3` | `#1A2B2A` |
| `--border` | `#E3DBCE` | `#28403E` |
| `--text` | `#1E2A2A` | `#E7F2F0` |
| `--text-muted` | `#556463` | `#97ADAA` |
| `--primary` | `#0F766E` | `#2DD4BF` |
| `--primary-hover` | `#0C645D` | `#5EEAD4` |
| `--on-primary` | `#FFFFFF` | `#042F2B` |
| `--accent` | `#C2412D` | `#FF8A75` |
| `--on-accent` | `#FFFFFF` | `#2A0A04` |

Contrast (light / dark): text on bg **13.8** / **16.2** · muted on bg **5.8** / **7.8** · button text on primary **5.5** / **7.8**


## 3. Semantic colors (shared by all palettes)

| Role | Light | Dark |
|---|---|---|
| success | `#15803D` | `#4ADE80` |
| warning | `#B45309` | `#FBBF24` |
| danger | `#C53030` | `#F87171` |
| info | `#1D4ED8` | `#60A5FA` |

Use semantic colors sparingly. "Behind schedule" is **warning (amber)**, never danger red. Danger is reserved for
destructive actions (reset plan, delete module) and true blockers (exam clash).

## 4. Module color scale (12 colors, shared)

Shades of green, to match the forest-lime UI (2026-12-14; was a rainbow scale). Assigned in order of exam date;
neighbouring indices alternate hue (forest / lime / emerald) and lightness so modules next to each other stay distinct.
Because greens are close in hue, the module code text is required on every block (color is never the only signal).
Block fill = `color-mix(in oklab, var(--module-n) 14%, var(--surface))`. Contrast is vs `--surface` (≥ 3:1 for UI).

| # | Name | Light | Dark | vs surface (L/D) |
|---|---|---|---|---|
| 0 | Forest | `#0F5132` | `#CDFF8C` | 8.7 / 13.5 |
| 1 | Lime | `#5C8F0E` | `#34D399` | 3.6 / 8.0 |
| 2 | Emerald | `#059669` | `#A3E635` | 3.5 / 10.3 |
| 3 | Pine | `#166534` | `#4ADE80` | 6.6 / 8.9 |
| 4 | Leaf | `#3F7D20` | `#6EE7B7` | 4.7 / 10.1 |
| 5 | Sea green | `#0B7A6E` | `#BEF264` | 4.9 / 11.8 |
| 6 | Moss | `#2F6B12` | `#22C55E` | 6.0 / 6.8 |
| 7 | Clover | `#13803F` | `#5EEAD4` | 4.7 / 10.5 |
| 8 | Olive | `#4D6B0B` | `#86EFAC` | 5.7 / 11.0 |
| 9 | Jade | `#047857` | `#84CC16` | 5.1 / 7.8 |
| 10 | Fern | `#1F5F3A` | `#A7F3D0` | 7.1 / 12.1 |
| 11 | Mint | `#0E8A55` | `#D9F99D` | 4.1 / 13.2 |

## 5. Session-type visual language (palette-independent)

| Type | Fill | Edge | Icon (lucide) |
|---|---|---|---|
| Learn | solid module tint | 4px module left border | `BookOpen` |
| Practice | diagonal stripes in module tint | left border | `PencilLine` |
| Review | surface (white) | dashed module border | `RotateCcw` |
| Mock exam | module tint | 2px inset ring | `Timer` |
| Final revision | module gradient | left border | `Flag` |
| Buffer / Flex | neutral hatch | muted border | `Coffee` |
| Exam | solid module color, on-color text | — | `GraduationCap` |

## 6. How to choose (decision helper)

| If you want… | Pick |
|---|---|
| Serious, premium, dark-mode-first | **A Focus Indigo** or **E Night Owl** |
| Fun, motivating, gamified streaks | **B Fresh Growth** |
| Low-stress, friendly, "you've got this" | **C Warm Calm** |
| Let the timetable colors shine, minimal chrome | **D Paper Minimal** |
| A distinct local identity | **F Ocean & Coral** |

You could also ship 2–3 of them as user-selectable themes in Settings (the token setup already supports it).
