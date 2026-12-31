/* Blocks of code, in colors, whose lines travel when the code changes. */
import { COL } from '../data/looks.js';
import { rounded } from '../engine/corners.js';
import { lerp } from '../engine/tools.js';

const WORDS = new Set(
  `and as assert async await break case catch class const continue def default del do echo elif else end enum except export extends
  false final finally fn for foreach from func function global if impl implements import in include interface is lambda let local loop
  match mod mut new nil none not null or package pass private protected pub public raise repeat return select self static struct super
  switch then this throw trait true try type typeof undefined until use using var void where while with yield
  int float double char bool boolean string long unsigned auto namespace template begin insert update delete into values create table
  order by group having limit join on`.split(/\s+/),
);
const INK = { word: '#c792ff', text: '#8ddb8c', number: '#ffb067', note: '#8a8a8a', call: '#7db4ff', plain: '#ececec' };
/* splits a line into pieces with a color each */
function inked(line, lang) {
  const hash = !/^(js|javascript|ts|typescript|java|c|cpp|c\+\+|rust|go|css|sql|lua|kotlin|swift)$/.test(lang),
    dashes = /^(sql|lua|haskell)$/.test(lang);
  const parts =
    line.match(
      /\/\/.*|\/\*.*?(?:\*\/|$)|#.*|--.*|"(?:\\.|[^"\\])*"?|'(?:\\.|[^'\\])*'?|`[^`]*`?|\d[\w.]*|[A-Za-z_$][\w$]*|\s+|./g,
    ) ?? [];
  const out = [];
  for (let i = 0; i < parts.length; i++) {
    const q = parts[i],
      note = q.startsWith('//')
        ? lang !== 'python'
        : q.startsWith('/*') || (q[0] === '#' && hash) || (q.startsWith('--') && q.length > 1 && dashes);
    if (note) {
      out.push([q, INK.note]);
      continue;
    }
    if ((q[0] === '#' || q.startsWith('--') || q.startsWith('//')) && q.length > 1) {
      /* not a comment in this language, so the rest of the line is read again */
      const sign = q[0] === '#' ? 1 : 2;
      out.push([q.slice(0, sign), INK.plain], ...inked(q.slice(sign), lang));
      continue;
    }
    const kind = /^["'`]/.test(q)
      ? 'text'
      : /^\d/.test(q)
        ? 'number'
        : /^[A-Za-z_$]/.test(q)
          ? WORDS.has(lang === 'sql' ? q.toLowerCase() : q) || /^(True|False|None)$/.test(q)
            ? 'word'
            : parts[i + 1] === '('
              ? 'call'
              : 'plain'
          : 'plain';
    out.push([q, INK[kind]]);
  }
  return out;
}
const SIZE = 38,
  CELL = SIZE * 0.602,
  LEAD = SIZE * 1.45;
function setCode(o, text, lang = o.lang ?? '') {
  const lines = text.replace(/\t/g, '  ').replace(/\s+$/, '').split('\n');
  while (lines.length && !lines[0].trim()) lines.shift();
  if (!lines.length) throw new Error('A code block needs at least one line of code.');
  if (lines.length > 24) throw new Error('A code block can have up to 24 lines. Show the part that matters.');
  const edge = Math.min(...lines.filter(q => q.trim()).map(q => q.search(/\S/)));
  o.code = lines.map(q => q.slice(edge).trimEnd());
  if (o.code.some(q => q.length > 90)) throw new Error('A line of code can have up to 90 characters.');
  o.lang = lang;
  o.ink = o.code.map(q => inked(q, lang));
  o.focus = null;
}
const codeSize = o => [Math.max(12, ...o.code.map(q => q.length)) * CELL + 72, o.code.length * LEAD + 48];
function sameLines(a, b) {
  const best = Array.from({ length: a.length + 1 }, () => new Uint16Array(b.length + 1));
  for (let i = a.length - 1; i >= 0; i--)
    for (let j = b.length - 1; j >= 0; j--)
      best[i][j] = a[i].trim() === b[j].trim() ? best[i + 1][j + 1] + 1 : Math.max(best[i + 1][j], best[i][j + 1]);
  const to = new Map();
  for (let i = 0, j = 0; i < a.length && j < b.length;) {
    if (a[i].trim() === b[j].trim()) to.set(i++, j++);
    else best[i + 1][j] >= best[i][j + 1] ? i++ : j++;
  }
  return to;
}

export const code = {
  glow: false,
  fits: true,
  size: codeSize,
  make(o, row) {
    const { T, extra, die } = row,
      w = T[row.i],
      lang = typeof w === 'string' && !COL[w] && !['at', 'size', 'above', 'below', 'left', 'right'].includes(w) ? T[row.i++] : '',
      text = extra.body ?? (T[row.i]?.q !== undefined ? T[row.i++].q.replace(/\\n/g, '\n') : null);
    if (text === null) die('Put the code on the lines below, and finish with a line that says end');
    setCode(o, text, lang);
  },
  turn(o, w, row) {
    const { T, extra, die } = row,
      text = extra.body ?? w?.q?.replace(/\\n/g, '\n');
    if (text === undefined) die(`Put the new code on the lines below, like: turn ${o.id} into code`);
    setCode(o, text, extra.body !== undefined && typeof T[row.i] === 'string' ? T[row.i++] : o.lang);
    row.resize(o);
    row.hold = 0.6;
    return true;
  },
  pen:
    ({ g, shape }) =>
    (o, { p, part, al }) => {
      g.translate(o.x, o.y);
      const { a, b } = o,
        k = lerp(a.w / codeSize(a)[0], b.w / codeSize(b)[0], p),
        lead = LEAD * k;
      g.fillStyle = '#1c1c1c';
      g.globalAlpha = al * Math.min(1, part * 3);
      shape(rounded(o.w, o.h, 16));
      g.fill();
      g.font = `500 ${SIZE * k}px "JetBrains Mono", Menlo, Consolas, "DejaVu Sans Mono", "Liberation Mono", monospace`;
      g.textAlign = 'left';
      const cell = CELL * k,
        left = -o.w / 2 + 36 * k,
        top = q => (-(q.code.length - 1) / 2) * lead,
        lit = (q, i) => (q.focus && (i < q.focus[0] || i > q.focus[1]) ? 0.28 : 1);
      const write = (ink, y, alpha, most = Infinity) => {
        if (alpha <= 0) return;
        g.globalAlpha = alpha;
        let c = 0;
        for (const [text, color] of ink) {
          if (c >= most) break;
          g.fillStyle = color;
          /* one letter at a time, so that every font lines up the same way */
          [...text.slice(0, most - c)].forEach((letter, n) => letter !== ' ' && g.fillText(letter, left + (c + n) * cell, y));
          c += text.length;
        }
      };
      const total = b.code.reduce((s, q) => s + q.length + 4, 0);
      if (a.code === b.code || !a.alpha) {
        let gone = total * part;
        b.ink.forEach((ink, i) => {
          write(
            ink,
            top(b) + i * lead,
            al * lerp(a.alpha ? lit(a, i) : lit(b, i), lit(b, i), p),
            part < 1 ? Math.max(0, Math.floor(gone)) : Infinity,
          );
          gone -= b.code[i].length + 4;
        });
      } else {
        /* lines that stay travel to their new place, and the others fade */
        const pair = sameLines(a.code, b.code),
          used = new Set(pair.values());
        a.ink.forEach((ink, i) => {
          const j = pair.get(i);
          if (j === undefined) write(ink, top(a) + i * lead, al * lit(a, i) * Math.max(0, 1 - p * 2.2));
          else write(ink, lerp(top(a) + i * lead, top(b) + j * lead, p), al * lerp(lit(a, i), lit(b, j), p));
        });
        b.ink.forEach((ink, j) => used.has(j) || write(ink, top(b) + j * lead, al * lit(b, j) * Math.max(0, p * 2.2 - 1.2)));
      }
      g.textAlign = 'center';
    },
};
