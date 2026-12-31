/* Reads tables of data, such as CSV files, and answers questions about them in a script: {d.sales}, d.sales > 10. */
import { formula } from '../engine/formula.js';

const MOST = 20000;
const key = text =>
  text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '_')
    .replace(/^_+|_+$/g, '');

/* "1,250.5", "12%" and "$3" are numbers too. Where ; splits the columns, a comma is the decimal point */
function cell(text, comma) {
  const plain = text.trim().replace(/\s+/g, ' ');
  let q = plain.replace(/^[$€£]\s?/, '').replace(/\s?[%€]$/, '');
  if (comma && /^-?\d+,\d+$/.test(q)) q = q.replace(',', '.');
  else if (/^-?\d{1,3}(,\d{3})+(\.\d+)?$/.test(q)) q = q.replaceAll(',', '');
  return /^-?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i.test(q) ? Number(q) : plain;
}

/** Reads rows of values split by commas, semicolons or tabs. The first row holds the names of the columns. */
export function readTable(text) {
  text = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  const first = text.split('\n').find(q => q.trim()) ?? '',
    split = ['\t', ';', ','].map(c => [first.split(c).length, c]).sort((a, b) => b[0] - a[0])[0][1];
  const rows = [];
  let row = [],
    word = '',
    quoted = false;
  const next = () => (row.push(word), (word = ''));
  for (let i = 0; i <= text.length; i++) {
    const c = text[i];
    if (quoted && c !== undefined) {
      if (c !== '"') word += c;
      else if (text[i + 1] === '"') word += text[i++];
      else quoted = false;
    } else if (c === '"' && !word.trim()) [quoted, word] = [true, ''];
    else if (c === split) next();
    else if (c === '\n' || c === undefined) {
      next();
      if (row.some(q => q.trim())) rows.push(row);
      row = [];
    } else word += c;
  }
  if (rows.length < 2) throw new Error('Data needs a first row with the names of the columns, and at least one more row.');
  if (rows.length - 1 > MOST) throw new Error(`Data can have up to ${MOST} rows.`);
  const heads = rows[0].map((q, i) => q.trim() || `column ${i + 1}`),
    columns = [];
  for (const q of heads) {
    const name = key(q) || `column_${columns.length + 1}`;
    let k = 2,
      one = name;
    while (columns.includes(one)) one = `${name}_${k++}`;
    columns.push(one);
  }
  return { heads, columns, rows: rows.slice(1).map(r => columns.map((_, i) => cell(r[i] ?? '', split === ';'))) };
}

const numbersIn = (sheet, k) => sheet.rows.map(r => r[k]).filter(v => typeof v === 'number');
const ASK = {
  max: a => a.reduce((x, y) => Math.max(x, y)),
  min: a => a.reduce((x, y) => Math.min(x, y)),
  sum: a => a.reduce((x, y) => x + y, 0),
  average: a => ASK.sum(a) / a.length,
};
const REF = /(?<![\p{L}\p{N}_.])([a-z]\w*)\.([\p{L}_][\p{L}\p{N}_]*)(?:\.(max|min|sum|average))?/giu;

/** The value of d.sales in the row that is being repeated, or of d.sales.max for the whole column. */
function lookUp(sheet, row, name, column, ask) {
  column = column.toLowerCase();
  if (column === 'count' && !sheet.columns.includes('count') && !ask) return sheet.rows.length;
  const k = sheet.columns.indexOf(column);
  if (k < 0) throw new Error(`The data ${name} has no column "${column}". It has ${sheet.columns.join(', ')}.`);
  if (!ask) {
    if (row === undefined)
      throw new Error(
        `${name}.${column} needs a row. Put it between "repeat ${name}" and "end", or use ${name}.${column}.max, min, sum or average.`,
      );
    return sheet.rows[row][k];
  }
  const all = numbersIn(sheet, k);
  if (!all.length) throw new Error(`The column "${column}" has no numbers.`);
  return ASK[ask.toLowerCase()](all);
}
/** Whether some text is one question and nothing else, such as d.city. */
export const isQuestion = text => [...text.trim().matchAll(REF)][0]?.[0] === text.trim();
/** Whether some text asks for data. */
export const asksData = (text, sheets) => [...text.matchAll(REF)].some(m => sheets.has(m[1].toLowerCase()));
/** Puts the data into a sum. When the text is one question and nothing else, the answer can also be words. */
export function withData(text, { sheets, rows }) {
  const get = (name, column, ask) =>
    lookUp(sheets.get(name.toLowerCase()), rows[name.toLowerCase()], name.toLowerCase(), column, ask);
  const whole = [...text.trim().matchAll(REF)][0];
  if (whole?.[0] === text.trim() && sheets.has(whole[1].toLowerCase())) return get(...whole.slice(1));
  return text.replace(REF, (all, name, column, ask) => {
    if (!sheets.has(name.toLowerCase())) return all;
    const v = get(name, column, ask);
    if (typeof v !== 'number') throw new Error(`${all} is "${v}", which isn't a number.`);
    return `(${v < 1e-6 && v > -1e-6 ? 0 : v.toFixed(10).replace(/\.?0+$/, '')})`;
  });
}

const prime = n => {
  if (!Number.isInteger(n) || n < 2) return false;
  for (let k = 2; k * k <= n; k++) if (n % k === 0) return false;
  return true;
};
const LIKE = 'Write it like: if i > 3, if i is even, or if d.city is Lisbon';
/** Answers a question such as "i > 3 and d.city is Lisbon". */
export function holds(text, names, values, world) {
  const parts = word => {
    const out = [''];
    for (const q of text.match(/"[^"]*"|\s+|[^\s"]+/g) ?? [])
      q.toLowerCase() === word ? out.push('') : (out[out.length - 1] += q);
    return out;
  };
  for (const [word, all] of [
    ['or', a => a.some(Boolean)],
    ['and', a => a.every(Boolean)],
  ]) {
    const list = parts(word);
    if (list.length > 1) return all(list.map(q => holds(q.trim(), names, values, world)));
  }
  const m = /^(.+?)\s*(>=|<=|!=|=|>|<|\sis\s+not\s|\sis\s)\s*(.+)$/i.exec(text);
  if (!m) throw new Error(LIKE);
  const side = q => {
    q = q.trim();
    if (/^".*"$/.test(q)) return q.slice(1, -1).toLowerCase();
    const v = withData(q, world);
    if (typeof v === 'number') return v;
    if (q !== v) {
      /* words from the data, or a sum with the data filled in */
      try {
        return formula(v, names)(...values);
      } catch {
        return v.toLowerCase();
      }
    }
    try {
      return formula(q, names)(...values);
    } catch {
      return q.toLowerCase();
    }
  };
  const a = side(m[1]),
    sign = m[2].trim().toLowerCase().replace(/\s+/g, ' '),
    right = m[3].trim().toLowerCase();
  if (sign.startsWith('is')) {
    const yes = sign === 'is',
      times = /^(?:a )?multiple of (.+)$/.exec(right);
    if (['even', 'odd', 'prime'].includes(right) || times) {
      if (typeof a !== 'number') throw new Error(`"${m[1].trim()}" isn't a number.`);
      const near = v => Math.abs(v - Math.round(v)) < 1e-9;
      const by = times && side(times[1]);
      const true_ = times ? near(a / by) : right === 'prime' ? prime(a) : right === 'even' ? near(a / 2) : near((a - 1) / 2);
      return true_ === yes;
    }
  }
  const b = side(m[3]),
    same = typeof a === 'number' && typeof b === 'number' ? Math.abs(a - b) < 1e-9 : String(a) === String(b);
  if (sign === 'is' || sign === '=') return same;
  if (sign === 'is not' || sign === '!=') return !same;
  for (const [v, q] of [
    [a, m[1]],
    [b, m[3]],
  ])
    if (typeof v !== 'number') throw new Error(`"${q.trim()}" isn't a number, so ${sign} can't compare it.`);
  return { '>': a > b, '<': a < b, '>=': a >= b - 1e-9, '<=': a <= b + 1e-9 }[sign];
}

/** A line through points, as a function. Outside of them there is nothing. */
export function through(points) {
  const P = [...points].sort((a, b) => a[0] - b[0]);
  return x => {
    let [low, high] = [0, P.length - 1];
    if (!(x >= P[low][0] - 1e-9 && x <= P[high][0] + 1e-9)) return NaN;
    while (high - low > 1) {
      const middle = (low + high) >> 1;
      P[middle][0] <= x ? (low = middle) : (high = middle);
    }
    const [a, b] = [P[low], P[high]];
    return b[0] === a[0] ? a[1] : a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]);
  };
}
