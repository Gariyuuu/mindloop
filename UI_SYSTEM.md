# UI_SYSTEM.md — Mindloop

Verified directly against `components.json`, `src/app/globals.css`, `src/app/layout.tsx`, and `src/components/ui/button.tsx` on 2026-08-07.

## Foundation: shadcn + Tailwind v4

- `components.json`: `style: "radix-nova"`, `baseColor: "neutral"`, `cssVariables: true`, `iconLibrary: "lucide"`, RSC-enabled. Aliases: `@/components`, `@/components/ui`, `@/lib`, `@/lib/utils` (`cn()`).
- Tailwind v4's CSS-first config: no `tailwind.config.js` — theme tokens are declared directly in `src/app/globals.css` via `@theme inline { ... }`, mapping semantic names (`--color-primary`, `--color-border`, etc.) to CSS custom properties (`--primary`, `--border`, ...) that are then redefined per color theme (see below).
- Component primitives live in `src/components/ui/` (Button, Card, Dialog, DropdownMenu, Select, Tabs, Tooltip, Sheet, Command, etc.) — standard shadcn output, built on Radix UI (`radix-ui` package) + `class-variance-authority` (cva) for variants + `tailwind-merge`/`clsx` via `cn()`.

## Fonts

Three font variables set on `<html>` in `src/app/layout.tsx`:
- `--font-geist-sans` (Geist, body/sans default)
- `--font-geist-mono` (Geist Mono, code)
- `--font-display` (Lexend, weights 500/600/700) — mapped to both `--font-display` and `--font-heading` in the Tailwind theme block. Used via `font-display` utility class for page titles (e.g. `<h1 className="font-display text-2xl font-semibold">` — see `src/app/(app)/humanizer/page.tsx`).

## Color system: OKLCH + a 2-layer theme model

Every color token is defined in `oklch(...)` space, in two independent, stackable layers:

1. **Light/dark mode** — via `next-themes` (`ThemeProvider attribute="class"`), toggling a `.dark` class on `<html>`. `defaultTheme="system"`.
2. **Color theme** — via `ColorThemeProvider` (`src/components/color-theme-provider.tsx`), setting `data-theme="<value>"` on the root element, independent of light/dark. There's a `NO_FLASH_COLOR_THEME_SCRIPT` inline script in the root layout (runs before paint) to avoid a flash-of-wrong-theme on load.

These compose: e.g. `.dark[data-theme="kyoto"] { ... }` selectors exist in `src/app/theme-palettes-extra.css` for every non-default theme, defining the full token set (`--background`, `--foreground`, `--card`, `--popover`, `--primary`, `--secondary`, `--muted`, `--accent`, `--destructive`, `--border`, `--input`, `--ring`, `--chart-1..5`, `--sidebar*`) twice — once for light, once under `.dark`.

**25 color themes total**, in two tiers (`COLOR_THEMES` in `src/components/color-theme-provider.tsx`):
- **5 original** (`hasBackground: false`): Mindloop (default), Tokyo Night, Sakura, Forest, Sunset — palette only, no background image.
- **20 generated** (`hasBackground: true`, v0.4.0): Kyoto, Nordic, Desert, Midnight, Coral Reef, Lavender Fields, Autumn, Aurora, Rose Gold, Emerald, Cyberpunk, Vintage Paper, Ocean Depths, Volcanic, Mint, Peach, Slate, Amethyst, Honeycomb, Galaxy — each also sets `--theme-bg-image: url(/theme-backgrounds/<id>.png)`, applied to `body` in `src/app/globals.css` (`background-image: var(--theme-bg-image, none); background-repeat: repeat; background-attachment: fixed;`). Backgrounds are tileable, procedurally generated (not stock art) — see `scripts/generate-theme-assets.ts` (8 pattern types: dots/grid/diagonal/waves/hex/confetti/topo/leaves).

Don't hand-edit `src/app/theme-palettes-extra.css` or the theme PNGs — regenerate via the script (see FILE_MAP.md / CLAUDE.md).

Brand accent colors also exist as flat hex constants (not theme-dependent): `--color-loop-violet` (#8b5cf6), `--color-loop-indigo` (#6366f1), `--color-loop-amber` (#f59e0b), `--color-loop-emerald` (#10b981), `--color-loop-rose` (#f43f5e).

## Radius scale

Everything derives from one `--radius` custom property: `--radius-sm` = 0.6×, `--radius-md` = 0.8×, `--radius-lg` = 1×, `--radius-xl` = 1.4×, up to `--radius-4xl` = 2.6×. Change the single `--radius` value to rescale the whole app's corner rounding.

## Component conventions (observed from `src/components/ui/button.tsx`, generalize across `src/components/ui/`)

- Variants via `cva`: `default | outline | secondary | ghost | destructive | link`.
- Sizes: `default | xs | sm | lg | icon | icon-xs | icon-sm | icon-lg` — icon-only buttons get dedicated square sizes rather than padding hacks.
- `data-slot`, `data-variant`, `data-size` attributes are set on every primitive (used for CSS targeting, e.g. `in-data-[slot=button-group]:rounded-lg`).
- `asChild` prop pattern (via Radix `Slot`) is used throughout for polymorphic rendering (e.g. a Button that renders as a Link).
- Icons: Lucide, sized via `[&_svg:not([class*='size-'])]:size-4`-style arbitrary variants so an icon defaults to a sensible size unless explicitly overridden.

## Motion / feedback

- `framer-motion` is a dependency (used for animated transitions — not exhaustively audited per-component in this pass).
- Toasts: `sonner` (`richColors`, `position="bottom-right"`, mounted once in the root layout).
- Tooltips: Radix Tooltip, `delayDuration={200}` globally via `TooltipProvider` in the root layout.
- `users.animations_enabled` / `sound_enabled` exist as per-user settings fields (see DATABASE.md) — implies animations/sound are meant to be toggleable, though this pass didn't trace every consumer of those flags.

## Rich content rendering

`src/components/study/formatted-text.tsx` — shared renderer for AI-generated content: `react-markdown` + `remark-gfm` + `remark-math`/`rehype-katex` (LaTeX) + `rehype-highlight` (syntax-highlighted code blocks). Used across flashcards, summaries, and the AI Tutor so formula/code formatting is consistent everywhere AI output is displayed.

## W5 narrative family layer (added 2026-09-05)

This project now loads **`~/Projects/.design-system/families/narrative.css`
v1.0**, vendored locally — see the `SESSION_LOG.md` entry for that date for what
it owns and what changed here. The hierarchy is:

```
MASTER.css  ->  families/narrative.css  ->  project globals
```

Two standing rules:

1. **The vendored copy is never patched in place.** Fix
   `~/Projects/.design-system/families/narrative.css` and re-vendor, or the
   copies drift and the layer stops meaning anything.
2. **The layer carries no colour.** It names slots — `--dlg-accent`,
   `--dlg-accent-ink`, `--dlg-name-ground`, `--prog-track`, `--prog-fill`,
   `--portrait-ring-color`, `--portrait-edge-color` — which this project fills
   from its own palette. Re-tinting the shared classes means changing a slot
   fill here, never editing the layer.

Class prefix is `w5-` (`.w5-dialogue*`, `.w5-meter*`, `.w5-streak`,
`.w5-portrait*`, `.w5-caret`, `.w5-continue*`). It names the portfolio group the
family was cut for, not a version that expires.
