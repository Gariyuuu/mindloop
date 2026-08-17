# DEPLOYMENT.md — Mindloop

Verified via `vercel` CLI (read-only commands: `vercel whoami`, `vercel ls`, `vercel domains ls`, `vercel alias ls`, `vercel project inspect`) and `curl` on 2026-08-07.

## Where it deploys

Vercel project **`mindloop`** under org/team `garywangsmes-8349s-projects` (project id `prj_IHQvkZqKqXIScjvLP8h1kBdADGYW`, org id `team_gofGt63nGGecSpDl9hBbsFWm` — from `.vercel/project.json`, which is local-only link state; `.vercel/` is gitignored and not committed).

- Framework preset: Next.js. Build command: `npm run build` (`next build`). Node.js version: 24.x. Root directory: `.`.
- `vercel ls` shows real **Production** deployments, most recent ~3 hours before this check, status **Ready**. This confirms the app has genuinely been deployed and built successfully on Vercel, repeatedly (10+ deployments visible in the recent list).

## Current status: deployed, but no stable URL

**No custom domain and no chosen `*.vercel.app` alias is attached to this project** — verified two ways:
- `vercel domains ls` lists only `gariyuuu.com` (used by an unrelated project in this account), nothing for mindloop.
- `vercel alias ls` (which lists every alias across the whole account) has zero entries containing "mindloop".
- `https://mindloop.vercel.app` returns HTTP 200 but is a **different, unrelated site** ("Mindloop Solutions LLP" — confirmed via the page's title tag) — that clean vanity name is squatted by someone else's Vercel project, not available to this one.

The only way to reach this app right now is a **rotating per-deployment preview/production URL** of the form `mindloop-<hash>-garywangsmes-8349s-projects.vercel.app`, which changes on every deploy. There is no fixed link to give someone.

**Action needed (owner decision, not made here):** either register/attach a real custom domain, or run `vercel alias set <latest-deployment-url> <chosen-name>.vercel.app` to pin a stable alias (mirroring how sibling projects in `~/Projects` do it, e.g. `vantage-chess.vercel.app`, `heartbreak-academy.vercel.app`).

## Environment variables required in production

Same set as `.env.example` (see SECURITY.md for the sensitive subset): `DATABASE_URL`, `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`, `CLERK_WEBHOOK_SECRET` (optional but recommended), the four `NEXT_PUBLIC_CLERK_*_URL` routing vars, `AI_PROVIDER` + the matching provider key(s). Whether these are actually set correctly on the live Vercel project was **not directly inspected** in this pass (would require `vercel env ls`, not run) — the successful "Ready" production deployments are indirect evidence that at minimum the build-time requirements (`DATABASE_URL` for `drizzle.config.ts` is dev-only; runtime `db/index.ts` needs it too) are satisfied, but this isn't a substitute for actually checking `vercel env ls`.

## CI/CD

No CI configuration found (no `.github/workflows/`, no `vercel.json` build hooks beyond the default). Deploys appear to happen via direct `vercel` CLI pushes (matching the pattern described in the owner's other `~/Projects` repos) or Vercel's git integration — not confirmed which, since `.vercel/project.json` is local-only (gitignored) and doesn't indicate whether GitHub auto-deploy is wired up. **Recommend checking `vercel git ls` or the Vercel dashboard's Git integration settings** if this needs confirming — not done in this pass.

## Database

Neon Postgres, connected via `DATABASE_URL`. `.env.local` locally has real Neon connection strings (`DATABASE_URL`, `DATABASE_URL_UNPOOLED`, `PG*`, `POSTGRES_*`, `NEON_PROJECT_ID`, `NEON_AUTH_BASE_URL` — variable names only, confirmed present, values never read/reproduced). Whether production points at the same Neon project or a separate one was not checked.
