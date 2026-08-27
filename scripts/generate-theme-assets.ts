/**
 * Generates the CSS color palette + tileable PNG background pattern for each
 * of the 20 extra color themes. Run with `npx tsx scripts/generate-theme-assets.ts`.
 * Writes:
 *   - src/app/theme-palettes-extra.css  (imported from globals.css)
 *   - public/theme-backgrounds/{id}.png (one per theme)
 *   - scripts/generated-theme-manifest.json (consumed manually to update color-theme-provider.tsx)
 */
import { writeFileSync, mkdirSync } from "fs";
import { join } from "path";
import sharp from "sharp";

type Pattern = "dots" | "grid" | "diagonal" | "waves" | "hex" | "confetti" | "topo" | "leaves";

type ThemeRecipe = {
  id: string;
  label: string;
  primaryHue: number;
  accentHue: number;
  pattern: Pattern;
};

const RECIPES: ThemeRecipe[] = [
  { id: "kyoto", label: "Kyoto", primaryHue: 20, accentHue: 35, pattern: "leaves" },
  { id: "nordic", label: "Nordic", primaryHue: 215, accentHue: 200, pattern: "grid" },
  { id: "desert", label: "Desert", primaryHue: 45, accentHue: 25, pattern: "dots" },
  { id: "midnight", label: "Midnight", primaryHue: 250, accentHue: 230, pattern: "confetti" },
  { id: "coral-reef", label: "Coral Reef", primaryHue: 180, accentHue: 15, pattern: "waves" },
  { id: "lavender", label: "Lavender Fields", primaryHue: 280, accentHue: 300, pattern: "dots" },
  { id: "autumn", label: "Autumn", primaryHue: 35, accentHue: 15, pattern: "leaves" },
  { id: "aurora", label: "Aurora", primaryHue: 150, accentHue: 280, pattern: "waves" },
  { id: "rose-gold", label: "Rose Gold", primaryHue: 350, accentHue: 45, pattern: "confetti" },
  { id: "emerald", label: "Emerald", primaryHue: 155, accentHue: 90, pattern: "hex" },
  { id: "cyberpunk", label: "Cyberpunk", primaryHue: 320, accentHue: 190, pattern: "grid" },
  { id: "vintage-paper", label: "Vintage Paper", primaryHue: 40, accentHue: 50, pattern: "topo" },
  { id: "ocean-depths", label: "Ocean Depths", primaryHue: 220, accentHue: 190, pattern: "waves" },
  { id: "volcanic", label: "Volcanic", primaryHue: 15, accentHue: 30, pattern: "topo" },
  { id: "mint", label: "Mint", primaryHue: 160, accentHue: 170, pattern: "dots" },
  { id: "peach", label: "Peach", primaryHue: 30, accentHue: 45, pattern: "confetti" },
  { id: "slate", label: "Slate", primaryHue: 230, accentHue: 220, pattern: "grid" },
  { id: "amethyst", label: "Amethyst", primaryHue: 290, accentHue: 260, pattern: "hex" },
  { id: "honeycomb", label: "Honeycomb", primaryHue: 70, accentHue: 45, pattern: "hex" },
  { id: "galaxy", label: "Galaxy", primaryHue: 260, accentHue: 220, pattern: "confetti" },
];

// ---------------------------------------------------------------------------
// Palette generation — same oklch formula/style as the original 5 themes,
// parameterized by two hues so 20 distinct themes stay maintainable.
// ---------------------------------------------------------------------------
function hue(h: number) {
  return ((h % 360) + 360) % 360;
}

function paletteCSS(r: ThemeRecipe): string {
  const p = r.primaryHue;
  const a = r.accentHue;
  const c2 = hue(p + 120);
  const c3 = hue(p + 60);
  const c4 = hue(p + 200);

  const light = `[data-theme="${r.id}"] {
  --background: oklch(0.985 0.012 ${a});
  --foreground: oklch(0.28 0.035 ${p});
  --card: oklch(1 0 0);
  --card-foreground: oklch(0.28 0.035 ${p});
  --popover: oklch(1 0 0);
  --popover-foreground: oklch(0.28 0.035 ${p});
  --primary: oklch(0.56 0.17 ${p});
  --primary-foreground: oklch(0.99 0.005 ${p});
  --secondary: oklch(0.945 0.02 ${p});
  --secondary-foreground: oklch(0.32 0.045 ${p});
  --muted: oklch(0.955 0.015 ${a});
  --muted-foreground: oklch(0.5 0.03 ${p});
  --accent: oklch(0.9 0.06 ${a});
  --accent-foreground: oklch(0.32 0.08 ${a});
  --destructive: oklch(0.58 0.22 25);
  --border: oklch(0.9 0.02 ${p});
  --input: oklch(0.600 0.02 ${p});
  --ring: oklch(0.56 0.17 ${p});
  --chart-1: oklch(0.56 0.17 ${p});
  --chart-2: oklch(0.65 0.15 ${a});
  --chart-3: oklch(0.6 0.14 ${c2});
  --chart-4: oklch(0.62 0.17 ${c3});
  --chart-5: oklch(0.58 0.11 ${c4});
  --sidebar: oklch(0.96 0.015 ${a});
  --sidebar-foreground: oklch(0.32 0.035 ${p});
  --sidebar-primary: oklch(0.56 0.17 ${p});
  --sidebar-primary-foreground: oklch(0.99 0.005 ${p});
  --sidebar-accent: oklch(0.92 0.025 ${p});
  --sidebar-accent-foreground: oklch(0.32 0.045 ${p});
  --sidebar-border: oklch(0.9 0.02 ${p});
  --sidebar-ring: oklch(0.56 0.17 ${p});
  --theme-bg-image: url(/theme-backgrounds/${r.id}.png);
}`;

  const dark = `.dark[data-theme="${r.id}"] {
  --background: oklch(0.18 0.028 ${p});
  --foreground: oklch(0.9 0.018 ${a});
  --card: oklch(0.22 0.032 ${p});
  --card-foreground: oklch(0.9 0.018 ${a});
  --popover: oklch(0.21 0.032 ${p});
  --popover-foreground: oklch(0.9 0.018 ${a});
  --primary: oklch(0.72 0.16 ${p});
  --primary-foreground: oklch(0.16 0.03 ${p});
  --secondary: oklch(0.28 0.03 ${p});
  --secondary-foreground: oklch(0.9 0.018 ${a});
  --muted: oklch(0.26 0.026 ${p});
  --muted-foreground: oklch(0.66 0.03 ${a});
  --accent: oklch(0.34 0.08 ${a});
  --accent-foreground: oklch(0.88 0.09 ${a});
  --destructive: oklch(0.68 0.2 20);
  --border: oklch(1 0 0 / 10%);
  --input: oklch(0.600 0.02 ${p});
  --ring: oklch(0.72 0.16 ${p});
  --chart-1: oklch(0.72 0.16 ${p});
  --chart-2: oklch(0.74 0.14 ${a});
  --chart-3: oklch(0.7 0.13 ${c2});
  --chart-4: oklch(0.7 0.17 ${c3});
  --chart-5: oklch(0.66 0.11 ${c4});
  --sidebar: oklch(0.15 0.026 ${p});
  --sidebar-foreground: oklch(0.86 0.016 ${a});
  --sidebar-primary: oklch(0.72 0.16 ${p});
  --sidebar-primary-foreground: oklch(0.16 0.03 ${p});
  --sidebar-accent: oklch(0.26 0.026 ${p});
  --sidebar-accent-foreground: oklch(0.9 0.018 ${a});
  --sidebar-border: oklch(1 0 0 / 10%);
  --sidebar-ring: oklch(0.72 0.16 ${p});
  --theme-bg-image: url(/theme-backgrounds/${r.id}.png);
}`;

  return `${light}\n${dark}`;
}

// ---------------------------------------------------------------------------
// Pattern generation — tileable 480x480 SVGs, transparent background, low-
// alpha shapes in the theme's hue so they read as a subtle texture, not noise.
// ---------------------------------------------------------------------------
const SIZE = 480;

function hsla(h: number, alpha: number, l = 50, s = 70) {
  return `hsla(${hue(h)}, ${s}%, ${l}%, ${alpha})`;
}

function svgWrap(inner: string) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}" viewBox="0 0 ${SIZE} ${SIZE}">${inner}</svg>`;
}

function patternDots(h: number): string {
  const step = 40;
  let shapes = "";
  for (let y = step / 2; y < SIZE; y += step) {
    for (let x = step / 2; x < SIZE; x += step) {
      const r = 2 + ((x * 7 + y * 13) % 5);
      shapes += `<circle cx="${x}" cy="${y}" r="${r}" fill="${hsla(h, 0.12)}"/>`;
    }
  }
  return svgWrap(shapes);
}

function patternGrid(h: number): string {
  const step = 48;
  let shapes = "";
  for (let x = 0; x <= SIZE; x += step) shapes += `<line x1="${x}" y1="0" x2="${x}" y2="${SIZE}" stroke="${hsla(h, 0.1)}" stroke-width="1"/>`;
  for (let y = 0; y <= SIZE; y += step) shapes += `<line x1="0" y1="${y}" x2="${SIZE}" y2="${y}" stroke="${hsla(h, 0.1)}" stroke-width="1"/>`;
  return svgWrap(shapes);
}

function patternDiagonal(h: number): string {
  const step = 32;
  let shapes = "";
  for (let i = -SIZE; i < SIZE * 2; i += step) {
    shapes += `<line x1="${i}" y1="0" x2="${i + SIZE}" y2="${SIZE}" stroke="${hsla(h, 0.08)}" stroke-width="2"/>`;
  }
  return svgWrap(shapes);
}

function patternWaves(h: number): string {
  let shapes = "";
  for (let row = 0; row < 5; row++) {
    const yBase = row * 100 + 30;
    const path = `M0,${yBase} C ${SIZE * 0.25},${yBase - 24} ${SIZE * 0.25},${yBase + 24} ${SIZE * 0.5},${yBase} S ${SIZE},${yBase - 24} ${SIZE},${yBase}`;
    shapes += `<path d="${path}" fill="none" stroke="${hsla(h + row * 6, 0.12)}" stroke-width="2.5"/>`;
  }
  return svgWrap(shapes);
}

function patternHex(h: number): string {
  const r = 26;
  const w = Math.sqrt(3) * r;
  const hgt = 2 * r * 0.75;
  let shapes = "";
  for (let row = -1; row < SIZE / hgt + 1; row++) {
    for (let col = -1; col < SIZE / w + 1; col++) {
      const cx = col * w + (row % 2 ? w / 2 : 0);
      const cy = row * hgt;
      const pts = Array.from({ length: 6 }, (_, i) => {
        const angle = (Math.PI / 180) * (60 * i - 30);
        return `${(cx + r * Math.cos(angle)).toFixed(1)},${(cy + r * Math.sin(angle)).toFixed(1)}`;
      }).join(" ");
      shapes += `<polygon points="${pts}" fill="none" stroke="${hsla(h, 0.12)}" stroke-width="1.2"/>`;
    }
  }
  return svgWrap(shapes);
}

function patternConfetti(h: number): string {
  let shapes = "";
  let seed = 17;
  const rand = () => {
    seed = (seed * 9301 + 49297) % 233280;
    return seed / 233280;
  };
  for (let i = 0; i < 70; i++) {
    const x = rand() * SIZE;
    const y = rand() * SIZE;
    const r = 1 + rand() * 3;
    const alpha = 0.08 + rand() * 0.14;
    const hh = h + (rand() - 0.5) * 40;
    shapes += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}" fill="${hsla(hh, alpha)}"/>`;
  }
  return svgWrap(shapes);
}

function patternTopo(h: number): string {
  let shapes = "";
  const cx = SIZE / 2;
  const cy = SIZE / 2;
  for (let i = 1; i <= 8; i++) {
    const rx = i * 30 + (i % 2) * 10;
    const ry = i * 26;
    shapes += `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="none" stroke="${hsla(h, 0.1)}" stroke-width="1.5" transform="rotate(${i * 8} ${cx} ${cy})"/>`;
  }
  return svgWrap(shapes);
}

function patternLeaves(h: number): string {
  let shapes = "";
  let seed = 42;
  const rand = () => {
    seed = (seed * 9301 + 49297) % 233280;
    return seed / 233280;
  };
  for (let i = 0; i < 22; i++) {
    const x = rand() * SIZE;
    const y = rand() * SIZE;
    const rot = rand() * 360;
    const s = 10 + rand() * 10;
    const hh = h + (rand() - 0.5) * 20;
    shapes += `<g transform="translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${rot.toFixed(0)})">
      <path d="M0,0 C ${s * 0.6},-${s * 0.5} ${s},-${s * 0.1} 0,${s} C -${s},-${s * 0.1} -${s * 0.6},-${s * 0.5} 0,0 Z" fill="${hsla(hh, 0.14)}"/>
    </g>`;
  }
  return svgWrap(shapes);
}

const PATTERN_FNS: Record<Pattern, (h: number) => string> = {
  dots: patternDots,
  grid: patternGrid,
  diagonal: patternDiagonal,
  waves: patternWaves,
  hex: patternHex,
  confetti: patternConfetti,
  topo: patternTopo,
  leaves: patternLeaves,
};

async function main() {
  const outDir = join(process.cwd(), "public", "theme-backgrounds");
  mkdirSync(outDir, { recursive: true });

  let css = `/* Auto-generated by scripts/generate-theme-assets.ts — do not hand-edit. */\n\n`;
  const manifest: { id: string; label: string; swatch: [string, string] }[] = [];

  for (const r of RECIPES) {
    const svg = PATTERN_FNS[r.pattern](r.accentHue);
    const png = await sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toBuffer();
    writeFileSync(join(outDir, `${r.id}.png`), png);

    css += paletteCSS(r) + "\n\n";

    manifest.push({
      id: r.id,
      label: r.label,
      swatch: [`oklch(0.56 0.17 ${r.primaryHue})`, `oklch(0.9 0.06 ${r.accentHue})`],
    });
    console.log(`✓ ${r.id} (${r.pattern}, hues ${r.primaryHue}/${r.accentHue})`);
  }

  writeFileSync(join(process.cwd(), "src", "app", "theme-palettes-extra.css"), css);
  writeFileSync(join(process.cwd(), "scripts", "generated-theme-manifest.json"), JSON.stringify(manifest, null, 2));
  console.log(`\nWrote ${RECIPES.length} palettes to src/app/theme-palettes-extra.css`);
  console.log(`Wrote ${RECIPES.length} PNGs to public/theme-backgrounds/`);
  console.log(`Wrote manifest to scripts/generated-theme-manifest.json`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
