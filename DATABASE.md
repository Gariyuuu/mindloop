# DATABASE.md — Mindloop

Verified directly against `src/db/schema.ts` and `src/db/index.ts` on 2026-08-07.

## Engine / driver

Neon Postgres (serverless), accessed via `@neondatabase/serverless`'s **HTTP driver** (`neon()`, not the WebSocket/TCP pool driver), wrapped in Drizzle ORM (`drizzle-orm/neon-http`). `pgvector` extension is in use (`vector` column type on `terms.embedding`).

**Deliberate cache opt-out** (`src/db/index.ts`): queries are issued with `{ fetchOptions: { cache: "no-store" } }` because Next.js patches global `fetch` for automatic caching/deduping, and the HTTP driver's queries go through `fetch()` under the hood — without opting out, a write followed by a read in the same request could see a stale cached response (this was an observed real bug during demo-content seeding, per the code comment).

## Migrations

**Unknown / not confirmed.** `drizzle-kit` is a devDependency and `drizzle.config.ts` is configured (schema: `src/db/schema.ts`, out: `./drizzle`, dialect: `postgresql`), but **no `drizzle/` directory exists anywhere in the repo** — no migration SQL files, no `_journal.json`. This means either (a) the schema has only ever been applied via `drizzle-kit push` (direct schema sync, no migration history), or (b) migrations were generated at some point and never committed. Not confirmed either way — flagged as a gap in TASKS.md.

## Schema (tables, in dependency order)

### `users`
Mirrors Clerk users; row created JIT on first authenticated request (`getOrCreateUser`, `src/lib/auth.ts`) or via the Clerk webhook, whichever wins. Notable fields beyond profile (`clerk_id`, `email`, `name`, `image_url`): `sound_enabled`, `animations_enabled`, `theme`, `ai_provider` (per-user override field — **not currently read anywhere**; `AI_PROVIDER` is env-only today, see DECISIONS.md), `default_study_mode`, `default_test_length`, `default_difficulty`, `current_streak`, `longest_streak`, `last_studied_at`, `has_seeded_demo` (atomic seeding-race guard, see ARCHITECTURE.md).

### `subjects` -> `units`
User-owned subject folders (`color`, `icon`) containing ordered units (`position`). Cascade-deleted with the user/subject.

### `exam_dates`
Optional exam countdown, scoped to a user and optionally a subject/unit.

### `source_documents`
The raw pasted text or parsed file upload that study material was generated from. `kind` (`pasted_text|pdf|txt|md|docx`), `raw_text`, `sections` (jsonb array of `{heading, start, end}` from `detectSections`), `word_count`, `page_count`, `status` (`reading|extracting|ready|failed`), `error`. Kept indefinitely so generated concepts can cite back to it (`regenerateTermExample`/`Definition` re-read `raw_text`).

### `summaries`
One or more AI-generated summaries per source document, keyed by `style` (`quick|standard|detailed|cram|sections|simple`), markdown `content` plus a `sections` jsonb blob (key ideas etc., shape defined by `summarySchema` in `src/lib/ai/schemas.ts`).

### `study_sets`
The primary study unit. `subject_id`/`unit_id`/`source_document_id` all nullable (`set null` on delete, so a set survives its source's deletion). `generation_settings` jsonb (`depth`, `priority`, `card_count`, `difficulty` — see `GenerationSettings` type in `src/server/study-sets.ts`). `status` (`generating|ready|failed`), `last_error` (human-readable, see `friendlyAiErrorMessage`). `is_favorite`, `is_demo` (marks seeded demo content). `current_phase` (nullable text; added `e70fda6`, branch `chore/pipeline-phases`, applied via `drizzle-kit push` — one of `extract|dedupe|quality_check|embed` while `runGenerationPipeline` is running, written before each step and cleared to `null` on success or failure; polled by `getStudySetPhase` to drive the paste-flow's `ThinkingOrb` UI. [Verified 2026-08-16] — this is also the first direct confirmation in this repo that schema changes go through `drizzle-kit push`, not generate+migrate; see "Migrations" below).

### `terms`
The atomic flashcard. `term`, `definition`, `match_text` (short version for Match mode), `example`, `embedding` (vector(1536), nullable — OpenAI `text-embedding-3-small`; null until `OPENAI_API_KEY` is configured, see ARCHITECTURE.md), `notes`, `aliases` (jsonb string[]), `related_concepts` (jsonb string[], used by Written Recall's compare/contrast prompts), `topic`, `difficulty` (`easy|medium|hard`), `importance` (1-5), `position`, `is_starred`, `source_section`, `source_excerpt`.

### `questions`
Test/Learn-mode items. `question_type` enum: `multiple_choice|true_false|written|fill_blank|matching|short_answer`. `term_id` nullable (`set null` on delete — a question can outlive the term it was generated from). `choices` jsonb string[] (multiple-choice only), `answer`, `explanation`, `difficulty`, `topic`, `source_excerpt`.

### `study_sessions` -> `responses`
One row per study session (`mode`: `flashcards|learn|test|match|blast|tutor|recall`), with `started_at`/`ended_at`/`duration_seconds`/`items_seen`/`items_correct`/`score`/`meta` (jsonb, mode-specific). `responses` logs each individual answer (`is_correct`, `user_answer`, `response_time_ms`, `confidence`: `know|unsure|dont_know` for flashcard self-report). Powers the Progress dashboard and mastery updates.

### `mastery_records`
Unique per `(user_id, term_id)`. `mastery_level` enum: `new|learning|familiar|strong|mastered`. `correct_streak`, `total_correct`, `total_attempts`, `last_reviewed_at`. Updated by `updateMastery()` in `src/server/sessions.ts` — see ARCHITECTURE.md for the streak-gating logic.

### `favorites`
Simple `(user_id, study_set_id)` unique join table.

### `game_scores`
Match/Blast leaderboard-style records: `mode` (`match|blast`), `variant` (e.g. `10_pairs`, `60s`, `3min`, `endless`), `score`, `time_ms`.

## Relations

Standard Drizzle `relations()` blocks are defined for every table at the bottom of `src/db/schema.ts` (one-to-many from `users`, `subjects`, `units`, `study_sets`, etc.; the `tutor/chat` route and generation pipeline both rely on `db.query.studySets.findFirst({ with: { terms: true } })`-style nested fetches).

## Not a full SRS scheduler

There is no `next_review_at`, `interval_days`, `ease_factor`, or any other classic SM-2/Anki-style scheduling field anywhere in this schema. "Active recall" here is implemented via `mastery_records` (streak-gated levels) plus `src/lib/study/learn-generator.ts`'s inverse-mastery re-weighting within a session — not calendar-based spaced repetition. See ARCHITECTURE.md.
