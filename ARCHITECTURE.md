# ARCHITECTURE.md — Mindloop

Verified directly against the source tree on 2026-08-07.

## Stack

- **Framework**: Next.js 16.3.0, App Router, Turbopack, React 19.2.8, TypeScript.
- **Auth**: Clerk (`@clerk/nextjs`), JIT user sync (see below) plus an optional webhook.
- **Database**: Neon Postgres, accessed via `@neondatabase/serverless`'s HTTP driver, wrapped in Drizzle ORM (`drizzle-orm/neon-http`). `pgvector` extension used for embeddings (`terms.embedding`, 1536-dim).
- **AI**: Vercel AI SDK (`ai` package) — `generateObject`, `generateText`, `streamText`, `embed`/`embedMany` — against a provider-agnostic model layer (see below).
- **Styling**: Tailwind v4 + shadcn (`components.json`: `style: "radix-nova"`, `baseColor: "neutral"`). See UI_SYSTEM.md.
- **Deploy target**: Vercel (see DEPLOYMENT.md).

## Request flow / route groups

- `src/app/(app)/*` — the authenticated app shell. `src/app/(app)/layout.tsx` renders `Sidebar` + `TopBar` + `CommandPalette` around every page. Every page under this layout calls `getOrCreateUser()` itself (deliberately not hoisted to the layout — see comment in that same layout.tsx: RSC layout/page trees render as independent concurrent trees in Next.js, not sequentially, so a shared call in the layout could race with a page's own call).
- `src/app/page.tsx`, `/try`, `/sign-in`, `/sign-up`, `/updates` — public routes (see `isPublicRoute` matcher in `src/proxy.ts`, Next 16's renamed `middleware.ts`).
- `src/app/api/*` — route handlers: `documents/upload` (file parsing), `guest/generate` (no-auth, no-persistence guest flow), `tutor/chat` (streaming), `webhooks/clerk` (svix-verified).
- Auth gate: `src/proxy.ts` runs `clerkMiddleware` on every non-public route/asset, redirecting unauthenticated users to sign-in.

## Data model

See DATABASE.md for the full schema. Core hierarchy: `users` -> `subjects` -> `units` -> `study_sets` -> `terms` (flashcards) + `questions` (test/learn items). Study activity is logged into `study_sessions` -> `responses`, which feed `mastery_records` (per user+term) and the `users.current_streak`/`longest_streak` fields.

## AI integration — the provider seam

Every AI call in the app funnels through **`AIProvider`** (`src/lib/ai/provider.ts`), an object of typed async methods (`summarizeContent`, `extractStudySet`, `generateQuestions`, `regenerateExample`, `regenerateDefinition`, `gradeWrittenAnswer`, `explainAnswer`, `humanizeText`, `qualityCheckTerms`, `streamTutorChat`). Each method calls **`getModel(kind)`** (`src/lib/ai/models.ts`, `kind: "fast" | "smart"`) to get a `LanguageModel` instance, so no feature code ever imports `@ai-sdk/anthropic`/`@ai-sdk/openai` directly.

`getModel()` branches on `AI_PROVIDER` (env var, default `"anthropic"`):

| `AI_PROVIDER` | Fast model | Smart model | Notes |
|---|---|---|---|
| `anthropic` (default) | `claude-haiku-4-5-20251001` | `claude-sonnet-5` | |
| `openai` | `gpt-5-mini` | `gpt-5` | |
| `gemini` | `gemini-2.5-flash` | `gemini-2.5-pro` | via OpenAI-compatible endpoint, no extra SDK dep |
| `custom` | `CUSTOM_AI_MODEL` env (both tiers) | same | generic OpenAI-compatible base URL |
| `goat-ai` | `Yuu no Sekai` (both tiers) | same | self-hosted gateway at `api.gariyuuu.com`; see below |

The `goat-ai` case has two documented quirks worth preserving if touched:
1. It calls `goatAi.chat("Yuu no Sekai")`, not the bare `goatAi("Yuu no Sekai")` — the bare form targets the OpenAI *Responses* API by default in this SDK version, which the self-hosted gateway doesn't implement (confirmed via a live 404 per the code comment); `.chat(...)` targets Chat Completions, which self-hosted OpenAI-compatible servers (vLLM etc.) do implement.
2. It injects a custom `fetch` (`disableGoatAiReasoning`) that merges `{ reasoning: { enabled: false } }` into the outgoing JSON body, because this model defaults into a verbose "thinking mode" that burns ~10x the output tokens, and the AI SDK's typed `providerOptions` schema for OpenAI-compatible providers doesn't expose a `reasoning` passthrough.

**Embeddings are a separate, optional capability** (`src/lib/ai/embeddings.ts`): gated on `OPENAI_API_KEY` specifically (Anthropic has no embeddings API), independent of `AI_PROVIDER`. `embeddingsAvailable()` / `embedTermTexts()` / `embedQuery()` return `null` gracefully when the key is absent, and every caller must fall back rather than fail — see the Tutor retrieval below.

## "Active recall" / study-logic implementation

This is a study app, not a spaced-repetition (SRS) scheduler in the classic Anki/SM-2 sense — there is **no due-date/interval scheduling algorithm** anywhere in the codebase (verified: no `nextReviewAt`, no interval/ease-factor fields in the schema). What exists instead:

- **Mastery levels** (`src/lib/mastery.ts`): a per-`(user, term)` streak-gated ladder — `new -> learning -> familiar -> strong -> mastered`, requiring a *consecutive* correct-answer streak of 1/3/5/8 respectively (`STREAK_FOR_LEVEL`) to reach each level. A single correct answer can only ever reach "learning" — never mastery from a lucky guess. An incorrect answer drops the streak by 2 (floor 0), not to 0, so one slip doesn't erase a long streak. Updated in `src/server/sessions.ts` (`updateMastery`, called from `recordResponse`).
- **Learn mode's adaptive queue** (`src/lib/study/learn-generator.ts`, `buildLearnQueue`): weights how often each term reappears by inverse mastery (`WEIGHT`: new=4x, learning=3x, familiar=2x, strong=1x, mastered=0.4x) — this is the closest thing to spaced repetition here: weaker terms surface more often, not by calendar date but by re-weighted random draw within a session. Randomly generates one of 5 item kinds per term (multiple-choice-by-term, multiple-choice-by-definition, true/false, fill-in-blank, written) using distractors drawn from the rest of the set.
- **Written Recall mode** (`src/lib/study/recall-generator.ts`, `buildRecallPrompts`): shuffles terms and, 40% of the time when a term has `relatedConcepts`, generates a compare/contrast prompt ("How does X differ from Y?") instead of a plain "Explain X" prompt — grading is AI-based (`AIProvider.gradeWrittenAnswer`), not exact-match.
- **Streaks** (`users.current_streak`/`longest_streak`, `bumpStreak()` in `src/server/sessions.ts`): daily study-day streak, bumped once per calendar day on session end, broken if >48h since last study.

## AI Tutor retrieval

`src/app/api/tutor/chat/route.ts` picks which terms to include in context for the latest user message, in priority order:
1. **Semantic (pgvector)**, if the study set has any embedded terms (`retrieveRelevantTermsByEmbedding` — cosine similarity via Drizzle's `cosineDistance` against `terms.embedding`).
2. **Keyword overlap fallback** (`retrieveRelevantTermsByKeyword`) — scores terms by shared >3-letter words with the query — used when embeddings aren't available for that set, or the embedding call itself fails.

The system prompt (built in `AIProvider.streamTutorChat`) enforces: stay grounded in the study set unless the student opts into outside knowledge; never fabricate a "Based on: <section>" citation; reply in the student's language without mid-answer script mixing; adapt to named tutor modes (Quiz Me, Explain This, Socratic Tutor, Exam Prep, Rapid Fire, Teach Me, Ask Questions).

## Generation pipeline (paste/upload -> flashcards)

`src/server/study-sets.ts`, `generateStudySetFromText` -> `runGenerationPipeline`:
1. Insert a placeholder `study_sets` row with `status: "generating"`.
2. `AIProvider.extractStudySet()` — structured extraction (`generateObject` against `studySetExtractionSchema`) grounded in the truncated source text (`truncateForBudget`, default 24000 chars, 12000 for question generation).
3. Dedup extracted terms by alias overlap (`dedupeTermsByAlias`).
4. `AIProvider.qualityCheckTerms()` — a second AI pass flags near-duplicates/vague definitions/language-mixing and proposes fixes, applied before insert.
5. Insert `terms` rows; best-effort embed them (`embedTermTexts`) if `OPENAI_API_KEY` is set — failure here never fails the whole generation.
6. Flip the study set to `status: "ready"`.
On any failure, the set is marked `status: "failed"` with a human-readable `lastError` (`friendlyAiErrorMessage` pattern-matches billing/rate-limit/auth errors into friendlier text) and a retry path exists (`retryStudySetGeneration`, reuses the original source document).

### Phase tracking + live UI polling [Verified 2026-08-16, branch `chore/pipeline-phases`, commit `e70fda6`, not yet merged to `main`]

The four steps above each write their name (`extract|dedupe|quality_check|embed`) to a new `study_sets.current_phase` column before running, cleared back to `null` on both success and failure. `generateStudySetFromText` is now composed from `createPendingStudySet` (fast insert, returns the id immediately) + `runGenerationPipelineAction` (the slow part) — behavior for existing callers (upload/onboarding) is unchanged. The paste flow (`src/components/study/new-study-set-form.tsx`) is the only caller updated to use the new split: it calls `createPendingStudySet` first, then polls `getStudySetPhase` every 900ms and maps the live phase onto a `ThinkingOrb` visual state (searching/connecting/solving/weaving), with the phase name always shown as text alongside the orb. Upload/onboarding/retry buttons are untouched and still show a single generic "working" state. Per the commit's own message, the real end-to-end phase transition has **not been visually confirmed against a live generation** (avoided a paid AI call) — only via source review and `tsc`/`lint`/`build`.

A separate, unmerged sibling branch `chore/polish` (commits `3d4d831`, `17bc1fc`) also touches generation loading UI (adds `ThinkingOrb`s more broadly) and a flashcard flip-animation `prefers-reduced-motion` fix, but was deliberately kept unreconciled with the phase-tracking work above — see `TASKS.md` current task.

## Read-path resilience [Verified 2026-08-16, `main` commit `dfae3c7`]

`src/db/index.ts` exports `safeQuery(fn, fallback)`; every exported function in `src/server/queries.ts` (the read module backing home, library, progress, `sets/[setId]` and its study-mode subroutes, and tutor) is wrapped in it, so a Neon hiccup returns an empty/null/zeroed default instead of crashing the page. Server Actions in `src/server/{study-sets,documents,sessions,subjects,summaries,settings}.ts` are deliberately **not** wrapped — those are write paths (or reads gating a write), where a failure should still surface rather than silently no-op.

## SEO / metadata [Verified 2026-08-16, `main` commits `49b0650`/`5bdb083`/`2e44f09`]

`robots.txt` and a sitemap were added, `metadataBase` was fixed to fall back to the production URL rather than `localhost`, and the new metadata routes were allowlisted in `src/proxy.ts` (so the auth middleware doesn't gate them behind sign-in).

## Document parsing

`src/lib/parsing/index.ts` — supports `.pdf` (via `pdf-parse`), `.docx` (via `mammoth`), `.txt`/`.md`. A lightweight regex-based heading detector (`detectSections`) tags probable section headings so generated cards can cite `sourceSection`.
