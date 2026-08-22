# PROJECT_STATE.md — Mindloop

Last verified: 2026-08-16 [Verified], by a documentation-sweep session (onboard mode, no feature work). Original content below (2026-08-07 pass) preserved except where corrected.

## What this project is

An AI-powered active-recall study app: paste/upload notes -> AI extracts flashcards (grounded in the source text) -> study via Flashcards / Learn / Test / Match / Blast / Written Recall / AI Tutor modes, with mastery tracking, streaks, and a progress dashboard. Next.js 16 (App Router, Turbopack), Clerk auth, Neon Postgres + Drizzle ORM, Vercel AI SDK against a provider-agnostic model layer (Anthropic default; OpenAI, Gemini, a generic OpenAI-compatible "custom" slot, and a self-hosted gateway are all wired in).

## Current stopping point / current task `T-001` [Verified 2026-08-16]

**Checked-out branch is `chore/pipeline-phases`, not `main`.** Working tree is clean. `HEAD` is `e70fda6` — "Wire real generation-pipeline phases to the ThinkingOrb (Tier 2)": adds `studySets.currentPhase` (nullable text, additive schema column, pushed via `drizzle-kit push`), splits `generateStudySetFromText` into `createPendingStudySet` + `runGenerationPipelineAction` + `getStudySetPhase` (a poll target), and wires the paste-flow's Generate button to poll every 900ms and map the live phase (extract/dedupe/quality_check/embed) onto a `ThinkingOrb` state. Per the commit's own message, this was **not** visually confirmed against a live AI generation (avoided triggering paid API calls) — only source review + `tsc`/`lint`/`build` clean + a redirect-to-sign-in smoke check.

`main` has moved ahead of the two commits (`48bac6f`, `7d8e447` v0.4.0) described in the "17 pre-existing uncommitted changes" section below — it's now at `2e44f09` and additionally includes: `a858169` (the original 14-doc documentation pass), `dfae3c7` (`safeQuery` fallback helper wrapping every read in `src/server/queries.ts` so a Neon hiccup returns an empty/null default instead of crashing a page), and `49b0650`/`5bdb083`/`2e44f09` (robots.txt + sitemap, `metadataBase` production-URL fix, allowlisting metadata routes in `src/proxy.ts`). `chore/pipeline-phases` branches off `main` at `2e44f09` and adds only `e70fda6` on top.

There is also an **unmerged sibling branch `chore/polish`** (also branched off `main` at `2e44f09`, not merged into `chore/pipeline-phases` or `main`): `3d4d831` "Add Thinking Orbs to generation loading states" + `17bc1fc` "Fix: flashcard flip animation ignores prefers-reduced-motion". The `e70fda6` commit message explicitly says its phase-polling work was "kept off chore/polish's CSS/loader-swap diff deliberately... this can break generation; it needs its own review" — i.e. these two branches are deliberately parallel, unreconciled work, both still open. Reconciling/merging them is real outstanding work, not yet queued anywhere before this pass — added to TASKS.md.

The original 2026-08-07 account of that session's own work follows, unchanged:

## Disposition of the 17 pre-existing uncommitted changes

All 17 changes (11 modified files + 6 new files/dirs) turned out to be one coherent, finished feature: **v0.4.0**, already fully described in `CHANGELOG.md` and `src/lib/changelog.ts` (both of which were themselves part of the 17 changes — the changelog entries were written *before* this session, i.e. the prior session had already documented its own work).

The 17 changes broke down as:

- **Humanizer tool** (new feature): `src/app/(app)/humanizer/page.tsx`, `src/components/study/humanizer-workspace.tsx`, `src/server/humanizer.ts`, plus `AIProvider.humanizeText()` added to `src/lib/ai/provider.ts`, a nav entry in `src/components/layout/nav-items.ts`. Rewrites pasted text in 4 tones (Natural/Casual/Professional/Academic) via the same `getModel("smart")` seam every other AI feature uses.
- **20 new color themes** (25 total, up from 5): `src/components/color-theme-provider.tsx` (theme list + `hasBackground` flag), `src/app/theme-palettes-extra.css` (generated CSS custom properties per theme), `public/theme-backgrounds/*.png` (20 generated tileable background images, 244KB total), `scripts/generate-theme-assets.ts` + `scripts/generated-theme-manifest.json` (the generator and its output manifest), `src/app/globals.css` (wires `--theme-bg-image` into `body`), `src/components/layout/sidebar.tsx` and `src/components/study/settings-form.tsx` (UI tweaks so the now-longer theme list scrolls/wraps sensibly), `package.json`/`package-lock.json` (added `sharp` as a devDependency, used only by the generator script, not at runtime).
- **Cross-cutting prompt hardening**: `src/lib/ai/prompts.ts` and the rest of `src/lib/ai/provider.ts` — added explicit "reply entirely in the source/question's language, never mix scripts" instructions to grading, explanations, tutor chat, and the quality-check pass. Reads like a fix for an observed real bug (models occasionally code-switching mid-answer).

**Verification before committing:** `npx tsc --noEmit` (clean), `npm run lint` (clean), `npm run build` (succeeded, all 29 routes compiled). On that basis this was committed as a single scoped commit (`7d8e447`), separate from the documentation commit, per the task's "finished, coherent, and safe -> commit" rule. Nothing was discarded or guessed at; the CHANGELOG/changelog.ts entries already accompanying the diff were the same-session author's own account of the work, used here only as corroborating evidence, not taken on faith alone — behavior was cross-checked against the actual code changes.

## Known inconsistencies (not fixed, flagged only)

- `package.json` `"version"` is still `"0.1.0"` [Verified 2026-08-16, unchanged] even though `CHANGELOG.md` / `src/lib/changelog.ts` are at v0.4.0. Pre-existing (not introduced by this session's commit) — the initial commit already had this mismatch. Left as-is since bumping it is a product decision, not a docs fix.
- No `drizzle/` migrations directory exists in the repo [Verified 2026-08-16, still true]. The `e70fda6` commit message states the new `studySets.currentPhase` column was "pushed live via `drizzle-kit push`" — first direct confirmation that `push` (not generate+migrate) is the actual workflow in use, though still no committed migration history exists to review. See DATABASE.md.

## Environment / secrets posture (verified, no values reproduced)

`.env.local` exists locally (gitignored, never committed — confirmed via `git log --all -- .env.local .env` returning nothing, and `.gitignore` has a blanket `.env*` rule). It currently has `AI_PROVIDER="goat-ai"` set (the self-hosted gateway is the active provider for local dev), plus real Neon/Clerk/Vercel values. No secret values are reproduced anywhere in this documentation set.

## Deployment status (verified via `vercel` CLI, read-only)

Linked to a real Vercel project (`garywangsmes-8349s-projects/mindloop`, id `prj_IHQvkZqKqXIScjvLP8h1kBdADGYW`). `vercel ls` shows multiple Production deployments in "Ready" state, most recent ~3h before this check. **No stable custom domain or chosen `*.vercel.app` alias is attached** — `mindloop.vercel.app` is a squatted, unrelated site ("Mindloop Solutions LLP"), and `vercel alias ls` / `vercel domains ls` show nothing for this project. The app is only reachable via rotating per-deployment URLs (e.g. `mindloop-d6hfu3xy8-garywangsmes-8349s-projects.vercel.app`), which change on every deploy. See DEPLOYMENT.md.

## What's next

See TASKS.md and ROADMAP.md. No in-flight code work exists right now — the last feature session finished cleanly and this session's only output is documentation + committing that finished work.
