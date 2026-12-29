/* How movements feel, and how a script repeats lines. */
import { formula } from './formula.js';
import { VERBS } from './words.js';

const drop = t => {
  const [n, d] = [7.5625, 2.75];
  if (t < 1 / d) return n * t * t;
  if (t < 2 / d) return n * (t - 1.5 / d) ** 2 + 0.75;
  if (t < 2.5 / d) return n * (t - 2.25 / d) ** 2 + 0.9375;
  return n * (t - 2.625 / d) ** 2 + 0.984375;
};
/** Each takes the time that has passed, from 0 to 1, and gives how far along things are. Some go past 1 on the way. */
export const EASES = {
  smooth: t => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2),
  linear: t => t,
  'ease in': t => t * t * t,
  'ease out': t => 1 - (1 - t) ** 3,
  bounce: drop,
  spring: t => (t === 0 || t === 1 ? t : 2 ** (-9 * t) * Math.sin(((t * 10 - 0.75) * Math.PI * 2) / 3) + 1),
  overshoot: t => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2,
};

const MOST = 1000;
const OPEN = /^(with\s+)?repeat\b/i;
const tidy = v => String(+v.toFixed(4));

/**
 * Writes out the lines between "repeat 5 as i" and "end". Inside them, {i} and sums such as {i * 10} become numbers.
 * Gives a list of { line, at }, where "at" is the line number in the script. A line with "fresh" doesn't join the step above it. Problems go to report(at, message).
 */
export function unroll(lines, report, start = [[], []]) {
  const out = [];
  const fill = (line, names, values) =>
    line.replace(/([\^_]?)\{([^{}]*)\}/g, (all, before, sum) => {
      if (!names.some(n => new RegExp(`(^|[^a-z])${n}([^a-z]|$)`, 'i').test(sum))) return all;
      try {
        const v = tidy(formula(sum, names)(...values));
        /* LaTeX needs the braces after ^ and _ */
        return before ? `${before}{${v}}` : v;
      } catch {
        return all;
      }
    });
  /* the line of the "end" that belongs to line i */
  const closing = i => {
    let depth = 1;
    for (let k = i + 1; k < lines.length; k++) {
      const line = lines[k].trim();
      if (OPEN.test(line) || (/^code\s/i.test(line) && !line.includes('"'))) depth++;
      if (/^end$/i.test(line) && --depth === 0) return k;
    }
    return -1;
  };
  const walk = (from, to, names, values) => {
    for (let i = from; i < to; i++) {
      const line = lines[i].trim(),
        repeat = /^(?:with\s+)?repeat\s+(.+?)(?:\s+as\s+([a-z]))?$/i.exec(line);
      if (/^code\s/i.test(line) || /^(with\s+)?turn\s+\S+\s+into\s+code\b/i.test(line)) {
        if (line.includes('"')) {
          out.push({ line: names.length ? fill(line, names, values) : line, at: i + 1 });
          continue;
        }
        /* the lines of code are kept as they are, up to an "end" that isn't further in than the first line */
        const deep = lines[i].search(/\S/);
        let end = i + 1;
        while (end < lines.length && !(/^end$/i.test(lines[end].trim()) && lines[end].search(/\S/) <= deep)) end++;
        if (end >= lines.length) return report(i + 1, 'This code has no "end" under it.');
        out.push({ line, at: i + 1, body: lines.slice(i + 1, end).join('\n') });
        i = end;
      } else if (/^define\s/i.test(line)) {
        const end = closing(i);
        if (end < 0) return report(i + 1, 'This define has no "end".');
        out.push({ line, at: i + 1, body: lines.slice(i + 1, end), known: [[...names], [...values]] });
        i = end;
      } else if (/^let\s/i.test(line)) {
        const m = /^let\s+([a-z]+)\s*=\s*(.+)$/i.exec(line),
          name = m?.[1].toLowerCase();
        let v = NaN;
        try {
          v = formula(fill(m[2], names, values), names)(...values);
        } catch {}
        if (!m || !Number.isFinite(v)) report(i + 1, 'Write it like: let r = 3. Then use {r} or {r * 2} in the lines below.');
        else if (name === 'e' || name === 'pi') report(i + 1, `"${name}" already has a value. Pick another name.`);
        else {
          const k = names.lastIndexOf(name);
          if (k < 0) (names.push(name), values.push(v));
          else values[k] = v;
        }
      } else if (OPEN.test(line)) {
        const before = out.length,
          end = closing(i);
        if (end < 0) return report(i + 1, 'This repeat has no "end".');
        const count = Number(fill(repeat?.[1] ?? '', names, values));
        if (!repeat || !Number.isInteger(count) || count < 1 || count > 200)
          report(i + 1, 'Write it like: repeat 5 as i. It can go up to 200 times.');
        else
          for (let k = 1; k <= count; k++) {
            if (out.length > MOST) return;
            walk(
              i + 1,
              end,
              repeat[2] ? [...names, repeat[2].toLowerCase()] : [...names],
              repeat[2] ? [...values, k] : [...values],
            );
          }
        /* a repeat plays after what is above it, unless it starts with "with" */
        const lead = out.slice(before).find(q => VERBS.includes(q.line.split(' ')[0].toLowerCase()) || /^with\b/i.test(q.line));
        if (lead && !/^with\b/i.test(line)) lead.fresh = true;
        i = end;
      } else if (/^end$/i.test(line)) report(i + 1, 'There is nothing to close with this "end".');
      else if (out.length > MOST) {
        report(i + 1, `The repeats make more than ${MOST} lines. Use fewer.`);
        return;
      } else out.push({ line: names.length ? fill(line, names, values) : line, at: i + 1 });
    }
  };
  walk(0, lines.length, ...start);
  return out;
}
