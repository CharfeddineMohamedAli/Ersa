/* Lets people write a line the way they would say it: "draw a red circle", "hide c", "wait 2 seconds".
   It turns such a line into the words of the language. A line that is already written that way stays as it is. */
import { ICONS } from '../data/icons.js';
import { COL, LOOKS } from '../data/looks.js';
import { EASES } from '../engine/ease.js';
import { SOLIDS } from '../engine/solids.js';
import { isCountry } from '../things/globe.js';
import { MOLECULES, MOLECULE_NAMES, isFormula } from '../things/molecules.js';
import { SHAPES, TYPES, VERBS } from './words.js';

const ACTIONS = {
    draw: 'create sketch',
    show: 'write display add reveal appear',
    fade: 'hide remove delete erase disappear',
    move: 'slide put place shift bring',
    turn: 'change transform morph convert',
    resize: 'scale',
    grow: 'enlarge',
    shrink: '',
    color: 'colour paint recolor',
    wait: 'pause',
    flash: 'pulse emphasize emphasise',
    say: 'narrate caption narration',
    run: 'start swing',
    connect: 'link',
    split: 'separate disassemble break',
    join: 'assemble reassemble combine rebuild',
    make: '',
    count: '',
    clear: '',
    background: 'theme',
  },
  THINGS = {
    text: 'label title heading subtitle',
    equation: 'formula',
    graph: 'plot function',
    bars: 'chart barchart',
    rectangle: 'rect',
    sphere: 'ball',
    image: 'picture photo',
    numberline: '',
    line: 'segment',
  },
  SIDES = { pentagon: 5, hexagon: 6, heptagon: 7, octagon: 8, nonagon: 9, decagon: 10 },
  SIZES = { tiny: 0.3, small: 0.5, little: 0.5, big: 1.5, large: 1.5, huge: 2 },
  FINISH = ['filled', 'shiny', 'glowing'],
  EDGES = ['top', 'bottom', 'left', 'right', 'center'],
  SAME = {
    colour: 'color',
    middle: 'center',
    centre: 'center',
    grey: 'gray',
    silver: 'gray',
    teal: 'cyan',
    turquoise: 'cyan',
    aqua: 'cyan',
    violet: 'purple',
    gold: 'yellow',
    magenta: 'pink',
    navy: 'blue',
    lime: 'green',
  },
  /* what can come after a thing that got no name */
  AFTER = [
    'at',
    'above',
    'below',
    'inside',
    'size',
    'color',
    'from',
    'on',
    'of',
    'under',
    'around',
    'over',
    'to',
    ...EDGES,
    ...FINISH,
  ],
  /* and what only some kinds have */
  EXTRAS = {
    graph: ['numbers'],
    plane: ['numbers', 'plain'],
    space: ['numbers', 'plain'],
    numberline: ['mark'],
    pendulum: ['length', 'angle', 'double', 'slowing'],
    spring: ['slowing'],
    balls: ['falling'],
  },
  invert = lists => Object.fromEntries(Object.entries(lists).flatMap(([to, words]) => words.split(' ').map(w => [w, to]))),
  ACTION = invert(ACTIONS),
  THING = invert(THINGS);

/** Whether a word can start an action, or stand for a kind of thing. */
export const isAction = w => Object.hasOwn(ACTION, w) || Object.hasOwn(ACTIONS, w);
export const isThing = w => Object.hasOwn(THING, w) || Object.hasOwn(SIDES, w);

const own = (o, k) => typeof k === 'string' && Object.hasOwn(o, k);
const isWord = w => typeof w === 'string';
const isNumber = w => isWord(w) && /^-?(\d+\.?\d*|\.\d+)$/.test(w);
const typeOf = o => (o.math ? 'equation' : o.num !== undefined ? 'number' : o.plain ? 'line' : o.kind || o.type);

/* "a water molecule" and "a molecule of H2O" are: molecule "water" */
const FORMULAS = [...MOLECULE_NAMES, ...MOLECULES].sort((a, b) => b.length - a.length).join('|'),
  BEFORE = new RegExp(`\\b(${FORMULAS})\\s+molecule\\b`, 'gi'),
  OF = new RegExp(`\\bmolecule\\s+(?:of\\s+)(${FORMULAS})\\b`, 'gi'),
  chemical = line =>
    line
      .split(/("[^"]*")/)
      .map((part, k) => (k % 2 ? part : part.replace(OF, 'molecule "$1"').replace(BEFORE, 'molecule "$1"')))
      .join('');

/** "draw p, then run p for 6" is two lines. Words in quotes are left alone. */
export const inTurn = line =>
  line
    .replace(/"[^"]*"/g, q => q.replace(/ /g, '\u0000'))
    .split(/,?\s+(?:and\s+)?then\s+(?=\S)/i)
    .map(q => q.replaceAll('\u0000', ' '));

/**
 * Gives the lines to play instead of "line", or null when it is fine as it is.
 * "names" is what the script has made so far (a Map), "taken(name)" says if a name is in use for anything,
 * "made(word)" if the script defines an object with that name, and "it" is the thing that was used last.
 */
export function natural(line, { names, taken, made, it }) {
  /* "1. circle c", "- circle c" and "// a note" */
  const plain = line.replace(/^(?:\d+[.)]|[-*•])\s+(?=[a-z])/i, '');
  if (/^(\/\/|--)/.test(plain)) return [];
  const split = s => [...s.matchAll(/"([^"]*)"|[^\s,"]+/g)].map(m => (m[1] !== undefined ? { q: m[1] } : m[0].toLowerCase()));
  let T = split(chemical(plain));
  const before = JSON.stringify(split(line)),
    out = t => t.map(w => (isWord(w) ? w : `"${w.q}"`)).join(' '),
    has = w => isWord(w) && taken(w),
    objects = [...names.values()],
    only = list => (list.length === 1 ? list[0].id : null);
  const extra = [];
  /* a kind of thing that the script doesn't have yet, or that Ersa can't draw */
  const missing = k => {
    const kind = kindAt(k),
      w = T[k];
    if (!isWord(w) || has(w)) return;
    if (kind && T[k + 1] !== 'and')
      throw new Error(
        `There is no ${T[kind.k]} yet. Make it first, like: draw ${/^[aeiou]/.test(T[kind.k]) ? 'an' : 'a'} ${T[kind.k]}`,
      );
    if (w === 'it') throw new Error('There is nothing for "it" to stand for yet. Make something first.');
    if (['a', 'an'].includes(w) && isWord(T[k + 1]) && /^[a-z]+$/.test(T[k + 1]) && T[k + 1] !== 'and')
      throw new Error(`Ersa can't draw a "${T[k + 1]}". It knows shapes, graphs, and icons such as house, car, tree and person.`);
  };
  if (!T.length) return null;

  /* small slips: "color:", "colour", "draw c." */
  T = T.map((w, k) => {
    if (!isWord(w) || has(w)) return w;
    if (/^[a-z]+[:;.!]$/.test(w) && (k || w !== 'end.')) w = w.slice(0, -1);
    return k && !has(w) ? (SAME[w] ?? w) : w;
  });

  /* "then draw c", "at the same time move c to left" */
  let together = false;
  const start = out(T),
    joined = /^(at the same time|meanwhile|simultaneously|together|while)\s+(?=\S)/.exec(start);
  if (joined && !made(T[0])) {
    together = true;
    T.splice(0, joined[1].split(' ').length);
  } else if (/^(then|next|now|finally|and|please|first)$/.test(T[0]) && T.length > 1 && !made(T[0])) T.shift();
  if (T[0] === 'and' && T.length > 1) T.shift();
  if (T[0] === 'with' && T.length > 1) {
    together = true;
    T.shift();
  }
  if (['code', 'define', 'let', 'data', 'look', 'group', 'apply'].includes(T[0]) || made(T[0])) return finish([T]);

  /* "the circle" and "a circle". Things may be called "a", so that word only goes when a kind of thing follows */
  const describes = w => (own(COL, w) || own(SIZES, w) || FINISH.includes(w)) && !has(w),
    kindAt = k => {
      while (describes(T[k])) k++;
      const w = T[k];
      if (!isWord(w)) return null;
      const icon = Object.hasOwn(ICONS, w);
      if (w === 'bar' && ['chart', 'graph'].includes(T[k + 1])) return { k, long: 2, type: 'bars' };
      if (w === 'line' && T[k + 1] === 'graph') return { k, long: 2, type: 'graph' };
      if (w === 'number' && T[k + 1] === 'line') return { k, long: 2, type: 'numberline' };
      if (own(SIDES, w)) return { k, long: 1, type: 'polygon', sides: SIDES[w] };
      if (own(THING, w)) return { k, long: 1, type: THING[w], title: w === 'title' || w === 'heading' };
      if (TYPES.includes(w)) return { k, long: 1, type: w };
      if (made(w)) return { k, long: 1, type: w };
      if (icon) return { k, long: 1, type: 'icon', icon: w };
      return null;
    };
  for (let k = 0; k < T.length; k++) {
    if (T[k] === 'the' && !has('the') && T.length > k + 1) T.splice(k--, 1);
    else if ((T[k] === 'a' || T[k] === 'an') && kindAt(k + 1) && !kindBefore(k) && !['color', 'colour', 'paint'].includes(T[0])) {
      const next = kindAt(k + 1);
      /* "move a left" and "draw a and b" are about a thing called a */
      if (has('a') && k && !['into', 'to'].includes(T[k - 1]) && names.has('a') && next.k > k + 1 && !kindAt(next.k)) continue;
      T.splice(k, 1);
      if (!k || own(ACTION, T[0]) || VERBS.includes(T[0]) || T[0] === 'make') T.fresh = true;
    }
  }
  function kindBefore(k) {
    return k === 1 && !VERBS.includes(T[0]) && !own(ACTION, T[0]) && !own(ACTIONS, T[0]);
  }
  const fresh = T.fresh;

  /* places: "on the left", "in the middle", "to the right of c", "under c", "next to c" */
  const places = w => {
    for (let k = 1; k < w.length; k++) {
      if (['on', 'in', 'to', 'at'].includes(w[k]) && EDGES.includes(w[k + 1]) && !has(w[k + 1])) {
        const beside = w[k + 2] === 'of' && ['left', 'right'].includes(w[k + 1]);
        if (beside) w.splice(k, 1);
        else if (['top', 'bottom'].includes(w[k + 1]) && w[k + 2] === 'of' && has(w[k + 3]))
          w.splice(k, 3, w[k + 1] === 'top' ? 'above' : 'below');
        else if (w[k] === 'on' || w[k] === 'in') w[k] = 'at';
      } else if (w[k] === 'next' && w[k + 1] === 'to') w.splice(k, 2, 'right', 'of');
      else if (w[k] === 'beside' && !has('beside')) w.splice(k, 1, 'right', 'of');
      else if (w[k] === 'under' && !['area', 'brace', 'box'].includes(w[0]) && has(w[k + 1])) w[k] = 'below';
      else if (w[k] === 'over' && !['area', 'brace', 'box'].includes(w[0]) && has(w[k + 1])) w[k] = 'above';
      if (['left', 'right'].includes(w[k]) && ['top', 'bottom'].includes(w[k + 1]) && !has(w[k])) {
        [w[k], w[k + 1]] = [w[k + 1], w[k]];
        k++;
      }
    }
    return w;
  };
  T = places(T);

  /* "take w apart", "put w back together" and "split w into atoms" */
  if (['take', 'pull', 'break'].includes(T[0]) && T.includes('apart')) T[0] = 'split';
  else if (['put', 'bring'].includes(T[0]) && T.includes('together')) T[0] = 'join';
  if (T[0] === 'split' || ACTION[T[0]] === 'split') {
    /* a circle is cut */
    if (T.some((w, k) => k > 1 && isNumber(w))) T[0] = 'cut';
    else T = T.filter((w, k) => !k || !['apart', 'into', 'its', 'atoms', 'up'].includes(w) || has(w));
  } else if (T[0] === 'join' || ACTION[T[0]] === 'join')
    T = T.filter((w, k) => !k || !['together', 'back', 'again', 'its', 'atoms', 'up'].includes(w) || has(w));
  /* "the water molecule" is the one that was made with that name */
  if (!TYPES.includes(T[0]) && !['draw', 'show', 'make', 'create', 'add'].includes(T[0]))
    for (let k = 1; k < T.length - 1; k++)
      if (T[k] === 'molecule' && !isWord(T[k + 1])) {
        const same = objects.filter(o => o.type === 'molecule' && isFormula(T[k + 1].q, o.formula));
        T.splice(k, 2, same.length === 1 ? same[0].id : 'molecule');
      }

  /* the thing that words such as "circle", "red circle", "title" or "it" stand for */
  const which = (word, list) => {
    const colors = new Set(list.map(o => o.color));
    throw new Error(
      `There are ${list.length} things that "${word}" could mean. ` +
        (colors.size === list.length && !colors.has('ink')
          ? `Say its color, like: ${list[0].color} ${word}`
          : `Use a name: ${list.map(o => o.id).join(' or ')}`),
    );
  };
  const meant = k => {
    const w = T[k];
    /* two circles without a name: "circle" alone could be either */
    if (isWord(w) && names.has(w) && names.has(`${w}2`) && TYPES.includes(w))
      which(
        w,
        objects.filter(o => typeOf(o) === w),
      );
    if (!isWord(w) || has(w)) return null;
    if (w === 'it' && it && names.has(it)) return { id: it, end: k + 1 };
    let color = null,
      j = k;
    while (describes(T[j])) if (own(COL, T[j++])) color = T[j - 1];
    const kind = kindAt(j);
    if (!kind && j === k && EDGES.includes(w) && ['draw', 'show', 'fade'].includes(T[0]) && T.length === 2) {
      const id = only(objects.filter(o => o.rel?.at === w));
      return id ? { id, end: k + 1 } : null;
    }
    if (!kind) {
      const id = j === k + 1 && color && only(objects.filter(o => o.color === color));
      return id ? { id, end: j } : null;
    }
    /* "circle c" */
    const next = kind.k + kind.long;
    if (has(T[next]) && names.has(T[next]) && typeOf(names.get(T[next])) === kind.type) return { id: T[next], end: next + 1 };
    let list = objects.filter(
      o => typeOf(o) === kind.type && (!color || o.color === color) && (!kind.icon || o.name === kind.icon),
    );
    if (kind.title) {
      const top = list.filter(o => o.rel?.at === 'top');
      if (top.length) list = top;
    }
    const id = only(list);
    if (!id && list.length > 1 && (T[next] === undefined || ['to', 'into', 'by', 'and', 'for'].includes(T[next]))) which(w, list);
    return id ? { id, end: next } : null;
  };
  /* everything in T[from] to T[to] that names a thing by its kind gets its real name */
  const resolve = (from, to = T.length) => {
    for (let k = from; k < to && k < T.length; k++) {
      const m = meant(k);
      if (!m) continue;
      to -= m.end - k - 1;
      T.splice(k, m.end - k, m.id);
    }
  };

  const existing = words => {
    const was = T;
    T = [...words];
    const m = meant(0);
    T = was;
    return m;
  };

  /* ---- making things ---- */
  /* "red circle c big" becomes "circle c color red size 1.5" */
  const making = words => {
    const was = T;
    T = [...words];
    const kind = kindAt(0);
    if (!kind) {
      T = was;
      return null;
    }
    const lead = T.slice(0, kind.k),
      rest = T.slice(kind.k + kind.long);
    T = was;
    /* "text top "Hello"" and "cube big" have names that look like something else */
    const next = rest[0],
      detail = own(COL, next) || AFTER.includes(next) || EXTRAS[kind.type]?.includes(next) || /^-?[\d.]+%?$/.test(next),
      nameless =
        !isWord(next) ||
        (['graph', 'curve'].includes(kind.type) && !/^[a-z]\w*$/.test(next)) ||
        (detail && (rest.length === 1 || isWord(rest[1])));
    let name = nameless ? null : rest.shift();
    if (kind.type === 'arrow' && name && !rest.includes('from') && rest.includes('to') && has(rest[0])) rest.unshift('from');
    if (!name) {
      /* a thing without a name is called what it is. The second circle becomes circle2 */
      const base = kind.icon ?? kind.type;
      let n = 2;
      name = base;
      while (taken(name)) name = `${base}${n++}`;
    }
    let more = [...lead, ...rest];
    /* molecule w H2O, without quotes */
    if (kind.type === 'molecule' && more.every(isWord)) {
      const nearby = nameless ? more : [name, ...more];
      if (!nameless && isFormula(name)) {
        more.unshift({ q: name });
        name = taken('molecule') ? 'molecule2' : 'molecule';
      } else if (isFormula(nearby[nameless ? 0 : 1])) more = [{ q: more[0] }, ...more.slice(1)];
    }
    if (kind.type === 'graph' || kind.type === 'curve') {
      if (more[0] === 'of' && !has(more[1])) more.shift();
      /* a formula without quotes */
      const stop = more.findIndex(w => ['from', 'on', 'color', 'size', 'numbers', 'y', 'at', 'with'].includes(w) || own(COL, w)),
        raw = more.slice(0, stop < 0 ? more.length : stop);
      if (raw.length && raw.every(isWord) && /[x\d]/.test(raw.join('')) && !describes(raw[0]))
        more = [{ q: raw.join(' ') }, ...more.slice(raw.length)];
    }
    if (kind.type === 'dots' || kind.type === 'polygon') more = [...rest, ...lead];
    more = more.flatMap((w, k) => {
      if (own(SIZES, w) && !has(w)) return ['size', String(SIZES[w])];
      if (w === 'in' && own(COL, more[k + 1])) return [];
      if (w === 'with' && ['numbers', 'length', 'degrees', 'slowing', 'size', 'color'].includes(more[k + 1])) return [];
      if (w === 'under' && !['area', 'brace', 'box'].includes(kind.type) && has(more[k + 1])) return ['below'];
      if (w === 'in' && has(more[k + 1]) && !SOLIDS.includes(kind.type) && kind.type !== 'model') return ['inside'];
      return [w];
    });
    if (kind.icon) more.unshift({ q: kind.icon });
    if (kind.sides) more.unshift(String(kind.sides));
    /* the words of a text come first, then where they go */
    if (kind.title && !more.some(w => ['at', 'above', 'below', 'inside', ...EDGES].includes(w))) more.push('at', 'top');
    return { name, type: kind.type, words: [kind.type, name, ...more] };
  };
  const kind = kindAt(0);
  /* "circle c", but not "color c red" or "number 5" where the first word is an action */
  if (
    kind &&
    (TYPES.includes(T[0]) || own(THING, T[0]) || own(SIDES, T[0]) || own(ICONS, T[0]) || describes(T[0]) || kind.long > 1)
  ) {
    const m = making(T);
    T = m.words;
    /* what it belongs to or stands next to */
    for (let k = 2; k < T.length; k++)
      if (['of', 'on', 'under', 'above', 'below', 'inside', 'around', 'from', 'to', 'over'].includes(T[k])) resolve(k + 1, k + 2);
    if (T[0] === 'tangent' && T[2] === 'at') {
      const g = only(objects.filter(o => o.type === 'graph'));
      if (g) T.splice(2, 0, 'on', g);
    }
    return finish([places(T)]);
  }

  /* ---- actions ---- */
  let v = T[0];
  if (own(ACTION, v)) v = T[0] = ACTION[v];
  else if (!VERBS.includes(v) && !own(ACTIONS, v)) return finish([T]);
  /* the end of the line: how long it takes */
  const seconds = /^(s|sec|secs|second|seconds)$/;
  if (v !== 'say') {
    const last = T.at(-1);
    if (isWord(last) && /^[\d.]+(s|sec)$/.test(last)) T.splice(-1, 1, last.replace(/[a-z]+$/, ''), 'seconds');
    if (isWord(T.at(-1)) && seconds.test(T.at(-1)) && isNumber(T.at(-2)) && !has(T.at(-1))) {
      T.pop();
      if (['in', 'over', 'during'].includes(T.at(-2)) && T.length > 3) T[T.length - 2] = 'for';
    }
  }
  if (v === 'wait') {
    if (T[1] === 'for') T.splice(1, 1);
    if (['a', 'one'].includes(T[1])) T.splice(1, 2, '1');
    if (seconds.test(T[1])) T[1] = '1';
    return finish([T]);
  }
  if (v === 'say') {
    const raw = plain.replace(/^\s*(with\s+)?\S+\s*/i, '').trim();
    if (raw && !raw.includes('"')) T = ['say', { q: raw }];
    return finish([T]);
  }
  if (v === 'background') {
    const look =
      { white: 'light', black: 'dark', chalkboard: 'board', blackboard: 'board', green: 'board' }[T.at(-1)] ?? T.at(-1);
    return own(LOOKS, look) ? finish([['look', look]]) : finish([T]);
  }
  /* takes "for 2" and "bounce" off the end, to put them back later */
  const tail = [];
  for (let more = true; more;) {
    more = false;
    if (['for', 'after'].includes(T.at(-2)) && isNumber(T.at(-1))) more = tail.unshift(...T.splice(-2));
    else if (T.length > 3 && own(EASES, T.slice(-2).join(' '))) more = tail.unshift(...T.splice(-2));
    else if (T.length > 2 && own(EASES, T.at(-1)) && !has(T.at(-1))) more = tail.unshift(...T.splice(-1));
  }
  const visible = o => o.alpha,
    everything = w => (w === 'all' || w === 'everything' || w === 'both') && !has(w),
    onScreen = () => objects.filter(o => visible(o)).map(o => o.id);
  if (v === 'clear') {
    const ids = onScreen();
    return finish([ids.length ? ['fade', ...ids, ...tail] : ['fade', ...tail]]);
  }
  if (v === 'join' && T.length > 2 && !T.slice(1).some(w => names.get(w)?.type === 'molecule')) v = T[0] = 'connect';
  if (v === 'connect') {
    resolve(1);
    const ids = T.slice(1).filter(w => !['and', 'to', 'with'].includes(w));
    if (ids.length === 2 && ids.every(has)) {
      let name = 'line',
        n = 2;
      while (taken(name)) name = `line${n++}`;
      return finish([
        ['line', name, 'from', ids[0], 'to', ids[1]],
        ['draw', name, ...tail],
      ]);
    }
    throw new Error('Say which two things to connect, like: connect c to s');
  }
  if (['draw', 'show', 'fade'].includes(v)) {
    if (v === 'fade') T = T.filter((w, k) => !(k && ['out', 'away'].includes(w) && !has(w)));
    if (v === 'fade' && T[1] === 'in' && !has('in')) T.splice(0, 2, (v = 'show'));
    if (T.length > 2 && T.at(-1) === 'screen' && T.at(-2) === 'from') T.length -= 2;
    if (everything(T[1]) && T.length === 2) {
      const ids = v === 'fade' ? onScreen() : objects.filter(o => !visible(o)).map(o => o.id);
      if (ids.length) T.splice(1, 1, ...ids);
      return finish([[...T, ...tail]]);
    }
    /* "draw circle c and square s" */
    if (v !== 'fade' && T.includes('and') && !fresh) {
      const sets = [[]];
      for (const w of T.slice(1)) w === 'and' ? sets.push([]) : sets.at(-1).push(w);
      const all = sets.map(words => (words.length === 1 && has(words[0]) ? { name: words[0] } : making(words)));
      if (all.every(m => m && m.name) && all.some(m => m.words) && !sets.some((_, k) => sets[k].length > 1 && existing(sets[k])))
        return finish([...all.filter(m => m.words).map(m => places(m.words)), [v, ...all.map(m => m.name), ...tail]]);
    }
    /* "draw a red circle at left" makes it first. "draw the circle" is about one that is there */
    const known = !fresh && meant(1);
    if (!known && v !== 'fade' && kindAt(1) && (fresh || !has(T[1])) && !T.some((w, k) => k > 1 && w === 'and')) {
      const m = making(T.slice(1));
      if (m) {
        const place = [...m.words];
        T = place;
        for (let k = 2; k < T.length; k++)
          if (['of', 'on', 'under', 'above', 'below', 'inside', 'from', 'to'].includes(T[k])) resolve(k + 1, k + 2);
        return finish([places(T), [v, m.name, ...tail]]);
      }
    }
    resolve(1);
    missing(1);
    return finish([[...T, ...tail]]);
  }
  if (v === 'make') {
    resolve(1);
    if (has(T[1])) {
      const last = T.at(-1),
        times = isNumber(T[2]) && T[3] === 'times' ? +T[2] : 1.5;
      if (own(COL, last)) return finish([['color', T[1], last, ...tail]]);
      if (['bigger', 'larger', 'big', 'large'].includes(last)) return finish([sized(T[1], times)]);
      if (['smaller', 'small'].includes(last)) return finish([sized(T[1], 1 / times)]);
    } else if (kindAt(1)) {
      const m = making(T.slice(1));
      return finish([m.words, ['draw', m.name, ...tail]]);
    }
    missing(1);
    throw new Error('Write it like: make c red, or: make c bigger');
  }
  function sized(id, by) {
    const size = names.get(id)?.big ?? names.get(id)?.size ?? 1;
    return ['resize', id, 'to', String(+Math.max(0.1, Math.min(5, size * by)).toFixed(2)), ...tail];
  }
  if (v === 'count') T[0] = v = 'turn';
  if (v === 'color' && T[1] === 'of') T.splice(1, 1);

  /* "change the color of c to red" and "change c color to red" */
  if (v === 'turn') {
    const about = T.indexOf('color');
    if (about > 0 && own(COL, T.at(-1))) {
      T = ['color', ...T.slice(1, -1).filter(w => !['color', 'of', 'to', 'into'].includes(w)), T.at(-1)];
      v = 'color';
    }
  }
  /* names by kind, up to the word that says what happens to them */
  const until = T.findIndex((w, k) => k > 1 && ['to', 'into', 'by', 'from', 'along'].includes(w));
  if (v !== 'highlight' && v !== 'light' && v !== 'view') {
    if (v === 'zoom') {
      if (T[1] === 'out' && T.length > 2) return finish([['zoom', 'out', ...tail]]);
      if (T[1] === 'to' || T[1] === 'on' || T[1] === 'into') T.splice(1, 1, 'in', 'on');
      else if (T[1] !== 'in' && T[1] !== 'out' && T.length > 1) T.splice(1, 0, 'in', 'on');
      if (T[1] === 'in' && (T[2] === 'to' || T[2] === 'into')) T[2] = 'on';
      resolve(2);
      return finish([[...T, ...tail]]);
    }
    if (v === 'orbit' && T[1] === 'around' && T.length > 2) T.splice(1, 1);
    resolve(1, until < 0 ? (v === 'color' ? T.length - 1 : T.length) : until);
  }
  if (v === 'highlight') {
    resolve(1, 2);
    if (names.has(T[1]) && names.get(T[1]).type !== 'code') T[0] = 'flash';
    return finish([[...T, ...tail]]);
  }
  if (v === 'color') {
    /* "color Brazil green", when there is a globe */
    const land = T.slice(1, -1).filter(w => w !== 'on' && w !== 'to'),
      planets = objects.filter(o => o.type === 'globe'),
      planet = planets.find(o => land.includes(o.id)) ?? only(planets),
      name = land.filter(w => w !== (planet?.id ?? planet));
    if (planet && name.length && name.every(isWord) && !name.some(has) && isCountry(name.join(' ')))
      return finish([['color', planet.id ?? planet, { q: name.join(' ') }, T.at(-1)]]);
    T = T.filter((w, k) => !(k > 1 && w === 'in' && !has(w)));
    return finish([[...T, ...tail]]);
  }
  if (v === 'run') {
    if (T.length > 2 && isNumber(T.at(-1)) && T.at(-2) !== 'for') T.splice(-1, 0, 'for');
    return finish([[...T, ...tail]]);
  }
  if (v !== 'cut') missing(1);
  if (v === 'grow' || v === 'shrink') if (T.length < 2) throw new Error(`Say what to ${v}, like: ${v} c`);
  /* "rotate c and s 45" is one action for each */
  const ids = [];
  let k = 1;
  while (has(T[k]) || (T[k] === 'and' && has(T[k + 1])) || (k === 1 && everything(T[k]))) {
    if (everything(T[k])) ids.push(...onScreen());
    else if (T[k] !== 'and') ids.push(T[k]);
    k++;
  }
  const rest = T.slice(k);
  if (!ids.length || ['flash', 'pan', 'orbit', 'light', 'view', 'dim', 'cut', 'rearrange'].includes(v))
    return finish([[...T, ...tail]]);
  return finish(ids.map(id => each(id, [...rest])));

  /* one action on one thing */
  function each(id, rest) {
    const o = names.get(id),
      type = o && typeOf(o),
      close = words => [...words, ...tail];
    if (v === 'grow' || v === 'shrink') {
      if (isNumber(rest.at(-1)) && rest[0] === 'to') return close(['resize', id, ...rest]);
      const by = isNumber(rest.at(-1)) && rest[0] === 'by' ? +rest.at(-1) : 1.5;
      return sized(id, v === 'grow' ? by : 1 / by);
    }
    if (v === 'resize') {
      const n = rest.at(-1);
      if (rest[0] === 'by' && isNumber(n)) return sized(id, +n);
      if (isWord(n) && /^[\d.]+%$/.test(n) && rest.length <= 2) return close(['resize', id, 'to', String(parseFloat(n) / 100)]);
    }
    if (v === 'rotate' || v === 'spin') {
      const back = /^(counterclockwise|anticlockwise|counter-clockwise|anti-clockwise)$/;
      const turned = rest.some(w => isWord(w) && back.test(w));
      rest = rest.filter(
        (w, n) =>
          !(isWord(w) && (back.test(w) || w === 'clockwise' || (w === 'by' && !n) || (w === 'around' && n === rest.length - 1))),
      );
      if (v === 'rotate' && !rest.length) return close(['spin', id]);
      if (turned && v === 'rotate' && !String(rest[0]).startsWith('-')) rest[0] = `-${rest[0]}`;
      if (v === 'spin' && own({ once: 1, twice: 1 }, rest[0])) rest[0] = rest[0] === 'once' ? '1' : '2';
      return close([v, id, ...rest]);
    }
    if (v === 'move') {
      const marks = ['point', 'tangent', 'numberline', 'number'].includes(type) && !o.pts && !o.xyz;
      /* "move t from -2 to 2" */
      if (marks && rest[0] === 'from' && rest[2] === 'to') rest.splice(0, 2);
      if (marks && rest[0] === 'to' && rest.length === 2 && /^-?[\d.]+(pi)?$/.test(rest[1]))
        return close(['turn', id, 'into', rest[1]]);
      const far = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[rest[0]];
      if (far && (rest[1] === 'by' ? rest.length === 3 : rest.length === 2) && /^[\d.]+%$/.test(rest.at(-1)))
        return close(['move', id, 'by', ...far.map(n => `${n * parseFloat(rest.at(-1))}%`)]);
      if (rest[0] === 'up' || rest[0] === 'down') rest[0] = rest[0] === 'up' ? 'top' : 'bottom';
      if (rest[0] === 'on') rest[0] = 'at';
      T = ['move', id, ...rest];
      const at = T.findIndex(w => ['of', 'above', 'below', 'inside', 'along'].includes(w));
      if (at > 0) resolve(at + 1);
      return close(T);
    }
    if (v === 'turn') {
      if (type === 'globe' && rest.length > 1 && rest.slice(1).every(isWord)) rest = [rest[0], { q: rest.slice(1).join(' ') }];
      if (type === 'molecule' && rest.length > 1 && rest.slice(1).every(isWord)) rest = [rest[0], { q: rest.slice(1).join(' ') }];
      if (rest[0] === 'from' && rest.includes('to') && type !== 'area') rest.splice(0, rest.indexOf('to'));
      if (rest[0] === 'to') rest[0] = 'into';
      if (rest[0] === 'back' && ['to', 'into'].includes(rest[1])) rest.splice(0, 2, 'into');
      if (rest[0] !== 'into' && rest.length === 1) rest.unshift('into');
      const w = rest[1];
      if (own(COL, w) && rest.length === 2) return close(['color', id, w]);
      if (rest.length === 2 && own(SIDES, w)) rest.splice(1, 1, 'polygon', String(SIDES[w]));
      else if (own(THING, w) && !has(w)) rest[1] = THING[w];
      if (type === 'icon' && own(ICONS, w)) rest[1] = { q: w };
      /* "turn c into a red square" */
      if (own(COL, w) && rest.length === 3 && [...SHAPES, ...SOLIDS].includes(rest[2])) {
        extra.push(['with', 'color', id, w]);
        rest.splice(1, 1);
      }
      return close(['turn', id, ...rest]);
    }
    return close([v, id, ...rest]);
  }
  function finish(lines) {
    if (extra.length) lines = [...lines, ...extra];
    if (lines.length === 1 && JSON.stringify(together ? ['with', ...lines[0]] : lines[0]) === before) return null;
    let first = true;
    return lines.map(t => {
      const makes = TYPES.includes(t[0]) || made(t[0]);
      if (makes) return out(t);
      const lead = !first || together ? (t[0] === 'with' || t[0] === 'look' || t[0] === 'wait' ? '' : 'with ') : '';
      first = false;
      return lead + out(t);
    });
  }
}
