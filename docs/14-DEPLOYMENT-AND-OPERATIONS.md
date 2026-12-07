# 14 — Deployment, Operations, Costs & Privacy

## 1. Environments

| Env | Where | Notes |
|---|---|---|
| local | `pnpm dev` | `.env.local` (never committed) |
| preview | Vercel preview per PR | extraction uses mocked provider unless `ALLOW_REAL_LLM_IN_PREVIEW=true` |
| production | Vercel | real provider, rate limits on |

## 2. Environment variables

| Name | Purpose |
|---|---|
| `GEMINI_API_KEY` (or `ANTHROPIC_API_KEY`) | LLM provider key (server only); `LLM_PROVIDER` and `LLM_MODEL` optional |
| `LLM_PROVIDER` | `gemini` or `anthropic`; default is whichever key is set (Gemini first) |
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | Shared timetable cache (server only; run `supabase/schema.sql` first) |
| `LLM_MODEL` | main extraction model id (check provider docs for current ids) |
| `LLM_MODEL_FAST` | optional cheaper first-pass model |
| `EXTRACTION_ENABLED` | kill switch (`true`/`false`) |
| `RATE_LIMIT_REDIS_URL` / `_TOKEN` | Upstash/Vercel KV for rate limit + extraction cache |
| `NEXT_PUBLIC_ANALYTICS_DOMAIN` | optional privacy-friendly analytics |
| `SENTRY_DSN` | optional error tracking |
| `NEXT_PUBLIC_SUPABASE_URL` / `SUPABASE_ANON_KEY` | Phase 7 only |

## 3. Costs (how to think about them)

- Scheduling is free (runs in the browser).
- Each timetable extraction = 1 LLM call (rarely 2 with repair). Check current per-token pricing on the provider's
  pricing page and estimate: a 1-page scan + prompt + ~3k output tokens. Batch caching (same file uploaded by a
  whole class) cuts this further.
- Set a monthly spend limit in the provider console. Add an in-app daily global cap (`MAX_EXTRACTIONS_PER_DAY`)
  that flips the UI to manual entry when reached.
- Hosting: Vercel hobby/pro + KV free tier is enough at launch.

## 4. Privacy (put this in plain language on /privacy)

- No account needed. Your plan is stored **on your device** (IndexedDB). Export/delete anytime.
- Uploaded timetables are sent to our server only to be read by an AI service, then discarded. We keep only the
  extracted exam list in a short-lived cache (24 h) keyed by a file fingerprint so classmates uploading the same
  file get instant results. Notes are never uploaded unless you turn on "Find topics with AI", and then only text.
- We don't sell data. Analytics are anonymous and cookieless.
- Name the AI provider and link its data-use policy.

## 5. Operational runbook

| Situation | Action |
|---|---|
| Provider outage / 5xx spike | Set `EXTRACTION_ENABLED=false`; UI banner "Upload is temporarily unavailable — enter exams manually (2 min)" |
| Cost spike | Lower per-IP limits; enable `LLM_MODEL_FAST` first pass; check cache hit rate |
| Bad extraction reports | Add the file (with permission) to eval set; tune prompt; rerun `pnpm eval:extract` |
| Engine bug reported | Ask user for exported plan JSON (no personal data inside except module names) → add as fixture → fix → regression test |

## 6. Launch checklist

- [ ] Privacy page, terms, contact.
- [ ] Rate limits + global cap verified.
- [ ] Error tracking + uptime check on `/api/health`.
- [ ] OG image, favicon, PWA icons, manifest.
- [ ] Lighthouse ≥ 90, axe clean.
- [ ] Eval set ≥ 95% row F1.
- [ ] Copy reviewed for tone.
