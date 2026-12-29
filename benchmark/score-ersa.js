/* Scores the Ersa scripts. It measures boxes itself, and doesn't use Ersa's own layout checks. */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { createCanvas, Path2D } from '@napi-rs/canvas';
import { createEngine, FORMATS } from '../src/index.js';

/* round 1 is in this folder; for the others, give the name of theirs, like: node benchmark/score-ersa.js round-2 */
const here = path => new URL(`${process.argv[2] ? `${process.argv[2]}/` : ''}${path}`, import.meta.url);
/* "node benchmark/score-ersa.js round-3 second" scores the second tries, in ersa-second. Scripts that were clean at first have none */
const second = process.argv[3] === 'second' ? '-second' : '';
const { w, h } = FORMATS.wide;
const results = [];
for (const { id, topic } of JSON.parse(readFileSync(here('topics.json'), 'utf8'))) {
  const file = here(`ersa${second}/${id}.scene`);
  if (!existsSync(file)) continue;
  const row = { id, topic, runs: false, offScreen: false, overlap: false, notes: [] };
  const film = createEngine(createCanvas(w, h), { Path2D }).compile(readFileSync(file, 'utf8'));
  /* messages about layout or unused things don't stop a script; every other message means a line was not understood */
  const rejected = film.probs.filter(
    p => !/ at [\d.]+s\.|is made but never shown|is outside what the camera shows|is already on screen/.test(p.msg),
  );
  row.runs = film.steps.length > 0 && rejected.length === 0;
  row.notes.push(...rejected.map(p => `line ${p.line}: ${p.msg}`));
  for (const step of film.steps) {
    const { z } = step.camB;
    if (z > 1.01) continue; // a close-up cuts things off on purpose
    const boxes = [...step.b.values()]
      .filter(o => (o.type === 'text' || o.type === 'code') && o.alpha > 0) // Manim's code blocks count as text too
      .map(o => ({ name: o.id, l: o.x - o.w / 2, r: o.x + o.w / 2, t: o.y - o.h / 2, b: o.y + o.h / 2 }));
    for (const q of boxes)
      if (q.l < -1 || q.t < -1 || q.r > w + 1 || q.b > h + 1)
        ((row.offScreen = true), row.notes.push(`"${step.text}": ${q.name} is off screen`));
    boxes.forEach((p, i) =>
      boxes.slice(i + 1).forEach(q => {
        const area = Math.max(0, Math.min(p.r, q.r) - Math.max(p.l, q.l)) * Math.max(0, Math.min(p.b, q.b) - Math.max(p.t, q.t));
        if (area > 0.02 * Math.min((p.r - p.l) * (p.b - p.t), (q.r - q.l) * (q.b - q.t)))
          ((row.overlap = true), row.notes.push(`"${step.text}": ${p.name} and ${q.name} overlap`));
      }),
    );
  }
  row.notes = [...new Set(row.notes)].slice(0, 6);
  row.clean = row.runs && !row.offScreen && !row.overlap;
  results.push(row);
}
writeFileSync(here(`results-ersa${second}.json`), JSON.stringify(results, null, 2) + '\n');
const count = key => results.filter(r => r[key]).length;
console.log(
  `Ersa, ${results.length} scripts: ${count('runs')} run, ${count('offScreen')} off screen, ${count('overlap')} overlap, ${count('clean')} clean`,
);
for (const r of results.filter(r => !r.clean)) console.log(`${r.id} ${r.topic}\n  ${r.notes.join('\n  ')}`);
