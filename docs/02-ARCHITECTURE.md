# 02 — Architecture

## 1. Overview

```
 Browser (Next.js client)                                   Server (Next.js route handlers on Vercel)
 ┌───────────────────────────────────────────────┐          ┌──────────────────────────────────────────┐
 │ Onboarding wizard  ── Zod ──► Store (Zustand) │          │ POST /api/extract-timetable              │
 │        │                          │           │  file /  │   validate → rate limit → LLM (vision)   │
 │        │ upload ───────────────────────────────┼─────────►│   → Zod validate → normalize → JSON      │
 │        ▼                          ▼           │  JSON    │ POST /api/extract-topics (v1.1)          │
 │ Review table            Engine (pure TS) ◄────┤◄─────────│   text only → LLM → topics JSON          │
 │                          │  runs in a Web     │          └──────────────────────────────────────────┘
 │ Dashboard / Calendar ◄── Plan                 │
 │ Check-ins ──► replan() ──► new Plan + diff    │          Later: Supabase (auth, Postgres) behind
 │ Persistence: IndexedDB via repository         │          the same Repository interface
 └───────────────────────────────────────────────┘
```

- The **engine runs client-side** (in a Web Worker for responsiveness). No server needed to plan or replan.
- The **server only proxies LLM calls** (to keep the API key secret, rate-limit and validate).

## 2. Modules

| Layer | Path | Responsibility |
|---|---|---|
| Schemas | `src/schemas/*.ts` | Zod schemas for Exam, Module, Profile, Plan, Block, CheckIn, ExtractionResult |
| Engine | `src/engine/*` | `generatePlan(input) → Plan`, `replan(plan, checkIns, now) → { plan, diff }`, `explain(block)` |
| Worker | `src/workers/engine.worker.ts` | Runs engine off the main thread (Comlink or postMessage) |
| Store | `src/store/*` | Zustand slices: `onboarding`, `plan`, `checkins`, `settings`; persisted |
| Repository | `src/store/repository.ts` | `interface PlanRepository { load(); save(); export(); import(); }` — `IndexedDbRepository` now, `SupabaseRepository` later |
| LLM | `src/server/llm/` | `interface LlmProvider { extractTimetable(input): Promise<ExtractionResult>; extractTopics(...) }` + `anthropic.ts` + `prompts/*.md` |
| File utils | `src/lib/files/*` | PDF page count & text layer detection (pdfjs), PPTX slide count (JSZip), image downscale, file hashing |
| Export | `src/lib/export/*` | `.ics`, JSON export/import, print stylesheet |

## 3. API routes

### `POST /api/extract-timetable`
- **Input**: `multipart/form-data` with one file (`application/pdf`, `image/png|jpeg|webp|heic→converted`) **or**
  JSON `{ text: string }` for pasted tables. Optional `{ timezoneHint, localeHint }`.
- **Limits**: ≤ 10 MB, ≤ 6 PDF pages, images downscaled client-side to ≤ 2000 px long edge.
- **Flow**: validate → rate-limit (per IP + per day) → if PDF has a usable text layer, send text (cheaper) else
  send PDF/image → LLM with structured output → `ExtractionResultSchema.safeParse` → one repair retry on failure
  → normalize (dates to ISO, times to 24h, trim) → return.
- **Output**: `ExtractionResult` (see `docs/06-TIMETABLE-EXTRACTION.md`).
- **Errors**: `413` too large, `415` unsupported, `429` rate limited, `422` couldn't read (offer manual entry), `502` provider.
- File bytes are never written to disk or logs.

### `POST /api/extract-topics` (v1.1)
- **Input**: `{ moduleName, text }` where `text` is client-extracted text from notes, truncated to ~60k chars.
- **Output**: `{ topics: { title, weight (1-5), kind: "theory"|"math"|"programming"|"memorization" }[] }`.

## 4. Rendering & routes

| Route | Type | Notes |
|---|---|---|
| `/` | static | Landing page |
| `/start` | client | Upload / manual entry |
| `/start/review` | client | Programme filter, module selection, edit table |
| `/start/modules` | client | Module questionnaire (card per module) |
| `/start/time` | client | Availability questionnaire |
| `/start/generating` | client | Progress + plan reveal |
| `/app` | client | Dashboard (Today) |
| `/app/calendar` | client | Week / day / agenda |
| `/app/modules/[id]` | client | Module detail |
| `/app/focus/[blockId]` | client | Focus mode |
| `/app/settings` | client | Profile, availability, theme, export/import, reset |
| `/privacy`, `/about` | static | |

## 5. State & persistence

- Zustand slices persisted to IndexedDB (`idb-keyval`), versioned with migrations (`version`, `migrate`).
- A single `PlanDocument` (see data model) is the unit of export/import.
- Undo for destructive actions (reset, delete module) via snapshot in memory for 10 s + toast "Undo".

## 6. Why not train a local model? (decision record)

| Option | Verdict |
|---|---|
| Train/fine-tune own model for extraction | ✗ Needs hundreds of labelled timetables; GPU hosting cost; worse than frontier models |
| Run small open model on our server | ✗ Always-on GPU cost for a public app; lower accuracy on scans |
| Run model in browser (WebGPU) | ✗ Large downloads, unreliable on phones; maybe later for OCR only |
| OCR (Tesseract) + heuristics | ~ Free but brittle across layouts and scans; keep as possible fallback later |
| **Hosted vision LLM per upload** | ✓ One call per timetable, high accuracy, user confirms; cost is small per upload |
| LLM to build the schedule | ✗ Non-deterministic, can violate hard constraints, hard to replan; use code |

## 7. Security & privacy

- API key only on server. Validate MIME by magic bytes, not extension.
- Rate limiting (e.g. Upstash Ratelimit or Vercel KV): 10 extractions / IP / day, 3 / minute.
- No storage of uploads; strip EXIF from images client-side before upload.
- CSP headers; no third-party scripts except privacy-friendly analytics (Plausible/Umami) if any.
- Prompt-injection safety: the extraction prompt treats document text as data; output is schema-constrained;
  nothing from the document is executed or rendered as HTML.

## 8. Performance

- Engine in a Web Worker; generation target < 300 ms; replan < 150 ms.
- Code-split onboarding vs app; lazy-load pdfjs and JSZip only when a file is chosen.
- Calendar virtualisation for long horizons.

## 9. Observability

- Client errors → Sentry (optional, behind env flag).
- Server: structured logs without PII (route, duration, provider latency, token usage, error codes).
- Extraction quality: anonymous counters of "rows edited after extraction" to measure accuracy (no content).
