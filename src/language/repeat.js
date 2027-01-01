/* How a script repeats lines, and chooses with "if". */
import { FUNCTIONS, formula, ownFunction, why } from '../engine/formula.js';
import { asksData, holds, isQuestion, readTable, withData } from './data.js';
import { VERBS } from './words.js';

const MOST = 1000;
const OPEN = /^(?:with\s+)?repeat\b/i,
  IF = /^if\b/i,
  ELSE = /^else\b/i,
  END = /^end$/i,
  CODE = /^(?:code\s[^"]*|(?:with\s+)?turn\s+\S+\s+into\s+code\b[^"]*)$/i,
  DATA = /^data\s+([a-z]\w*)\s*(?:"([^"]*)")?$/i,
  /* these make something ready without playing anything */
  SILENT = ['define', 'let', 'data', 'group'];
const tidy = v => String(+v.toFixed(4));

/**
 * Writes out the script line by line: what is in "repeat" as often as it says, and what is in "if" only when it is true.
 * {i}, {i * 10} and {d.sales} become numbers or words.
 * Gives a list of { line, at }, where "at" is the line number in the script. A line with "fresh" doesn't join the step above it.
 * Problems go to report(at, message). "files" holds the text of data files, by name.
 */
export function unroll(
  lines,
  report,
  { names: known = [], values: given = [], rows: open = {}, sheets = new Map(), files, own = new Map(), failed = new Set() } = {},
) {
  const out = [];
  const text = v => (typeof v === 'number' ? tidy(v) : v.replaceAll('"', "'"));
  const fill = (line, at, { names, values, rows }) =>
    line.replace(/([\^_]?)\{([^{}]*)\}/g, (all, before, sum) => {
      const data = sheets.size && asksData(sum, sheets);
      const calls = [...own.keys()].some(n => new RegExp(`(^|[^a-z])${n}\\s*\\(`, 'i').test(sum)) && !line.includes('\\');
      if (!data && !calls && !names.some(n => new RegExp(`(^|[^a-z])${n}([^a-z]|$)`, 'i').test(sum))) return all;
      let v;
      try {
        v = data ? withData(sum, { sheets, rows }) : sum;
        if (typeof v === 'string' && !(data && isQuestion(sum))) v = formula(v, names, own)(...values);
      } catch (e) {
        if (data) report(at, e?.message ?? `Can't work out {${sum}}.`);
        return all;
      }
      /* LaTeX needs the braces after ^ and _ */
      return before ? `${before}{${text(v)}}` : text(v);
    });
  /* the "end" of code or data, whose own lines are never read as part of the script */
  const rawEnd = i => {
    const deep = lines[i].search(/\S/);
    for (let k = i + 1; k < lines.length; k++) if (END.test(lines[k].trim()) && lines[k].search(/\S/) <= deep) return k;
    return -1;
  };
  const isRaw = line => CODE.test(line) || (DATA.test(line) && !line.includes('"'));
  /* the "end" that belongs to line i, and the "else" lines on the way */
  const closing = i => {
    const turns = [];
    let depth = 1;
    for (let k = i + 1; k < lines.length; k++) {
      const line = lines[k].trim();
      if (isRaw(line)) {
        const end = rawEnd(k);
        if (end < 0) return null;
        k = end;
      } else if (OPEN.test(line) || IF.test(line) || /^define\s/i.test(line)) depth++;
      else if (ELSE.test(line) && depth === 1) turns.push(k);
      else if (END.test(line) && --depth === 0) return { end: k, turns };
    }
    return null;
  };
  const many = at => {
    if (out.length <= MOST) return false;
    if (!many.told) report(at, `The repeats make more than ${MOST} lines. Use fewer.`);
    return (many.told = true);
  };
  const walk = (from, to, world) => {
    const { names, values, rows } = world;
    for (let i = from; i < to; i++) {
      const line = lines[i].trim(),
        at = i + 1;
      if (many(at)) return;
      if (isRaw(line)) {
        const end = rawEnd(i),
          data = DATA.exec(line);
        if (end < 0) return report(at, `This ${data ? 'data' : 'code'} has no "end" under it.`);
        const body = lines.slice(i + 1, end).join('\n');
        if (data) addSheet(data[1], body, at);
        else out.push({ line, at, body });
        i = end;
      } else if (/^data\s/i.test(line)) {
        const m = DATA.exec(line),
          found = m && files && Object.keys(files).find(q => q.toLowerCase() === m[2].trim().toLowerCase());
        if (!m) report(at, 'Write it like: data d "sales.csv". Or write data d, with the rows on the lines below and then end.');
        else if (!found) {
          failed.add(m[1].toLowerCase());
          report(at, `There is no data file called "${m[2]}". Add the file first.`);
        } else addSheet(m[1], files[found], at);
      } else if (/^define\s/i.test(line)) {
        const block = closing(i);
        if (!block) return report(at, 'This define has no "end".');
        out.push({
          line,
          at,
          body: lines.slice(i + 1, block.end),
          known: { names: [...names], values: [...values], rows: { ...rows }, sheets, own },
        });
        i = block.end;
      } else if (/^let\s+[a-z]+\s*\(/i.test(line)) {
        const m = /^let\s+([a-z]+)\s*\(([^()]*)\)\s*=\s*(.+)$/i.exec(line),
          name = m?.[1].toLowerCase(),
          inputs = m?.[2]
            .toLowerCase()
            .split(',')
            .map(q => q.trim());
        if (!m || inputs.some((q, k) => !/^[a-z]$/.test(q) || q === 'e' || inputs.indexOf(q) !== k))
          report(at, 'Write it like: let f(x) = x^2 + 1. Then use f(x) in the formulas below.');
        else if ([...FUNCTIONS, 'e', 'pi', 'x', 'y', 'z', 't'].includes(name))
          report(at, `"${name}" already means something in a formula. Pick another name.`);
        else if (own.has(name) || names.includes(name)) report(at, `The name "${name}" is already used.`);
        else
          try {
            ownFunction(name, inputs, fill(m[3], at, world).replace(/^"(.*)"$/, '$1'), own, names, values);
          } catch (e) {
            report(at, `Can't read the formula "${m[3]}".${why(e)}`);
          }
      } else if (/^let\s/i.test(line)) {
        const m = /^let\s+([a-z]+)\s*=\s*(.+)$/i.exec(line),
          name = m?.[1].toLowerCase();
        let v = NaN;
        try {
          v = withData(fill(m[2], at, world), { sheets, rows });
          if (typeof v === 'string') v = formula(v, names, own)(...values);
        } catch {}
        if (!m || !Number.isFinite(v)) report(at, 'Write it like: let r = 3. Then use {r} or {r * 2} in the lines below.');
        else if (name === 'e' || name === 'pi') report(at, `"${name}" already has a value. Pick another name.`);
        else if (own.has(name)) report(at, `The name "${name}" is already used.`);
        else {
          const k = names.lastIndexOf(name);
          if (k < 0) (names.push(name), values.push(v));
          else values[k] = v;
        }
      } else if (IF.test(line)) {
        const block = closing(i);
        if (!block) return report(at, 'This if has no "end".');
        const starts = [i, ...block.turns];
        for (let k = 0; k < starts.length; k++) {
          const head = lines[starts[k]].trim(),
            ask = /^(?:else\s+)?if\b(.*)$/i.exec(head)?.[1].trim();
          let yes = ask === undefined;
          try {
            if (!yes) yes = holds(fill(ask, starts[k] + 1, world), names, values, { sheets, rows });
          } catch (e) {
            report(starts[k] + 1, e.message);
          }
          if (!yes) continue;
          walk(starts[k] + 1, starts[k + 1] ?? block.end, world);
          break;
        }
        i = block.end;
      } else if (OPEN.test(line)) {
        const before = out.length,
          block = closing(i);
        if (!block) return report(at, 'This repeat has no "end".');
        const m = /^(?:with\s+)?repeat\s+(.+?)(?:\s+as\s+([a-z]))?$/i.exec(line),
          over = /^([a-z]\w*)(?:\s+rows?\s+(.+?)(?:\s+to\s+(.+))?)?$/i.exec(m?.[1] ?? ''),
          name = over?.[1].toLowerCase(),
          sheet = sheets.get(name);
        const count = q => {
          try {
            const v = withData(fill(q, at, world), { sheets, rows });
            return typeof v === 'number' ? v : formula(v, names, own)(...values);
          } catch {
            return NaN;
          }
        };
        const first = sheet && over[2] ? count(over[2]) : 1,
          last = sheet ? (over[3] ? count(over[3]) : over[2] ? first : sheet.rows.length) : count(m?.[1] ?? '');
        if (
          sheet &&
          !(Number.isInteger(first) && Number.isInteger(last) && first >= 1 && last >= first && last <= sheet.rows.length)
        )
          report(
            at,
            `${name} has rows 1 to ${sheet.rows.length}. Write it like: repeat ${name} rows 1 to ${Math.min(10, sheet.rows.length)}`,
          );
        else if (sheet && last - first >= 200)
          report(
            at,
            `${name} has ${sheet.rows.length} rows, and a repeat can go up to 200 times. Write it like: repeat ${name} rows 1 to 20`,
          );
        else if (!m || !Number.isInteger(last) || last < 1 || last > 200)
          report(at, 'Write it like: repeat 5 as i. It can go up to 200 times.');
        else
          for (let k = first; k <= last && !many.told; k++)
            walk(i + 1, block.end, {
              names: m[2] ? [...names, m[2].toLowerCase()] : [...names],
              values: m[2] ? [...values, k - first + 1] : [...values],
              rows: sheet ? { ...rows, [name]: k - 1 } : rows,
            });
        /* a repeat plays after what is above it, unless it starts with "with" */
        const lead = out.slice(before).find(q => {
          const w = q.line.split(' ')[0].toLowerCase();
          return w === 'with' || (VERBS.includes(w) && !SILENT.includes(w));
        });
        if (lead && !/^with\b/i.test(line)) lead.fresh = true;
        i = block.end;
      } else if (END.test(line)) report(at, 'There is nothing to close with this "end".');
      else if (ELSE.test(line)) report(at, 'This else has no "if" above it.');
      else out.push({ line: names.length || sheets.size || own.size ? fill(line, at, world) : line, at });
    }
  };
  const addSheet = (name, body, at) => {
    name = name.toLowerCase();
    if (sheets.has(name)) return report(at, `The name "${name}" is already used.`);
    try {
      sheets.set(name, readTable(body));
    } catch (e) {
      failed.add(name);
      report(at, e.message);
    }
  };
  walk(0, lines.length, { names: [...known], values: [...given], rows: open });
  return out;
}
