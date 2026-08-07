# TESTING.md — Mindloop

Verified against `package.json`, repo file tree, and eslint config on 2026-08-07.

## Current state: no automated test suite

- No `test` script in `package.json`.
- No test framework as a dependency (checked for `vitest`, `jest`, `playwright`, `@testing-library/*` — none present).
- No files matching `*.test.*` or `*.spec.*` anywhere outside `node_modules`.

This is a real, confirmed gap — not an oversight in documentation. There is currently no automated way to catch a regression before it ships.

## What "testing" means today

1. **`npx tsc --noEmit`** — typecheck. No dedicated `package.json` script; run directly.
2. **`npm run lint`** — ESLint (`eslint.config.mjs`, extends `next/core-web-vitals` + `next/typescript` per `eslint-config-next`).
3. **`npm run build`** — `next build`. This is the closest thing to an integration check: it typechecks, statically renders every static route, and fails loudly on real errors (missing imports, broken schemas, etc.).
4. **Manual click-through** — implied by the codebase but not something this documentation pass performed. No screenshots or live-browser verification exist for any feature in this repo's history as far as the docs can tell.

All three automated checks (1-3) were run and passed clean during this session, against the v0.4.0 changes that were committed (`7d8e447`) — see PROJECT_STATE.md.

## Recommended first steps (not started — see TASKS.md/ROADMAP.md)

Highest-leverage, lowest-effort additions, in order:
1. **Unit tests for pure logic** — `src/lib/mastery.ts` (`levelForStreak`, `nextStreak`), `src/lib/study/learn-generator.ts` (`buildLearnQueue`), `src/lib/study/recall-generator.ts` (`buildRecallPrompts`), `src/lib/parsing/index.ts` (`detectSections`, `wordCount`, `estimatedStudyMinutes`). All are pure functions with no DB/AI dependency — a natural Vitest starting point.
2. **Schema validation smoke tests** for `src/lib/ai/schemas.ts` — feed known-good/known-bad shapes through the Zod schemas.
3. **API route tests** for `src/app/api/guest/generate/route.ts` (the only fully unauthenticated AI-consuming endpoint — see SECURITY.md) would double as basic abuse-surface coverage.
4. E2E (Playwright) for the core loop (paste text -> generate -> flashcards) would need a real or mocked AI provider and a test Neon branch — bigger lift, lower priority than the above.

## Manual verification checklist (until automated tests exist)

When touching AI prompts (`src/lib/ai/prompts.ts`, `src/lib/ai/provider.ts`): manually confirm the "reply in source language, no script-mixing" instruction still fires — this was added after an observed real bug (see ARCHITECTURE.md), so it's easy to accidentally regress when rewriting a prompt.

When touching `src/db/schema.ts`: there's no migration tooling verified as in use (see DATABASE.md) — confirm with the project owner how schema changes are meant to be applied before assuming `drizzle-kit push` is safe against the production database.
