/* Reads a script and builds the film: what is there before and after every step, and when it happens. */
import { COL, LOOKS } from '../data/looks.js';
import { EASES } from '../engine/ease.js';
import { backs, boxOf, clash, is3D, isLine, sticksOut } from '../engine/places.js';
import { near } from '../engine/tools.js';
import { actionsOf } from './act.js';
import { Follows, lineReader } from './line.js';
import { make } from './make.js';
import { inTurn, natural } from './natural.js';
import { unroll } from './repeat.js';
import { RESERVED, TYPES, VERBS } from './words.js';

export function readerOf(stage, tools) {
  const { wrap, EDGE } = stage,
    { layout, view } = tools,
    readLine = lineReader(stage, tools),
    actions = actionsOf(stage, tools);
  /* try full size first, and shrink the shapes only if that solves layout problems */
  function compile(src) {
    stage.skin = LOOKS[/^\s*look\s+(\w+)/im.exec(src)?.[1].toLowerCase()] ?? LOOKS.dark;
    let best = null;
    for (stage.K of [1, 0.85, 0.7, 0.55, 0.42]) {
      let f = attempt(src);
      /* what a script makes and never shows is shown for it */
      if (f.unseen.size) f = attempt(src, f.unseen);
      if (!best || f.probs.length < best.probs.length) best = f;
      if (!f.layout) break;
    }
    return best;
  }
  function attempt(src, forgotten = new Set()) {
    const probs = [],
      seen = new Set(),
      steps = [],
      cues = [];
    stage.caps = stage.captions && /^\s*say\s/im.test(src);
    const add = (line, msg) => {
      const key = line + msg.replace(/ at [\d.]+s/, '');
      if (!seen.has(key)) {
        seen.add(key);
        probs.push({ line, msg });
        return key;
      }
    };
    const defs = new Map(),
      sheets = new Map(),
      groups = new Map();
    const say = o =>
      o.id === (o.kind ?? (o.math ? 'equation' : o.num !== undefined ? 'number' : o.type))
        ? `the ${o.id}`
        : o.kind
          ? `${o.kind} ${o.id}`
          : o.plain
            ? `line ${o.id}`
            : o.math
              ? `equation ${o.id}`
              : o.num !== undefined
                ? `number ${o.id}`
                : o.type === 'text'
                  ? `text ${o.id}`
                  : `${o.type} ${o.id}`;
    const film = {
      /* the things as they are now, by name, and the time in seconds */
      st: new Map(),
      t: 0,
      /* what the camera follows: null for everything, or { ids, z } */
      cam: null,
      /* how many things there are, the look, and the thing that "it" stands for */
      made: 0,
      look: null,
      recent: null,
      steps,
      defs,
      sheets,
      groups,
      /* functions that the script made, and names whose own line has a mistake */
      own: new Map(),
      failed: new Set(),
      add,
      say,
    };
    const clone = () => new Map([...film.st].map(([k, o]) => [k, { ...o, rel: o.rel && { ...o.rel } }]));
    const run = (line, L, fresh, extra = {}) => {
      if (!line || line[0] === '#') return;
      const row = readLine(film, { line, L, extra }),
        { T, die, word, known } = row;
      /* the step that this line joins, until it has */
      let joined = null;
      try {
        if ((line.match(/"/g) || []).length % 2) die('A quote mark is missing.');
        /* what people write in their own way becomes a line, or a few, in the words of the language */
        if (!extra.plain && extra.body === undefined) {
          const parts = inTurn(line);
          if (parts.length > 1)
            return parts.forEach((q, k) => {
              run(q, L, fresh && !k, extra);
              remember();
            });
          const instead = natural(line, {
            names: film.st,
            taken: w => film.st.has(w) || groups.has(w) || sheets.has(w),
            made: w => defs.has(w),
            it: film.recent,
            failed: film.failed,
          });
          if (instead) return instead.forEach((q, k) => run(q, L, fresh && !k, { ...extra, plain: true }));
        }
        row.v = word('a word');
        /* "with" plays a line together with the one before it */
        const together = row.v === 'with';
        if (together) row.v = word('an action after "with"');
        const eq = row.v === 'equation',
          counts = row.v === 'number';
        Object.assign(row, { eq, counts });
        if (together && TYPES.includes(row.v)) die('"with" goes before an action, like: with draw c');
        if (eq || counts) row.v = 'text';
        /* the end of a line can say how long an action takes, when it starts and how it moves: "for 3", "after 0.5", "bounce" */
        row.lasts = null;
        row.delay = 0;
        row.feel = 'smooth';
        row.ran = null;
        if (VERBS.includes(row.v) && row.v !== 'say' && row.v !== 'wait')
          for (let more = true; more;) {
            more = false;
            const end = /^(s|seconds?)$/.test(T.at(-1)) ? T.length - 1 : T.length,
              n = +T[end - 1];
            if (T[end - 2] === 'for' && !Number.isNaN(n)) {
              row.lasts = n;
              if (!(row.lasts >= 0.1 && row.lasts <= 60)) die('An action can last from 0.1 to 60 seconds.');
              T.length = end - 2;
              more = true;
            } else if (T[end - 2] === 'after' && !Number.isNaN(n)) {
              if (!together) die('"after" needs "with" at the start, like: with draw s after 0.5');
              if (!(n >= 0 && n <= 60)) die('An action can start from 0 to 60 seconds after the one before.');
              row.delay = n;
              T.length = end - 2;
              more = true;
            } else {
              const two = T.slice(-2).join(' '),
                one = T.at(-1);
              if (T.length > 2 && EASES[two]) {
                row.feel = two;
                T.length -= 2;
                more = true;
              } else if (T.length > 1 && typeof one === 'string' && Object.hasOwn(EASES, one) && !film.st.has(one)) {
                row.feel = one;
                T.length -= 1;
                more = true;
              }
            }
          }
        if (row.v === 'look') {
          const name = word('the name of a look');
          if (!Object.hasOwn(LOOKS, name))
            die(`No look "${name}".${near(name, Object.keys(LOOKS)) || ` Use ${Object.keys(LOOKS).join(', ')}.`}`);
          if (film.look && film.look !== name)
            die('A video has one look. Keep the first line that says look, and remove the others.');
          film.look = name;
          return;
        }
        if (row.v === 'define') {
          const [name, ...inputs] = T.slice(row.i);
          if (
            typeof name !== 'string' ||
            !/^[a-z]\w*$/.test(name) ||
            inputs.some(w => typeof w !== 'string' || !/^[a-z]+$/.test(w))
          )
            die('Write it like: define house wall. Then use {wall} in the lines below, up to end');
          if (TYPES.includes(name) || VERBS.includes(name) || name === 'end')
            die(`"${name}" is a word of the language. Pick another name.`);
          if (defs.has(name)) die(`"${name}" is already defined.`);
          defs.set(name, { inputs, body: extra.body, known: extra.known, line: L });
          return;
        }
        if (row.v === 'group') {
          const name = word('a name after group'),
            ids = T.slice(row.i).filter(w => w !== 'and');
          if (film.st.has(name) || groups.has(name)) die(`The name "${name}" is already used.`);
          if (RESERVED.includes(name)) die(`"${name}" is a word of the language. Pick another name.`);
          if (!ids.length) die('Say what is in the group, like: group k c and s');
          groups.set(
            name,
            ids.flatMap(w => groups.get(w) ?? [known(w).id]),
          );
          return;
        }
        /* actions on a group are done to everything in it, at the same time */
        const team = VERBS.includes(row.v) && T.slice(row.i).find(w => typeof w === 'string' && groups.has(w));
        if (team) {
          const members = groups.get(team);
          if (['draw', 'show', 'fade', 'color', 'flash', 'zoom', 'pan', 'orbit', 'view'].includes(row.v))
            T.splice(T.indexOf(team, row.i), 1, ...members);
          else {
            if (row.v === 'move' && T[row.i + 1] !== 'by') die(`Move a group by a distance, like: move ${team} by 20% 0%`);
            if (!['move', 'resize', 'rotate', 'spin', 'dim'].includes(row.v))
              die(`"${row.v}" works on one thing at a time, not on a group.`);
            const swap = name =>
              line.replace(/^with\s+/i, '').replace(/"[^"]*"|[^\s,"]+/g, w => (w.toLowerCase() === team ? name : w));
            members.forEach((name, k) => run((k || together ? 'with ' : '') + swap(name), L, fresh && !k));
            return;
          }
        }
        if (TYPES.includes(row.v) || defs.has(row.v)) return make(film, row);
        if (film.failed.has(row.v) && !VERBS.includes(row.v)) throw new Follows();
        if (!VERBS.includes(row.v)) die(`Unknown word "${row.v}".${near(row.v, [...TYPES, ...VERBS])}`);
        if (row.v === 'say') {
          const w = T[row.i++],
            words = w?.q?.trim();
          if (!words) die('Narration needs words in quotes, like: say "Hello"');
          if (wrap(words).length > stage.F.capLines)
            die('This narration is too long for the captions. Split it into two say lines.');
          const c = cues.at(-1);
          if (c && c.end > film.t) film.t = c.end;
          cues.push({ t0: film.t, end: film.t + Math.max(1.4, words.length / 14 + 0.5), text: words, line: L });
          if (T[row.i]) add(L, 'Extra words after the narration are ignored.');
          return;
        }
        const about = T.slice(row.i).filter(w => film.st.has(w));
        if (about.length) film.recent = ['draw', 'show', 'fade'].includes(row.v) ? about.at(-1) : about[0];
        layout(film.st);
        const last =
          together && !fresh && steps.length && steps.at(-1).v !== 'wait' && (cues.at(-1)?.t0 ?? 0) <= steps.at(-1).t0
            ? steps.pop()
            : null;
        if (last) {
          film.t = last.t0;
          joined = last;
        }
        const a = last ? last.a : film.st,
          b = clone(),
          pen = last ? last.line : L;
        const camA = last ? last.camA : view(film.st, film.cam);
        /* the named 3D things, or all that are on screen */
        const solidsIn = ids => {
          const list =
            ids.length && !(ids.length === 1 && ids[0] === 'all')
              ? ids.map(w => seenObj(w))
              : [...b.values()].filter(o => o.alpha && is3D(o) && !o.spot);
          if (!list.length) die('There is nothing 3D on screen yet.');
          const held = list.find(o => o.spot);
          if (held) die(`The camera turns the whole space. Use its name instead: ${held.of}`);
          const flat = list.find(o => !is3D(o));
          if (flat) die(`${say(flat)} is flat. This works on 3D shapes and models.`);
          return list;
        };
        /* a thing that changes before it was shown simply appears, along with what it belongs to */
        const seenObj = id => {
          const o = known(id, b);
          for (let q = o; q; q = b.get(q.of)) if (!q.alpha) Object.assign(q, { alpha: 1, sudden: pen });
          for (const end of o.type === 'arrow' ? [o.from, o.to] : []) b.get(end).alpha = 1;
          return o;
        };
        Object.assign(row, { b, pen, camA, solidsIn, seenObj, dur: 1, hold: 0.35, flash: null, orbit: null });
        /* "move house.door" is about one part of an object that the script defined */
        const [name, piece] = typeof T[row.i] === 'string' ? T[row.i].split('.') : [],
          action =
            piece !== undefined && b.get(name)?.parts && !['wait', 'draw', 'show', 'fade'].includes(row.v) ? 'part' : row.v;
        if (Object.hasOwn(actions, action)) actions[action](film, row);
        if (row.i < T.length) {
          const x = T[row.i];
          add(L, `Extra words ignored from "${x.q ?? x}".`);
        }
        if (row.lasts) row.dur = row.lasts;
        /* a simulation goes on for as long as the line takes */
        for (const o of row.ran ?? []) o.clock += row.dur;
        /* each line keeps its own clock, so that things can start, last and move differently */
        const differs = (p, q, k) =>
            p[k] !== q[k] && !(typeof p[k] !== 'function' && JSON.stringify(p[k]) === JSON.stringify(q[k])),
          changed = skip => {
            const ids = new Set();
            for (const [id, o] of b) {
              const was = film.st.get(id);
              if (Object.keys(o).some(k => !skip.includes(k) && differs(o, was, k))) ids.add(id);
            }
            return ids;
          },
          touched = new Set([...changed([]), ...(row.flash ?? []), ...(row.orbit ?? [])]),
          mine = { at: row.delay, dur: row.dur, feel: row.feel, flash: row.flash, orbit: row.orbit };
        row.dur = Math.max(row.delay + row.dur, last?.dur ?? 0);
        if (last) row.hold = Math.max(row.hold, last.hold);
        layout(b);
        /* things that change places overlap only until the second one moves too */
        for (const { key, prob } of last?.notes ?? []) {
          seen.delete(key);
          probs.splice(probs.indexOf(prob), 1);
        }
        const notes = [],
          note = (line, msg) => {
            const key = add(line, msg);
            if (key) notes.push({ key, prob: probs.at(-1) });
          };
        const at = (film.t + row.dur).toFixed(1),
          V = [...b.values()].filter(o => o.alpha);
        for (const o of V) {
          /* a plain plane shows nothing of its own, so it can be as large as it likes */
          if (isLine(o) || (o.type === 'plane' && o.bare)) continue;
          const q = boxOf(o),
            s = q[0] < -1 ? 'left' : q[2] > stage.W + 1 ? 'right' : q[1] < -1 ? 'top' : q[3] > EDGE() + 1 ? 'bottom' : '';
          if (s)
            note(
              o.line,
              `${say(o)} ${s === 'bottom' && stage.caps ? 'runs into the captions' : `runs off the ${s} edge`} at ${at}s. Make it smaller or move it.`,
            );
        }
        V.forEach((p, j) =>
          V.slice(j + 1).forEach(q => {
            if (clash(p, q) || sticksOut(p, q) || sticksOut(q, p))
              note(q.line, `${say(q)} overlaps ${say(p)} at ${at}s. Move one, or fade the first.`);
          }),
        );
        const camB = view(b, film.cam),
          part = {
            ...mine,
            a: film.st,
            b,
            touched,
            /* what changed besides its place and angle */
            main: changed(['x', 'y', 'w', 'h', 'size', 'rel', 'yaw', 'tilt', 'pen']),
            camera: row.v === 'zoom' || row.v === 'pan',
            camA: last ? last.camB : camA,
            camB,
          },
          lines = [...(last?.lines ?? []), line];
        if (camB.z > 1.01 && (row.v === 'draw' || row.v === 'show'))
          for (const o of V)
            if (
              !a.get(o.id)?.alpha &&
              (Math.abs(o.x - camB.x) * camB.z > stage.W / 2 || Math.abs(o.y - camB.y) * camB.z > stage.H / 2)
            )
              add(L, `${say(o)} is outside what the camera shows. Zoom out first.`);
        joined = null;
        steps.push({
          notes,
          t0: film.t,
          dur: row.dur,
          hold: row.hold,
          a,
          b,
          parts: [...(last?.parts ?? []), part],
          line: pen,
          lines,
          text: lines.slice(0, 2).join(', ') + (lines.length > 2 ? `, and ${lines.length - 2} more` : ''),
          v: row.v,
          camA,
          camB,
        });
        film.t += row.dur + row.hold;
        film.st = b;
      } catch (e) {
        /* a mistake after "with" must not take the line above with it */
        if (joined) {
          steps.push(joined);
          film.t = joined.t0 + joined.dur + joined.hold;
        }
        /* what goes wrong only because of an earlier mistake isn't said again */
        if (!e.follows) add(L, e.message);
        const [kind, name] = line
          .toLowerCase()
          .replace(/^with\s+/, '')
          .split(/[\s,]+/);
        if (!VERBS.includes(kind))
          for (const w of [kind, name]) if (w && !film.st.has(w) && !RESERVED.includes(w)) film.failed.add(w);
        if (kind === 'define' || kind === 'group') film.failed.add(name);
        if (TYPES.includes(kind) && (!name || COL[name] || RESERVED.includes(name))) film.failed.add(kind);
      }
    };
    const script = unroll(src.replace(/[“”„]/g, '"').split('\n'), add, {
      sheets,
      files: stage.data,
      own: film.own,
      failed: film.failed,
    });
    /* showing a thing one line before it is made works too: the two lines change places */
    script.forEach((q, i) => {
      const [type, name] = q.line.toLowerCase().split(/\s+/),
        early = script[i - 1];
      if (!early || !(TYPES.includes(type) || defs.has(type)) || !/^(with\s+)?(draw|show)\s/i.test(early.line)) return;
      const words = early.line.toLowerCase().split(/[\s,]+/);
      if (
        words.includes(name) &&
        !script
          .slice(0, i - 1)
          .some(o => o.line.toLowerCase().split(/\s+/)[1] === name && TYPES.includes(o.line.toLowerCase().split(/\s+/)[0]))
      )
        [script[i - 1], script[i]] = [q, early];
    });
    /* a forgotten thing appears where it is made, or together with what it belongs to or stands next to */
    let alone = null;
    const remember = () => {
      for (let again = true; again;) {
        again = false;
        for (const id of forgotten) {
          const o = film.st.get(id);
          if (!o || o.alpha) continue;
          const others = [o.rel?.ref, o.of, o.from, o.to].filter(q => film.st.has(q));
          if (others.some(q => !film.st.get(q).alpha)) continue;
          forgotten.delete(id);
          const step = steps.at(-1),
            joins = step && (others.length || step === alone);
          run(`${joins ? 'with ' : ''}${o.type === 'text' ? 'show' : 'draw'} ${id}`, o.line, false, { plain: true });
          if (!others.length) alone = steps.at(-1);
          again = true;
        }
      }
    };
    for (const { line, at, fresh, ...extra } of script) {
      run(line, at, fresh, extra);
      if (forgotten.size) remember();
    }
    const hidden = new Set(),
      glows = LOOKS[film.look]?.glow;
    for (const s of steps)
      for (const o of s.b.values())
        if (
          o.alpha &&
          o.color === stage.skin.hides &&
          ['text', 'arrow', 'line'].includes(o.type) &&
          !hidden.has(o.id) &&
          ![...s.b.values()].some(q => backs(q, o, glows))
        ) {
          hidden.add(o.id);
          add(
            o.line,
            `${say(o)} can't be seen, because it is ${o.color} on a ${o.color === 'white' ? 'light' : 'dark'} background. Leave the color out.`,
          );
        }
    const shown = new Set(steps.flatMap(s => [...s.b.values()].filter(o => o.alpha).map(o => o.id)));
    /* a path can stay hidden when something only moves along it */
    const guides = new Set([...src.matchAll(/\balong\s+(\w+)/gi)].map(m => m[1].toLowerCase())),
      unseen = new Set([...film.st.values()].filter(o => !shown.has(o.id) && !guides.has(o.id)).map(o => o.id));
    for (const id of unseen) add(film.st.get(id).line, `${say(film.st.get(id))} is made but never shown.`);
    if (cues.length) film.t = Math.max(film.t, cues.at(-1).end + 0.3);
    return {
      layout: probs.some(p => / at [\d.]+s\./.test(p.msg)),
      unseen,
      steps,
      cues,
      look: film.look,
      total: film.t,
      probs: probs.sort((a, b) => a.line - b.line),
    };
  }
  return { compile };
}
