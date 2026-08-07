# Mindloop

An AI-powered active-recall study app. Paste or upload your notes; Mindloop generates source-grounded flashcards and lets you study them via Flashcards, Learn (adaptive), Test, Match, Blast, Written Recall, and an AI Tutor grounded in your own material — with mastery tracking and study streaks.

Full documentation lives at the repo root — start with **`HANDOFF.md`** if you're picking this project up cold. See also `CLAUDE.md` (operating manual/conventions), `PROJECT_STATE.md` (current status), `ARCHITECTURE.md` (how it's built), `FEATURES.md` (verified feature status), and `CHANGELOG.md` (version history — also rendered in-app at `/updates`).

## Stack

Next.js 16 (App Router, Turbopack, React 19) · TypeScript · Tailwind v4 + shadcn · Clerk (auth) · Neon Postgres + Drizzle ORM (+ pgvector) · Vercel AI SDK against a provider-agnostic model layer (Anthropic / OpenAI / Gemini / custom OpenAI-compatible / self-hosted gateway).

## Getting started

```bash
npm install
cp .env.example .env.local   # fill in real values — see .env.example for what each var does
npm run dev                  # http://localhost:3000
```

## Commands

```bash
npm run dev      # next dev (Turbopack)
npm run build    # next build
npm run start    # next start (after build)
npm run lint     # eslint
npx tsc --noEmit # typecheck
```

No automated test suite exists yet — see `TESTING.md`.

## Deployment

Deploys to Vercel. As of the last verified check, the project has real, working production deployments but no stable custom domain or `<name>.vercel.app` alias attached — see `DEPLOYMENT.md` for details and what's needed to fix that.
