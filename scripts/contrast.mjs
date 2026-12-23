// Reads the real tokens and checks every text and background pair the page uses.
// WCAG 2 AA needs 4.5:1 for normal text and 3:1 for control borders.
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../src/styles/tokens.css', import.meta.url), 'utf8');
const token = (name) => css.match(new RegExp(`--${name}:\\s*(#[0-9a-f]{6})`, 'i'))[1];

const luminance = (hex) =>
  [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
    .reduce((sum, c, i) => sum + c * [0.2126, 0.7152, 0.0722][i], 0);

const ratio = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

const pairs = [
  ['#ffffff', 'accent', 4.5],
  ['#ffffff', 'accent-hover', 4.5],
  ['accent', 'surface', 4.5],
  ['ink', 'surface', 4.5],
  ['ink', 'accent-soft', 4.5],
  ['ink', 'warn-soft', 4.5],
  ['text', 'surface', 4.5],
  ['muted', 'surface', 4.5],
  ['muted', 'surface-soft', 4.5],
  ['good', 'surface', 4.5],
  ['warn', 'surface', 4.5],
  ['warn', 'warn-soft', 4.5],
  ['bad', 'surface', 4.5],
  ['bad', 'bad-soft', 4.5],
  ['line-strong', 'surface', 3],
];

const hex = (v) => (v.startsWith('#') ? v : token(v));
let failed = false;
for (const [fg, bg, min] of pairs) {
  const r = ratio(hex(fg), hex(bg));
  if (r < min) failed = true;
  console.log(`${r >= min ? 'pass' : 'FAIL'}  ${r.toFixed(2)}:1  (needs ${min})  ${fg} on ${bg}`);
}
console.log(`\nFor reference, white on FileSure's #A860B9 is ${ratio('#ffffff', '#A860B9').toFixed(2)}:1`);
process.exit(failed ? 1 : 0);
