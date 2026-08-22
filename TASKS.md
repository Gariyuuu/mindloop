# TASKS.md — Mindloop

Reconstructed from `CHANGELOG.md`, `git log`, and direct code inspection (2026-08-07; re-verified 2026-08-16). No prior TASKS.md existed originally, so "Completed" below is inferred from shipped, committed, working code — not from an original task-tracking source.

## Current task: T-001 [Verified 2026-08-16]

Checked-out branch `chore/pipeline-phases` (HEAD `e70fda6`) sits on top of `main` (`2e44f09`) with one commit: real generation-pipeline phase tracking wired to the `ThinkingOrb` loading UI (schema: `studySets.currentPhase`; poll-based UI in the paste flow only). Working tree is clean — nothing mid-edit. The author's own commit message flags that the live phase-by-phase UI transition has **not been visually verified against a real AI generation call** (avoided the paid API cost). **T-001 = do that live verification** (trigger a real paste-flow generation, watch the orb states, confirm `getStudySetPhase` polling actually reflects extract -> dedupe -> quality_check -> embed in the UI), then decide whether to merge `chore/pipeline-phases` into `main`.

Related, not yet started: `chore/polish` is a second branch off the same `main` commit (`3d4d831` Thinking Orbs for generation loading states, `17bc1fc` flashcard flip animation `prefers-reduced-motion` fix) that overlaps conceptually (also touches generation loading UI) but was deliberately kept unmerged/unreconciled with `chore/pipeline-phases` per the `e70fda6` commit message. Reconciling the two branches (or merging both into `main` in some order) is real outstanding work — not previously tracked in this file.

## Queued / not started (see ROADMAP.md for more detail and rationale)

- No test suite exists at all (no `test` script, no Vitest/Jest/Playwright). Adding even minimal coverage for `src/lib/mastery.ts`, `src/lib/study/learn-generator.ts`, and `src/lib/study/recall-generator.ts` (all pure functions, easy to unit test) would be highest-leverage first step. See TESTING.md.
- No stable production URL. The Vercel project has real "Ready" production deployments but no custom domain or chosen `*.vercel.app` alias — `mindloop.vercel.app` itself is squatted by an unrelated company. Needs either a purchased/assigned domain or an explicit `vercel alias set` to a stable `*.vercel.app` name. See DEPLOYMENT.md.
- `package.json` version (`0.1.0`) is stale relative to `CHANGELOG.md`/`src/lib/changelog.ts` (`v0.4.0`, though the CHANGELOG itself hasn't been updated for the post-v0.4.0 commits either — safeQuery fallback, metadata/robots/sitemap, or the pipeline-phases work). Bumping it is a product call, not made here — flagged in PROJECT_STATE.md and DECISIONS.md.
- Drizzle migrations: no `drizzle/` directory exists in the repo despite `drizzle-kit` being a devDependency and `drizzle.config.ts` being present. The `e70fda6` commit message confirms `drizzle-kit push` was used for the newest column, but no migration history is ever committed — still worth deciding and documenting the workflow explicitly before the schema gets more complex.
- Merge or reconcile `chore/pipeline-phases` and `chore/polish` into `main` (see "Current task" above).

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
