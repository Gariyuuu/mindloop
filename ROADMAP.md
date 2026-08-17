# ROADMAP.md — Mindloop

Forward-looking; distinguish from TASKS.md (queued/tracked) — this is direction and open questions, not a commitment list. No original roadmap doc existed; this is a first pass based on visible gaps in the current code, written 2026-08-07.

## Near-term, low-risk

- **Pin a stable deployment URL.** Highest-visibility gap: the app is live and working on Vercel but has no fixed domain/alias to share (see DEPLOYMENT.md). Either buy/attach a domain or `vercel alias set` a chosen `*.vercel.app` name.
- **Minimal test coverage** for the pure-logic files (`src/lib/mastery.ts`, `src/lib/study/learn-generator.ts`, `src/lib/study/recall-generator.ts`, `src/lib/parsing/index.ts`) — see TESTING.md for the specific list. Cheap insurance against regressions in the mastery/streak math especially, since it's easy to get the "streak drops by 2, not to 0" or "single answer can only reach 'learning'" rules subtly wrong in a future edit.
- **Resolve the `package.json` version / CHANGELOG version mismatch** and decide on a versioning convention going forward (does every shipped feature bump it, or only releases?).
- **Decide the Drizzle migration workflow** (`push` vs. `generate`+`migrate`) explicitly and document it, before the schema changes again — right now it's ambiguous whether any change to `src/db/schema.ts` has ever gone through a reviewable migration file.

## Open product questions (owner decision, not inferable from code)

- **Is a real spaced-repetition scheduler (SM-2/Anki-style due dates) intended eventually**, or is the mastery-streak + Learn-mode-weighting approach the deliberate final design? The app's framing ("active-recall study app") is consistent with either — the code alone doesn't say. This materially affects the schema (would need `next_review_at`/interval fields) and is worth settling before more study-mode features are layered on.
- **Is `users.ai_provider` meant to become a real per-user override** (letting individual users pick their own AI provider/key), or is it dead schema left over from an earlier design? It's currently unused by any query — see SECURITY.md / DECISIONS.md.
- **Rate limiting / abuse protection for `/api/guest/generate`** — currently wide open to unauthenticated traffic that consumes paid AI credits per request (see SECURITY.md). Worth a decision on whether guest mode needs a cap (IP-based, session-based, or removed if unused).

## Feature ideas visible from the current architecture (not started, not committed to)

- The Humanizer (v0.4.0) reuses the same `AIProvider` seam as everything else — a natural next step would be exposing similar "utility" AI tools (paraphrase, expand, condense) the same way, if there's demand.
- `terms.related_concepts` already exists and is used by Written Recall's compare/contrast prompts — could extend to a "concept map" visualization in Progress or Library, since the data already models relationships between terms.
- CI: no GitHub Actions / automated build-on-push exists. Even a lint+typecheck+build workflow on PRs would catch regressions before they reach a Vercel deploy.
