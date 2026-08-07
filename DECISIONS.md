# DECISIONS.md — Mindloop

Architecture Decision Record. Entries before 2026-08-07 are **inferred** from code comments and structure (marked accordingly) — no original ADR existed. Dates for inferred entries follow the CHANGELOG's dated version history.

---

### 2026-08-06 (inferred, from code comments) — Provider-agnostic AI layer via a single `AIProvider` seam

**Decision:** Every AI-backed feature calls through `AIProvider` (`src/lib/ai/provider.ts`) -> `getModel()` (`src/lib/ai/models.ts`), never a vendor SDK directly.
**Why (inferred):** Lets `AI_PROVIDER` be a one-env-var swap between Anthropic (default), OpenAI, Gemini, a generic OpenAI-compatible endpoint, and a self-hosted gateway — without touching feature code. Confirmed by the doc comment directly on `AIProvider`.
**Status:** Still in force; extended (not violated) by the v0.4.0 Humanizer addition, which added a new `AIProvider.humanizeText` method rather than a bespoke call site.

### 2026-08-06 (inferred) — Embeddings gated on `OPENAI_API_KEY` independent of `AI_PROVIDER`

**Decision:** Semantic Tutor retrieval requires `OPENAI_API_KEY` specifically, regardless of which provider is generating text.
**Why:** Anthropic has no embeddings API (stated directly in `src/lib/ai/embeddings.ts`'s doc comment). Rather than block the feature entirely for non-OpenAI users, embeddings degrade to a keyword-overlap fallback (`retrieveRelevantTermsByKeyword` in `src/app/api/tutor/chat/route.ts`).
**Status:** In force.

### 2026-08-06 (inferred) — Mastery requires a correct-answer *streak*, never a single answer

**Decision:** `src/lib/mastery.ts` gates each mastery level behind a consecutive-correct-streak threshold (1/3/5/8), and an incorrect answer only drops the streak by 2 (not to 0).
**Why (inferred from code comment):** "Never mastered after one correct answer" — explicit anti-guessing design goal, stated directly in the schema comment on `mastery_records`.
**Status:** In force. Flagged in CLAUDE.md as a rule not to casually simplify.

### 2026-08-06 (inferred) — No classic spaced-repetition (SM-2/Anki-style) scheduler

**Decision:** Despite the project being described as an "active-recall" app, there is no due-date/interval-based review scheduler anywhere in the schema or code.
**Why:** Not stated anywhere — this is an observation, not a documented rationale. Possibly a deliberate scope choice (mastery streak + Learn-mode adaptive weighting was judged "good enough" for v1), possibly just not built yet. **Unknown which.**
**Status:** Current state, unchanged as of v0.4.0. Worth the owner clarifying intent — see ROADMAP.md.

### 2026-08-06 (inferred) — Demo content seeded exactly once per user, race-safely

**Decision:** `users.has_seeded_demo` is flipped via an atomic conditional `UPDATE ... WHERE has_seeded_demo = false`, with the losing concurrent request polling for the winner's data rather than rendering empty.
**Why (from code comment, `src/server/seed-demo.ts`):** Three independent code paths (JIT sync, Clerk webhook, Next.js's automatic Link prefetch) can race to seed the same brand-new user. An earlier version apparently returned instantly on losing the race, producing a real bug (users landing on seed-less pages). This is stated as a lesson learned directly in the code comment, not merely inferred.
**Status:** In force; explicitly called out in CLAUDE.md as "don't remove the poll-for-winner fallback."

### 2026-08-07 (inferred, CHANGELOG v0.3.0) — Added a self-hosted AI gateway provider (`goat-ai` / "Yuu no Sekai")

**Decision:** Added a 5th `AI_PROVIDER` option pointing at `api.gariyuuu.com`, the owner's own self-hosted OpenAI-compatible model gateway, alongside Anthropic/OpenAI/Gemini/custom.
**Why:** Not stated in-repo (likely cost/control, consistent with the "AI Platform" project referenced in the owner's other `~/Projects` repos — inference only, not confirmed from this repo's own history).
**Trade-off accepted:** Required two workarounds, both documented in code comments and ARCHITECTURE.md: (1) must call `.chat(...)` not the bare provider function, since the SDK's default Responses-API target 404s against this gateway; (2) must inject a custom `fetch` to disable the model's default verbose "thinking mode," since the AI SDK's typed `providerOptions` don't expose a passthrough for it.
**Status:** In force. This session set `AI_PROVIDER="goat-ai"` in local `.env.local` (observed, not changed).

### 2026-08-07 — Language-consistency hardening across every AI prompt

**Decision:** Added explicit "reply entirely in the source/question's language, never mix scripts mid-answer" instructions to every AI-authored text path (grading, explanations, tutor chat, quality-check, and the new humanizer).
**Why (inferred from the specificity of the instructions — e.g. "keep it in the source's language and use the Latin/English spelling, not native script"):** Reads like a direct fix for an observed real failure mode (a model code-switching mid-response), not a speculative hardening pass. Not confirmed against an actual bug report since none exists in this repo's issue-tracking (there is none) — inferred from the prompt wording alone.
**Status:** In force as of `7d8e447` (this session's commit). Flagged in CLAUDE.md as a rule to preserve.

### 2026-08-07 — Documentation-only session; commit the finished v0.4.0 work as its own commit, separate from docs

**Decision:** This session found 17 uncommitted changes that were coherent and complete (not mid-edit), verified them (typecheck/lint/build all clean), and committed them (`7d8e447`) before adding the canonical documentation set as a second, separate commit.
**Why:** Task instructions explicitly required keeping feature work and documentation as separately scoped commits, and required not committing incomplete/risky work without verification.
**Status:** Done. See PROJECT_STATE.md and SESSION_LOG.md for the full account.

### 2026-08-07 — Left `package.json` version and Drizzle migration-workflow ambiguity unresolved

**Decision:** Did not bump `package.json`'s `"version": "0.1.0"` to match `CHANGELOG.md`'s v0.4.0, and did not attempt to reconstruct or create Drizzle migration files.
**Why:** Both are product/workflow decisions outside the scope of a documentation pass — flagged instead of guessed at. See TASKS.md.
**Status:** Open — needs an owner decision.
