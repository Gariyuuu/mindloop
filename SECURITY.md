# SECURITY.md — Mindloop

Verified directly against code, `.gitignore`, and `git log` on 2026-08-07. No secret values are reproduced anywhere in this file.

## Secrets handling

- All secrets live in `.env.local` (local dev) / Vercel project environment variables (deployed). `.gitignore` has a blanket `.env*` rule — confirmed no `.env` or `.env.local` has ever been committed via `git log --all --source -- .env.local .env` (empty result) and `git ls-files | grep -i env` (empty result).
- `.env.example` documents every variable name with a clearly-fake placeholder value (`sk-ant-xxxxxxxxxxxx`, etc.) — follow this pattern for any new env var.
- **This documentation pass found no committed secrets and introduced none.** A grep for common key prefixes (`sk-ant-`, `sk-proj-`, `sk_live`, `sk_test_`, `AIza`, `whsec_`, `gai_live_`) across the newly committed feature files (`scripts/`, `public/theme-backgrounds/`, the humanizer files) returned no matches.
- `AI_PLATFORM_API_KEY`, `ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, `GEMINI_API_KEY`, `CUSTOM_AI_API_KEY`, `CLERK_SECRET_KEY`, `CLERK_WEBHOOK_SECRET`, `DATABASE_URL` are the sensitive variables (see `.env.example` for the full list and comments on what each gates).

## Auth

- Clerk (`@clerk/nextjs`) handles sign-in/sign-up/session management. `src/proxy.ts` (Next 16's renamed middleware entrypoint) runs `clerkMiddleware` on every route except an explicit public allowlist (`/`, `/sign-in(.*)`, `/sign-up(.*)`, `/updates(.*)`, `/try(.*)` [guest mode], `/api/webhooks(.*)`, `/api/guest(.*)`); anything else redirects unauthenticated requests to sign-in.
- Server-side, every mutation/query in `src/server/*.ts` calls `getOrCreateUser()` or `requireUserId()` (`src/lib/auth.ts`) and scopes queries with `eq(table.userId, user.id)` — spot-checked in `src/server/study-sets.ts`, `src/server/sessions.ts`, `src/server/settings.ts`. Not exhaustively audited for every server action in this pass.
- Clerk webhook (`src/app/api/webhooks/clerk/route.ts`) verifies signatures via `svix` before trusting any payload, and returns 500 if `CLERK_WEBHOOK_SECRET` isn't configured (fails closed, doesn't silently skip verification).

## AI API keys

- Multiple provider keys can coexist (`ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, `GEMINI_API_KEY`, `CUSTOM_AI_API_KEY`, `AI_PLATFORM_API_KEY`) — `AI_PROVIDER` selects which one is actually used for generation (`src/lib/ai/models.ts`). `OPENAI_API_KEY` has a second, independent role: gating pgvector embeddings for Tutor retrieval, regardless of `AI_PROVIDER` (`src/lib/ai/embeddings.ts`).
- `AI_PLATFORM_API_KEY` / `goat-ai` provider talks to a self-hosted gateway at `api.gariyuuu.com` (owner's own infrastructure, per repo conventions elsewhere in `~/Projects`) — not a third-party vendor.
- No AI keys are ever sent to the client; all AI calls happen in server actions (`"use server"`) or route handlers.

## Guest mode

`/try` + `src/app/api/guest/generate/route.ts` accept unauthenticated requests and run a real AI generation call with no rate limiting or abuse protection visible in the code — worth flagging if this app gets meaningful traffic (an open, unauthenticated route that consumes paid AI API credits per request). Not fixed here; noted as a gap.

## Known gaps (not fixed, flagged only)

- Guest-mode AI endpoint (`/api/guest/generate`) has no visible rate limiting.
- No dependency-vulnerability scanning configured (no Dependabot config, no `npm audit` in CI — no CI is configured at all, see DEPLOYMENT.md).
- `users.ai_provider` column exists in the schema but appears unused by any query (provider selection is env-only today) — not a security issue, but worth confirming it isn't a half-built per-user override before relying on it.
