// Moves the illustrative seed data forward by N months so the demo stays current.
// Usage: node scripts/shift-demo-dates.mjs 2   (rewrites src/**/*.js(x) in place)
// Public holidays (masterData) and birth dates are left alone: only 2024–2026 dates move.
import fs from 'node:fs';
import path from 'node:path';

const N = Number(process.argv[2] ?? 0);
if (!N) { console.error('months?'); process.exit(1); }
const SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const mIdx = (m) => { const s = m.slice(0, 3); return SHORT.indexOf(s); };
const add = (y, m) => { const t = y * 12 + m + N; return [Math.floor(t / 12), t % 12]; };
const dim = (y, m) => new Date(y, m + 1, 0).getDate();
const pad = (n) => String(n).padStart(2, '0');
const YEARS = /^(2024|2025|2026)$/;

function shift(line) {
  if (/type: '(Public|Bank)'/.test(line)) return line; // holidays
  // 2026-08-31 / 2026-08
  line = line.replace(/\b(202[456])-(0[1-9]|1[0-2])(?:-([0-3]\d))?\b(?!\d)/g, (all, y, m, d) => {
    const [ny, nm] = add(+y, +m - 1);
    if (d === undefined) return `${ny}-${pad(nm + 1)}`;
    const wasEnd = +d === dim(+y, +m - 1);
    return `${ny}-${pad(nm + 1)}-${pad(wasEnd ? dim(ny, nm) : Math.min(+d, dim(ny, nm)))}`;
  });
  // 31 Aug 2026 / August 2026 / Aug 2026 / Sept 2026
  line = line.replace(/\b(?:([0-3]?\d) )?(January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sept|Sep|Oct|Nov|Dec) (202[456])\b/g, (all, d, mon, y) => {
    const long = mon.length > 4 && mon !== 'Sept';
    const [ny, nm] = add(+y, mIdx(mon));
    const name = long ? LONG[nm] : SHORT[nm];
    if (!d) return `${name} ${ny}`;
    const wasEnd = +d === dim(+y, mIdx(mon));
    const nd = wasEnd ? dim(ny, nm) : Math.min(+d, dim(ny, nm));
    return `${d.length === 2 ? pad(nd) : nd} ${name} ${ny}`;
  });
  // chart labels 'Aug 26'
  line = line.replace(/(['"`])(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) (2[456])\1/g, (all, q, mon, yy) => {
    const [ny, nm] = add(2000 + +yy, mIdx(mon));
    return `${q}${SHORT[nm]} ${String(ny).slice(2)}${q}`;
  });
  return line;
}

let changed = 0;
(function walk(dir) {
  for (const f of fs.readdirSync(dir)) {
    const p = path.join(dir, f);
    if (fs.statSync(p).isDirectory()) { walk(p); continue; }
    if (!/\.(jsx?|mjs)$/.test(f)) continue;
    const src = fs.readFileSync(p, 'utf8');
    const out = src.split('\n').map(shift).join('\n');
    if (out !== src) { fs.writeFileSync(p, out); changed++; }
  }
})('src');
console.log('files changed', changed);
