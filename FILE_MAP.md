# FILE_MAP.md — Mindloop

Annotated guide to the parts of the tree worth knowing. Verified against the real file listing on 2026-08-07 (`find src -type f`, repo root `ls`).

## Root

- `AGENTS.md` / `CLAUDE.md` — agent operating instructions. `AGENTS.md` hosts a `next dev`-managed block warning that this Next.js version has breaking API changes vs. training data (real, auto-generated — see `node_modules/next/dist/server/lib/generate-agent-files.js`); `CLAUDE.md` extends it with Mindloop-specific rules (see CLAUDE.md itself).
- `drizzle.config.ts` — Drizzle Kit config; note no `drizzle/` migrations directory actually exists (see DATABASE.md).
- `components.json` — shadcn config (`style: radix-nova`, `baseColor: neutral`) — see UI_SYSTEM.md.
- `scripts/generate-theme-assets.ts` — generates 20 of the app's 25 color themes: CSS custom properties (`src/app/theme-palettes-extra.css`) + tileable PNG backgrounds (`public/theme-backgrounds/*.png`) + a manifest (`scripts/generated-theme-manifest.json`). Run with `npx tsx scripts/generate-theme-assets.ts`. Don't hand-edit its outputs.
- `.env.example` — the source of truth for what env vars exist and what they're for (heavily commented).
- `.vercel/project.json` — local Vercel CLI link state (gitignored, not committed).

## `src/app/` — routes (Next.js App Router)

- `(app)/` — the authenticated app shell (`layout.tsx` wraps every page in `Sidebar`+`TopBar`+`CommandPalette`). Each subfolder is a study feature: `home`, `library`, `new` (create a study set), `tutor` (general AI Tutor), `humanizer` (v0.4.0), `progress`, `settings`, `documents/[documentId]/summary`, and the per-set modes under `sets/[setId]/{flashcards,learn,test,match,blast,recall,tutor}`.
- `api/` — route handlers: `documents/upload`, `guest/generate` (unauthenticated, see SECURITY.md), `tutor/chat` (streaming), `webhooks/clerk` (svix-verified).
- `page.tsx` — public landing page. `try/page.tsx` — guest mode. `sign-in/`, `sign-up/` — Clerk auth pages. `onboarding/page.tsx` — post-signup flow. `updates/page.tsx` — renders `src/lib/changelog.ts` for the in-app patch notes page.
- `globals.css` — Tailwind v4 entrypoint; imports `theme-palettes-extra.css`; wires `--theme-bg-image` into `body`.
- `theme-palettes-extra.css` — **generated**, don't hand-edit (see `scripts/generate-theme-assets.ts`).

## `src/components/`

- `layout/` — `sidebar.tsx` (nav + theme picker + logout), `top-bar.tsx`, `command-palette.tsx` (⌘K), `nav-items.ts` (the nav list — add new top-level pages here), `theme-toggle.tsx`.
- `study/` — the bulk of the feature UI: one file roughly per study mode (`flashcards-session.tsx`, `learn-session.tsx`, `test-runner.tsx`/`test-workspace.tsx`, `match-game.tsx`, `blast-game.tsx`, `recall-session.tsx`, `tutor-chat.tsx`, `summary-workspace.tsx`, `humanizer-workspace.tsx`), plus supporting pieces (`set-card.tsx`, `set-header.tsx`, `set-mode-tabs.tsx`, `term-editor-list.tsx`, `stat-tile.tsx`, `progress-chart.tsx`, `library-browser.tsx`, `settings-form.tsx`, `onboarding-wizard.tsx`, `new-study-set-form.tsx`, `document-dropzone.tsx`, `generation-settings-fields.tsx`, `retry-generation-button.tsx`, `formatted-text.tsx` [LaTeX/code rendering], `guest-try-form.tsx`/`guest-flashcards.tsx` [no-auth path], `empty-state.tsx`).
- `ui/` — shadcn primitives (Button, Card, Dialog, Select, etc.) — see UI_SYSTEM.md for the design tokens they consume.
- `color-theme-provider.tsx` — the `COLOR_THEMES` array (25 entries) + React context/hook for the active theme.
- `theme-provider.tsx` — light/dark/system wrapper (next-themes).

## `src/lib/` — pure logic, no React

- `ai/models.ts` — `getModel()`, the provider-selection seam. **Start here** to understand how any AI call resolves to a real model.
- `ai/provider.ts` — `AIProvider`, every AI-backed capability as one typed method each. **The single most important file for understanding what the app can ask an LLM to do.**
- `ai/prompts.ts` — shared prompt-building helpers (`buildExtractionPrompt`, `buildQuestionPrompt`, `buildSummaryPrompt`, `truncateForBudget`, `GROUNDING_RULES`).
- `ai/schemas.ts` — every Zod schema used with `generateObject` (structured AI output contracts).
- `ai/embeddings.ts` — pgvector embedding generation, gated on `OPENAI_API_KEY`.
- `mastery.ts` — the streak-gated mastery-level ladder. Small, pure, and central — read this to understand "active recall" in this app.
- `study/learn-generator.ts` — Learn mode's adaptive item queue (mastery-weighted reuse + 5 item kinds).
- `study/recall-generator.ts` — Written Recall mode's prompt generation.
- `parsing/index.ts` — file parsing (PDF/DOCX/TXT/MD) + section detection + word-count helpers.
- `auth.ts` — `getOrCreateUser()` / `requireUserId()` — the JIT Clerk-to-DB sync.
- `changelog.ts` — the data `/updates` renders from; keep in sync with `CHANGELOG.md`.
- `utils.ts` — `cn()` (clsx/tailwind-merge), standard shadcn scaffolding.

## `src/server/` — `"use server"` actions, one file roughly per domain

`study-sets.ts` (generation pipeline, CRUD, retry — the biggest file), `sessions.ts` (session lifecycle, mastery updates, streaks, game scores), `settings.ts`, `subjects.ts`, `summaries.ts`, `documents.ts`, `grading.ts` (written-recall grading/explain), `humanizer.ts` (v0.4.0), `seed-demo.ts` (race-safe demo seeding), `queries.ts` (shared read queries for dashboards/library).

## `src/db/`

`schema.ts` — the full Drizzle schema (see DATABASE.md). `index.ts` — the Neon HTTP driver client, with a deliberate `no-store` fetch-cache opt-out.

## `src/proxy.ts`

Next.js 16's renamed middleware entrypoint (was `middleware.ts` in earlier versions — see the AGENTS.md breaking-changes warning). Runs `clerkMiddleware`, gates every route except an explicit public allowlist.

## `public/theme-backgrounds/`

20 generated PNGs (one per non-default color theme), ~244KB total. **Generated, don't hand-edit** — see `scripts/generate-theme-assets.ts`.
