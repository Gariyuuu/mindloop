# FEATURES.md — Mindloop

Feature-by-feature status, verified against real code on 2026-08-07 (route exists, component is wired to a server action/route, no obvious dead-end). "Verified" here means "the code path exists and is wired end-to-end" — it does **not** mean manually clicked through in a running browser session; that has not been done as part of this documentation pass. Live functional testing (does it actually work against a real DB/AI key) is unverified — see TESTING.md.

## Core study loop

| Feature | Status | Where | Notes |
|---|---|---|---|
| Paste-text import | Verified (wired) | `src/app/(app)/new/page.tsx`, `src/components/study/new-study-set-form.tsx` -> `generateStudySetFromText` | |
| Document upload (PDF/DOCX/TXT/MD) | Verified (wired) | `src/app/api/documents/upload/route.ts`, `src/lib/parsing/index.ts` | |
| AI flashcard generation, source-grounded | Verified (wired) | `AIProvider.extractStudySet`, `src/server/study-sets.ts` | Includes AI quality-check pass before persisting |
| Flashcards mode | Verified (wired) | `src/app/(app)/sets/[setId]/flashcards/page.tsx`, `src/components/study/flashcards-session.tsx` | |
| Learn mode (adaptive queue) | Verified (wired) | `src/lib/study/learn-generator.ts`, `src/components/study/learn-session.tsx` | Mastery-weighted item reuse, 5 item kinds |
| Test mode | Verified (wired) | `src/app/(app)/sets/[setId]/test/page.tsx`, `src/components/study/test-workspace.tsx` / test-runner.tsx | AI-generated questions, `generateQuestionsForSet` |
| Match mode | Verified (wired) | `src/app/(app)/sets/[setId]/match/page.tsx`, `src/components/study/match-game.tsx` | Uses AI-generated `matchText` short definitions |
| Blast mode | Verified (wired) | `src/app/(app)/sets/[setId]/blast/page.tsx`, `src/components/study/blast-game.tsx` | Timed game, `recordGameScore` |
| Written Recall mode | Verified (wired) | `src/app/(app)/sets/[setId]/recall/page.tsx`, `src/lib/study/recall-generator.ts` | AI-graded (`gradeWrittenAnswer`), not exact-match |
| AI Tutor (per-set) | Verified (wired) | `src/app/(app)/sets/[setId]/tutor/page.tsx`, `/tutor` (general), `src/app/api/tutor/chat/route.ts` | Semantic + keyword-fallback retrieval, streaming |
| Summarize mode | Verified (wired) | `src/app/(app)/documents/[documentId]/summary/page.tsx`, `src/components/study/summary-workspace.tsx`, `AIProvider.summarizeContent` | 6 styles per `summarySchema` prompt (`src/lib/ai/prompts.ts`) |
| Study set editor (add/edit/delete cards, regenerate) | Verified (wired) | `src/components/study/term-editor-list.tsx`, `updateTerm`/`deleteTerm`/`addTerm`/`regenerateTermExample`/`regenerateTermDefinition` in `src/server/study-sets.ts` | |
| Mastery tracking | Verified (wired) | `src/lib/mastery.ts`, `src/server/sessions.ts` (`updateMastery`) | Streak-gated, see ARCHITECTURE.md |
| Study streaks | Verified (wired) | `bumpStreak` in `src/server/sessions.ts`, `users.current_streak`/`longest_streak` | |
| Progress dashboard | Verified (wired) | `src/app/(app)/progress/page.tsx`, `src/components/study/progress-chart.tsx` | recharts-based |
| Library (subjects/search/filters) | Verified (wired) | `src/app/(app)/library/page.tsx`, `src/components/study/library-browser.tsx`, `src/server/subjects.ts` | |
| Command palette (⌘K) | Verified (wired) | `src/components/layout/command-palette.tsx` (`cmdk`) | |
| Guest mode (no account) | Verified (wired) | `/try`, `src/app/api/guest/generate/route.ts`, `src/components/study/guest-try-form.tsx` / guest-flashcards.tsx | In-memory only, no persistence |
| Retry failed generation | Verified (wired) | `src/components/study/retry-generation-button.tsx`, `retryStudySetGeneration` | |

## v0.4.0 additions (committed this session, `7d8e447`)

| Feature | Status | Where | Notes |
|---|---|---|---|
| Humanizer (AI text rewriting, 4 tones) | Verified (wired) | `/humanizer`, `src/server/humanizer.ts`, `AIProvider.humanizeText` | Natural/Casual/Professional/Academic |
| 20 additional color themes (25 total) | Verified (wired) | `src/components/color-theme-provider.tsx`, `scripts/generate-theme-assets.ts` | Tileable generated PNG backgrounds |

## Platform / infra

| Feature | Status | Where | Notes |
|---|---|---|---|
| Clerk auth | Verified (wired) | `src/proxy.ts`, `src/lib/auth.ts` | JIT user sync + optional webhook |
| Clerk webhook sync | Verified (wired) | `src/app/api/webhooks/clerk/route.ts` | svix-verified; CHANGELOG v0.2.0 claims "verified, live" — unconfirmed by this session directly, taking the changelog's own account at face value since the code path is real and correctly implemented |
| Provider-agnostic AI layer | Verified (wired) | `src/lib/ai/models.ts`, `src/lib/ai/provider.ts` | 5 providers: anthropic/openai/gemini/custom/goat-ai |
| Semantic tutor retrieval (pgvector) | Verified (wired), conditional | `src/lib/ai/embeddings.ts`, requires `OPENAI_API_KEY` | Falls back to keyword search otherwise |
| Light/dark/system theme | Verified (wired) | `src/components/theme-provider.tsx` (next-themes) | |
| Demo content seeding | Verified (wired) | `src/server/seed-demo.ts` | Race-safe, see ARCHITECTURE.md |
| LaTeX + code rendering | Verified (wired) | `src/components/study/formatted-text.tsx` (react-katex, rehype-highlight) | |

## Not present / explicitly out of scope

- **No spaced-repetition scheduling algorithm** (no SM-2/Anki-style intervals or due dates) — see ARCHITECTURE.md for what exists instead (mastery streaks + adaptive Learn-mode weighting).
- **No automated test suite** — see TESTING.md.
- **No stable production domain/alias** — see DEPLOYMENT.md.
