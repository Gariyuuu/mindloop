# PROJECT_STATE.md — Mindloop

Last verified: 2026-08-07, by a Claude Code session doing a documentation pass (no feature work intended).

## What this project is

An AI-powered active-recall study app: paste/upload notes -> AI extracts flashcards (grounded in the source text) -> study via Flashcards / Learn / Test / Match / Blast / Written Recall / AI Tutor modes, with mastery tracking, streaks, and a progress dashboard. Next.js 16 (App Router, Turbopack), Clerk auth, Neon Postgres + Drizzle ORM, Vercel AI SDK against a provider-agnostic model layer (Anthropic default; OpenAI, Gemini, a generic OpenAI-compatible "custom" slot, and a self-hosted gateway are all wired in).

## Current stopping point

The working tree is clean as of this session. The 17 changes that were uncommitted when this session started have been committed as `7d8e447` — see "Disposition of the 17 pre-existing uncommitted changes" below. This documentation pass added the 14 missing canonical docs and committed them separately (see git log). No application code was changed by the docs pass itself.

## Disposition of the 17 pre-existing uncommitted changes

All 17 changes (11 modified files + 6 new files/dirs) turned out to be one coherent, finished feature: **v0.4.0**, already fully described in `CHANGELOG.md` and `src/lib/changelog.ts` (both of which were themselves part of the 17 changes — the changelog entries were written *before* this session, i.e. the prior session had already documented its own work).

The 17 changes broke down as:

- **Humanizer tool** (new feature): `src/app/(app)/humanizer/page.tsx`, `src/components/study/humanizer-workspace.tsx`, `src/server/humanizer.ts`, plus `AIProvider.humanizeText()` added to `src/lib/ai/provider.ts`, a nav entry in `src/components/layout/nav-items.ts`. Rewrites pasted text in 4 tones (Natural/Casual/Professional/Academic) via the same `getModel("smart")` seam every other AI feature uses.
- **20 new color themes** (25 total, up from 5): `src/components/color-theme-provider.tsx` (theme list + `hasBackground` flag), `src/app/theme-palettes-extra.css` (generated CSS custom properties per theme), `public/theme-backgrounds/*.png` (20 generated tileable background images, 244KB total), `scripts/generate-theme-assets.ts` + `scripts/generated-theme-manifest.json` (the generator and its output manifest), `src/app/globals.css` (wires `--theme-bg-image` into `body`), `src/components/layout/sidebar.tsx` and `src/components/study/settings-form.tsx` (UI tweaks so the now-longer theme list scrolls/wraps sensibly), `package.json`/`package-lock.json` (added `sharp` as a devDependency, used only by the generator script, not at runtime).
- **Cross-cutting prompt hardening**: `src/lib/ai/prompts.ts` and the rest of `src/lib/ai/provider.ts` — added explicit "reply entirely in the source/question's language, never mix scripts" instructions to grading, explanations, tutor chat, and the quality-check pass. Reads like a fix for an observed real bug (models occasionally code-switching mid-answer).

**Verification before committing:** `npx tsc --noEmit` (clean), `npm run lint` (clean), `npm run build` (succeeded, all 29 routes compiled). On that basis this was committed as a single scoped commit (`7d8e447`), separate from the documentation commit, per the task's "finished, coherent, and safe -> commit" rule. Nothing was discarded or guessed at; the CHANGELOG/changelog.ts entries already accompanying the diff were the same-session author's own account of the work, used here only as corroborating evidence, not taken on faith alone — behavior was cross-checked against the actual code changes.

## Known inconsistencies (not fixed, flagged only)

- `package.json` `"version"` is still `"0.1.0"` even though `CHANGELOG.md` / `src/lib/changelog.ts` are at v0.4.0. Pre-existing (not introduced by this session's commit) — the initial commit already had this mismatch. Left as-is since bumping it is a product decision, not a docs fix.
- No `drizzle/` migrations directory exists in the repo. The schema (`src/db/schema.ts`) is presumably applied via `drizzle-kit push` rather than generate+migrate — this is inferred from the absence of migration files, not confirmed against actual deploy history. See DATABASE.md.

## Environment / secrets posture (verified, no values reproduced)

`.env.local` exists locally (gitignored, never committed — confirmed via `git log --all -- .env.local .env` returning nothing, and `.gitignore` has a blanket `.env*` rule). It currently has `AI_PROVIDER="goat-ai"` set (the self-hosted gateway is the active provider for local dev), plus real Neon/Clerk/Vercel values. No secret values are reproduced anywhere in this documentation set.

## Deployment status (verified via `vercel` CLI, read-only)

Linked to a real Vercel project (`garywangsmes-8349s-projects/mindloop`, id `prj_IHQvkZqKqXIScjvLP8h1kBdADGYW`). `vercel ls` shows multiple Production deployments in "Ready" state, most recent ~3h before this check. **No stable custom domain or `<name>.vercel.app` alias is attached** — `mindloop.vercel.app` is a squatted, unrelated site ("Mindloop Solutions LLP"), and `vercel alias ls` / `vercel domains ls` show nothing for this project. The app is only reachable via rotating per-deployment URLs (e.g. `mindloop-d6hfu3xy8-garywangsmes-8349s-projects.vercel.app`), which change on every deploy. See DEPLOYMENT.md.

## What's next

See TASKS.md and ROADMAP.md. No in-flight code work exists right now — the last feature session finished cleanly and this session's only output is documentation + committing that finished work.
