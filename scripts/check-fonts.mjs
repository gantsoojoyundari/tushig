// Verifies the fonts really contain every Mongolian Cyrillic letter (incl. Ө ө Ү ү).
// Usage: node scripts/check-fonts.mjs [--all]
import * as fontkit from 'fontkit';
import { readdirSync, existsSync } from 'node:fs';

const letters = 'АБВГДЕЁЖЗИЙКЛМНОӨПРСТУҮФХЦЧШЩЪЫЬЭЮЯабвгдеёжзийклмноөпрстуүфхцчшщъыьэюя';
const root = 'node_modules/@fontsource/';
const all = process.argv.includes('--all');
const fonts = (all
  ? ['press-start-2p', 'pixelify-sans', 'handjet', 'tiny5', 'cormorant']
  : ['press-start-2p', 'handjet', 'cormorant']
).filter((f) => existsSync(root + f));

let bad = false;
for (const f of fonts) {
  const dir = `${root}${f}/files/`;
  const have = new Set();
  for (const file of readdirSync(dir).filter((n) => /-400-normal\.woff2$/.test(n)))
    for (const cp of fontkit.openSync(dir + file).characterSet) have.add(cp);
  const missing = [...letters].filter((c) => !have.has(c.codePointAt(0)));
  if (missing.length) bad = true;
  console.log(f.padEnd(16), missing.length ? 'MISSING ' + missing.join(' ') : 'OK (all 70 letters)');
}
process.exit(bad && !all ? 1 : 0);
