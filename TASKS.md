# TASKS.md — Mindloop

Reconstructed from `CHANGELOG.md`, `git log`, and direct code inspection (2026-08-07). No prior TASKS.md existed, so "Completed" below is inferred from shipped, committed, working code — not from an original task-tracking source.

## In progress

None. Working tree is clean as of this session; the previously-uncommitted v0.4.0 work (Humanizer + 20 color themes) was verified (typecheck/lint/build all pass) and committed. See PROJECT_STATE.md for the full account.

## Queued / not started (see ROADMAP.md for more detail and rationale)

- No test suite exists at all (no `test` script, no Vitest/Jest/Playwright). Adding even minimal coverage for `src/lib/mastery.ts`, `src/lib/study/learn-generator.ts`, and `src/lib/study/recall-generator.ts` (all pure functions, easy to unit test) would be highest-leverage first step. See TESTING.md.
- No stable production URL. The Vercel project has real "Ready" production deployments but no custom domain or `<name>.vercel.app` alias — `mindloop.vercel.app` itself is squatted by an unrelated company. Needs either a purchased/assigned domain or an explicit `vercel alias set` to a stable `*.vercel.app` name. See DEPLOYMENT.md.
- `package.json` version (`0.1.0`) is stale relative to `CHANGELOG.md`/`src/lib/changelog.ts` (`v0.4.0`). Bumping it is a product call, not made here — flagged in PROJECT_STATE.md and DECISIONS.md.
- Drizzle migrations: no `drizzle/` directory exists in the repo despite `drizzle-kit` being a devDependency and `drizzle.config.ts` being present. Unknown whether schema changes have ever gone through `drizzle-kit generate` + `migrate`, or purely `drizzle-kit push`. Worth deciding and documenting one workflow before the schema gets more complex.

## Completed (reconstructed from CHANGELOG.md + code)

### v0.4.0 (2026-08-07) — committed this session as `7d8e447`
- Humanizer tool: rewrite pasted text in 4 tones via `AIProvider.humanizeText()`.
- 20 additional color themes (25 total), each with a procedurally generated tileable PNG background.
- Language-consistency hardening across all AI prompts (grading, explanations, tutor, quality-check).

### v0.3.0 (2026-08-07)
- 5 color themes (Mindloop, Tokyo Night, Sakura, Forest, Sunset) with light/dark variants.
- Sidebar theme picker + Log out button.
- `AI_PROVIDER="goat-ai"` self-hosted gateway integration, including a fetch-middleware workaround to disable the gateway model's verbose "thinking" mode.

### v0.2.0 (2026-08-06)
- Semantic (pgvector) search for AI Tutor retrieval, with automatic keyword-search fallback.
- LaTeX + syntax-highlighted code rendering across flashcards/summaries/tutor.
- AI-generated short definitions for Match mode.
- Retry banner + working retry action for failed study-set generation.
- Verified live Clerk webhook syncing (user create/update/delete).
- Fixed: demo-seeding concurrency bug, AI Tutor chat hanging on a stuck spinner after a mid-stream failure, theme-selector hydration mismatch.

### v0.1.0 — Initial release (2026-08-06)
- Study material import (paste text, or upload PDF/DOCX/TXT/Markdown).
- AI flashcard generation with source-grounded contextual examples.
- Flashcards, Learn, Test, Match, Blast, and Active Recall study modes.
- AI Tutor grounded in the user's own material (Quiz/Explain/Socratic/Exam-Prep/Rapid-Fire/Teach-Me/Ask modes).
- Summarize mode, 6 styles.
- Study set editor (add/edit/delete cards, regenerate definitions/examples).
- Library (subjects, search, Recent/Exam Soon/Weakest/Mastered/Favorites filters).
- Progress dashboard (study time, accuracy, mastery, weak topics).
- Command palette (⌘K).
- Light/dark/system theming.
- Clerk auth, Neon+Drizzle storage, provider-agnostic AI layer.

Note: git history has only two commits (`48bac6f` "Initial commit: Mindloop", which already contained the code and CHANGELOG entries for v0.1.0 through v0.3.0, and `7d8e447` for v0.4.0) — the v0.1/v0.2/v0.3 breakdown above is sourced entirely from `CHANGELOG.md`'s own dated entries, not from separate commits.
