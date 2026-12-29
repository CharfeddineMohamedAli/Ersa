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
export function unroll(lines, report) {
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
  const walk = (from, to, names, values) => {
    for (let i = from; i < to; i++) {
      const line = lines[i].trim(),
        start = /^(?:with\s+)?repeat\s+(.+?)(?:\s+as\s+([a-z]))?$/i.exec(line);
      if (OPEN.test(line)) {
        const before = out.length;
        let depth = 1,
          end = i + 1;
        for (; end < lines.length; end++) {
          if (OPEN.test(lines[end].trim())) depth++;
          if (/^end$/i.test(lines[end].trim()) && --depth === 0) break;
        }
        if (depth) return report(i + 1, 'This repeat has no "end".');
        const count = Number(fill(start?.[1] ?? '', names, values));
        if (!start || !Number.isInteger(count) || count < 1 || count > 200)
          report(i + 1, 'Write it like: repeat 5 as i. It can go up to 200 times.');
        else
          for (let k = 1; k <= count; k++) {
            if (out.length > MOST) return;
            walk(i + 1, end, start[2] ? [...names, start[2].toLowerCase()] : names, start[2] ? [...values, k] : values);
          }
        /* a repeat plays after what is above it, unless it starts with "with" */
        const lead = out.slice(before).find(q => VERBS.includes(q.line.split(' ')[0].toLowerCase()) || /^with\b/i.test(q.line));
        if (lead && !/^with\b/i.test(line)) lead.fresh = true;
        i = end;
      } else if (/^end$/i.test(line)) report(i + 1, 'There is no "repeat" for this "end".');
      else if (out.length > MOST) {
        report(i + 1, `The repeats make more than ${MOST} lines. Use fewer.`);
        return;
      } else out.push({ line: names.length ? fill(line, names, values) : line, at: i + 1 });
    }
  };
  walk(0, lines.length, [], []);
  return out;
}
