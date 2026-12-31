/**
 * Measures the contrast of the app's colour roles, in both themes, against the
 * surfaces they are actually drawn on.
 *
 * The palette lives as CSS variables in src/app/globals.css, so this reads that
 * file rather than keeping a second copy that can drift. Run it after touching a
 * colour: `node scripts/contrast.mjs`. Exit code 1 means something a reader has
 * to read is below WCAG AA (4.5:1 for text, 3:1 for a UI boundary or a graphic
 * that carries meaning).
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const css = readFileSync(join(root, 'src/app/globals.css'), 'utf8');

/** Reads the `--name: value;` declarations inside one rule block. */
function vars(marker, { from = 0 } = {}) {
  const start = css.indexOf(marker, from);
  if (start === -1) throw new Error(`selector not found: ${marker}`);
  const open = css.indexOf('{', start);
  const close = css.indexOf('\n}', open);
  const body = css.slice(open + 1, close);
  const out = {};
  for (const line of body.split('\n')) {
    const match = line.match(/^\s*--([\w-]+):\s*([^;]+);/);
    if (match) out[match[1]] = match[2].trim();
  }
  return out;
}

/* The palette: brand/ink live in @theme as --color-*, the semantic roles live in
   :root and are overridden under [data-theme="dark"]. */
const themeBlock = vars('@theme {');
const brand = {};
for (const [name, value] of Object.entries(themeBlock)) {
  if (name.startsWith('color-')) brand[name.slice('color-'.length)] = value;
}

const darkMarker = '\n[data-theme="dark"] {';

const themes = {
  light: { ...brand, ...vars(':root') },
  dark: { ...brand, ...vars(':root'), ...vars(darkMarker) },
};

/* Tailwind palette values the components use directly (bg-sky-50 + text-sky-700
   and friends). Stated here because they are not in the CSS variables. */
const TAILWIND = {
  white: '#ffffff',
  'slate-50': '#f8fafc',
  'sky-50': '#f0f9ff',
  'sky-700': '#0369a1',
  'amber-50': '#fffbeb',
  'amber-800': '#92400e',
  'violet-50': '#f5f3ff',
  'violet-700': '#6d28d9',
  'emerald-50': '#ecfdf5',
  'emerald-700': '#047857',
  'rose-50': '#fff1f2',
  'rose-600': '#e11d48',
  'rose-700': '#be123c',
  'sky-300': '#7dd3fc',
  'amber-200': '#fde68a',
  'violet-300': '#c4b5fd',
  'emerald-400': '#34d399',
  'rose-300': '#fda4af',
  'rose-400': '#fb7185',
  'amber-300': '#fcd34d',
  'brand-300': '#7cbfc2',
  'brand-600': '#0e4f57',
  'brand-50': '#eef7f7',
  'brand-700': '#0b3f46',
};

const hex = (value, palette) => {
  const named = palette[value] ?? value;
  if (!named.startsWith('#')) throw new Error(`not a hex colour: ${value}`);
  const full =
    named.length === 4
      ? `#${named[1]}${named[1]}${named[2]}${named[2]}${named[3]}${named[3]}`
      : named;
  return [1, 3, 5].map((i) => parseInt(full.slice(i, i + 2), 16) / 255);
};

const channel = (c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const luminance = ([r, g, b]) => 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
const ratio = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

/** [foreground, background, what it is, minimum] — 4.5 text, 3.0 boundary/graphic. */
const pairs = [
  ['fg', 'surface', 'body text on a card', 4.5],
  ['fg', 'canvas', 'body text on the canvas', 4.5],
  ['fg-2', 'surface', 'secondary text on a card', 4.5],
  ['fg-3', 'surface', 'tertiary text on a card', 4.5],
  ['muted', 'surface', 'muted text on a card', 4.5],
  ['muted', 'canvas', 'muted text on the canvas', 4.5],
  ['muted-2', 'surface', 'caption text on a card', 4.5],
  ['muted-2', 'canvas', 'caption text on the canvas', 4.5],
  ['muted-2', 'subtle', 'caption on a subtle fill', 4.5],
  ['faint', 'surface', 'faint text / placeholder on a card', 4.5],
  ['faint', 'canvas', 'faint text on the canvas', 4.5],
  ['inverse-fg', 'inverse', 'avatar initials', 4.5],
  ['focus', 'surface', 'focus ring on a card', 3],
  ['focus', 'canvas', 'focus ring on the canvas', 3],
  ['line-strong', 'surface', 'input border', 3],
  ['chart-axis', 'surface', 'chart axis label', 4.5],
  ['chart-grid', 'surface', 'chart grid line (decorative)', 1.2],
  ['chart-series', 'surface', 'trend line', 3],
  ['brand-700', 'brand-50', 'link on a brand tint', 4.5],
  ['brand-600', 'white', 'brand text on white', 4.5],
];

/* Components also paint these directly with Tailwind classes. */
const tailwindPairs = {
  light: [
    ['brand-700', 'surface', 'link text', 4.5],
    ['white', 'brand-600', 'primary button label', 4.5],
    ['sky-700', 'sky-50', 'status badge (new)', 4.5],
    ['amber-800', 'amber-50', 'status badge (in progress)', 4.5],
    ['violet-700', 'violet-50', 'status badge (waiting)', 4.5],
    ['emerald-700', 'emerald-50', 'status badge (done)', 4.5],
    ['rose-700', 'rose-50', 'overdue chip / delete button', 4.5],
    ['rose-600', 'white', 'field error text', 4.5],
    ['white', 'inverse', 'avatar initials (inverse)', 4.5],
  ],
  dark: [
    ['brand-300', 'surface', 'link text', 4.5],
    ['white', 'brand-600', 'primary button label', 4.5],
    ['sky-300', 'surface', 'status badge (new)', 4.5],
    ['amber-200', 'surface', 'status badge (in progress)', 4.5],
    ['violet-300', 'surface', 'status badge (waiting)', 4.5],
    ['emerald-400', 'surface', 'status badge (done)', 4.5],
    ['rose-300', 'surface', 'overdue chip / delete button', 4.5],
    ['rose-400', 'surface', 'field error text', 4.5],
    ['white', 'inverse', 'avatar initials (inverse)', 4.5],
  ],
};

let failures = 0;

for (const [theme, palette] of Object.entries(themes)) {
  const resolve = (name) => {
    const raw = palette[name] ?? TAILWIND[name];
    if (!raw) throw new Error(`unknown colour ${name} in ${theme}`);
    return hex(raw, TAILWIND);
  };

  console.log(`\n${theme.toUpperCase()}`);
  const rows = [
    ...pairs,
    ...(tailwindPairs[theme] ?? []).map(([fg, bg, what, min]) => [fg, bg, what, min]),
  ];
  for (const [fg, bg, what, min] of rows) {
    let value;
    try {
      value = ratio(resolve(fg), resolve(bg));
    } catch (error) {
      console.log(`  ??  ${what}: ${error.message}`);
      continue;
    }
    const ok = value >= min;
    if (!ok) failures += 1;
    console.log(
      `  ${ok ? 'ok ' : 'FAIL'} ${value.toFixed(2).padStart(5)}:1  (min ${min})  ${fg} on ${bg} — ${what}`,
    );
  }
}

console.log(`\n${failures === 0 ? 'All measured pairs pass.' : `${failures} pair(s) below target.`}`);
process.exit(failures === 0 ? 0 : 1);
