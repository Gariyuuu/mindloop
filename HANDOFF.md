# HANDOFF.md — Mindloop

Start here. This is a "cold start" doc — written for a Claude Code session (or human) with zero prior context on this project, picking it up from the repo alone.

## What this is, in one paragraph

Mindloop is an AI-powered active-recall study app: paste or upload notes, AI extracts source-grounded flashcards, then study via Flashcards / Learn (adaptive) / Test / Match / Blast / Written Recall / an AI Tutor grounded in the user's own material. Next.js 16 + Clerk + Neon/Drizzle + a provider-agnostic Vercel AI SDK layer (Anthropic default, swappable). Live on Vercel (real Ready production deployments) but with no stable domain yet.

## Read in this order

1. **This file**, all of it.
2. `PROJECT_STATE.md` — exact current stopping point, in detail.
3. `CLAUDE.md` — operating rules; don't skip this, it documents several "don't break this, it was a real bug before" invariants.
4. `TASKS.md` / `ROADMAP.md` — what's queued vs. open-ended.
5. `ARCHITECTURE.md` + `FEATURES.md` — how it's built and what's actually verified working.
6. Everything else (`DATABASE.md`, `SECURITY.md`, `DEPLOYMENT.md`, `TESTING.md`, `DECISIONS.md`, `FILE_MAP.md`, `UI_SYSTEM.md`) as needed for the task at hand.

## Documentation set status

This repo went from **3/17 → 17/17** canonical docs in this session (2026-08-07). Before this session it had only `CLAUDE.md` (a 1-line stub pointing at `AGENTS.md`), `CHANGELOG.md`, and `README.md` (boilerplate `create-next-app` text, now rewritten). All 14 other files were created from scratch by reading the actual codebase and `git log` — there was no prior institutional knowledge to draw from. Everything in them is either **verified** against real code/CLI output, or explicitly labeled **inferred**/**unknown** where it wasn't confirmable. Do not treat anything not so labeled as more certain than it is — spot-check before relying on it for anything consequential.

## The state you're inheriting

**Updated 2026-08-16 [Verified] — read this paragraph, the rest of this section is the original 2026-08-07 account and is now partly superseded.** Checked-out branch is `chore/pipeline-phases` (not `main`), HEAD `e70fda6`, working tree clean. `main` has moved to `2e44f09` and includes `a858169` (the docs pass below), `dfae3c7` (a `safeQuery` read-path fallback helper), and metadata/robots/sitemap work. `chore/pipeline-phases` adds one commit on top of that `main`: real generation-pipeline phase tracking (`studySets.currentPhase`) wired to the `ThinkingOrb` UI via polling — not yet live-verified against a real AI call (current task `T-001`, see `TASKS.md`). A second, unmerged, unreconciled sibling branch `chore/polish` also exists off the same `main` commit (Thinking Orbs for loading states + a flashcard flip-animation reduced-motion fix) — deliberately kept separate per the `e70fda6` commit message. See `PROJECT_STATE.md` for full detail.

- Working tree is clean. `git log --oneline`: two commits — `48bac6f` (everything through v0.3.0) and `7d8e447` (v0.4.0: Humanizer + 20 color themes, committed this session after verifying typecheck/lint/build all pass) — plus this session's documentation commit on top. *(Original 2026-08-07 account — see updated paragraph above for what's happened since.)*
- No open branches, no stashes. *(Outdated — three branches now exist: `main`, `chore/pipeline-phases` (checked out), `chore/polish` (unmerged).)*
- Real known gaps, not yet acted on: no test suite (TESTING.md), no stable deploy URL (DEPLOYMENT.md), `package.json` version stale vs. CHANGELOG (DECISIONS.md), unconfirmed Drizzle migration workflow (DATABASE.md), no rate limiting on the guest AI endpoint (SECURITY.md). None of these are urgent/broken — they're documented gaps, not fires. Still true as of 2026-08-16.
- No secrets were found committed anywhere in this repo's history, and none were introduced by this session. `.env.local` (real local secrets) is gitignored and untracked, confirmed via `git log --all -- .env.local .env` returning nothing.

## Quick orientation commands

```bash
git log --oneline -10
git status
cat PROJECT_STATE.md
npx tsc --noEmit && npm run lint && npm run build   # sanity check before touching anything
```

---

## Prompt for the next Claude Code account

Copy-paste this to start the next session cold:

> You're picking up ~/Projects/mindloop, an AI-powered active-recall study app (Next.js 16 + Clerk + Neon/Drizzle + a provider-agnostic Vercel AI SDK layer). This repo carries a full 17-file documentation set at its root (CLAUDE.md, PROJECT_STATE.md, TASKS.md, HANDOFF.md, SESSION_LOG.md, CHANGELOG.md, ARCHITECTURE.md, FEATURES.md, DATABASE.md, SECURITY.md, DEPLOYMENT.md, TESTING.md, DECISIONS.md, FILE_MAP.md, ROADMAP.md, README.md, UI_SYSTEM.md) — read HANDOFF.md first, then PROJECT_STATE.md, then CLAUDE.md, before doing anything else.
>
> Before you start: run `git status`, `git branch -a`, and `git log --oneline -10` and confirm the checked-out branch, HEAD commit, and tree state match what PROJECT_STATE.md/SESSION_LOG.md describe (as of 2026-08-16: branch `chore/pipeline-phases` at `e70fda6`, clean tree, `main` at `2e44f09`, plus an unmerged sibling branch `chore/polish`). If anything looks different from what's documented, treat the docs as stale and reconcile before trusting them.
>
> Also verify: (1) no secrets have been accidentally committed since (`git log --all -p -- .env.local .env` should still be empty, `.gitignore` should still blanket-ignore `.env*`); (2) whether the Vercel deployment situation has changed — DEPLOYMENT.md notes there's currently no stable custom domain/alias for this project, only rotating per-deploy URLs, which is a real gap worth fixing if you have Vercel CLI access.
>
> Do the task you were actually asked to do. Before ending your session: update PROJECT_STATE.md to reflect the new stopping point, update TASKS.md (move anything you finished to Completed, add anything new you queued), and add a dated entry to SESSION_LOG.md describing what you did. If you touched CHANGELOG.md-worthy functionality, update both CHANGELOG.md and src/lib/changelog.ts together (they're meant to stay in sync — /updates in the app renders from changelog.ts). If you leave any work uncommitted, describe its exact state precisely in PROJECT_STATE.md rather than leaving the next session to guess — don't silently discard anything.
