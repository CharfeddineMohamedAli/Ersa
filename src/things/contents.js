/* What a thing holds: the points of a graph, the rows of a table, the names of bars. Each one checks what the script gives it. */
import { ICONS } from '../data/icons.js';
import { formula } from '../engine/formula.js';
import { BUILT_IN_MODELS } from '../engine/models.js';
import { lerp, near, num, places, pretty } from '../engine/tools.js';
import { through } from '../language/data.js';
import { codeSize } from './extras.js';
import { mixture, sizeOf } from './molecules.js';

export function sample(o, s) {
  const f = formula(s),
    ys = [];
  for (let i = 0; i <= 200; i++) {
    const y = f(lerp(o.x0, o.x1, i / 200));
    if (Number.isFinite(y)) ys.push(y);
  }
  if (!ys.length) throw new Error('no values');
  o.fn = f;
  if (o.fixed) return;
  /* a curve that shoots off to infinity must not squash the rest */
  ys.sort((a, b) => a - b);
  const low = ys[Math.floor(ys.length * 0.05)],
    high = ys[Math.floor(ys.length * 0.95)],
    room = (high - low) * 1.5 || 1;
  o.y0 = Math.min(0, Math.max(ys[0], low - room));
  o.y1 = Math.max(0, Math.min(ys.at(-1), high + room));
  if (o.y1 - o.y0 < 0.01) o.y1 = o.y0 + 1;
}
/* a graph of data: a line through its points, or only the points */
export function setPoints(o, points, labels, dotted) {
  if (points.length < 2) throw new Error('A graph needs at least two rows with numbers.');
  const xs = points.map(q => q[0]),
    [x0, x1] = [xs.reduce((a, b) => Math.min(a, b)), xs.reduce((a, b) => Math.max(a, b))];
  if (x0 === x1) throw new Error('These rows all have the same x, so there is no line to draw.');
  o.fn = through(points);
  o.spots = dotted ? points : null;
  o.labels = labels;
  if (o.type === 'curve') return;
  const ys = points.map(q => q[1]),
    [low, high] = [ys.reduce((a, b) => Math.min(a, b)), ys.reduce((a, b) => Math.max(a, b))],
    room = (high - low) * 0.08 || Math.abs(high) * 0.1 || 1;
  Object.assign(o, { x0, x1, numbers: true });
  if (o.fixed) return;
  /* starts at zero, unless that would press the line flat */
  o.y0 = low >= 0 && low < high * 0.6 ? 0 : low - room;
  o.y1 = high <= 0 && high > low * 0.6 ? 0 : high + room;
}
export function setTable(o, text) {
  const rows = text.split(';').map(q => q.split(',').map(w => pretty(w.trim())));
  if (rows.at(-1).length === 1 && !rows.at(-1)[0]) rows.pop();
  if (!rows.length || rows.length > 9 || rows[0].length > 6) throw new Error('A table can have up to 9 rows and 6 columns.');
  if (rows.some(q => q.length !== rows[0].length)) throw new Error('Give every row of the table the same number of columns.');
  o.rows = rows;
}
/* a path is written as two or three formulas of t, one for each direction */
export function setPath(o, text, size) {
  const parts = text.split(',');
  if (parts.length !== size)
    throw new Error(
      `This path needs ${size} formulas of t, like: "${size === 3 ? 'cos(t), sin(t), t / 4' : '2cos(t), 2sin(t)'}"`,
    );
  let f;
  try {
    f = parts.map(q => formula(q, ['t']));
  } catch {
    throw new Error(`Can't read the path "${text}". Use t, like: "${size === 3 ? 'cos(t), sin(t), t / 4' : '2cos(t), 2sin(t)'}"`);
  }
  o.src = text;
  o.pos = t => f.map(q => q(t));
}
export function setSurface(o, text) {
  try {
    o.fn = formula(text, ['x', 'y']);
  } catch {
    throw new Error(`Can't read the formula "${text}". Use x and y, like: surface f "x^2 - y^2" on w`);
  }
  o.src = text;
}
export function setNumber(o, text) {
  if (!/^-?\d+(\.\d+)?$/.test(text ?? '')) throw new Error('Expected a number, like: turn n into 100');
  o.num = +text;
  o.dec = places(text);
  o.text = num(o.num, o.dec) + (o.unit ?? '');
}
export function setBars(o, text) {
  const L = text.split(',').map(q => q.trim().match(/^(.*\S)\s+(-?\d+(?:\.\d+)?)(%?)$/));
  if (L.some(m => !m)) throw new Error('Write each bar as a name and a number, like: "Mon 3, Tue 5"');
  fillBars(o, L);
}
/* each bar is [anything, name, number, unit] */
export function fillBars(o, L) {
  if (L.length < 2 || L.length > 8) throw new Error('Use 2 to 8 bars.');
  if (L.some(m => +m[2] < 0)) throw new Error("Bars can't show numbers below zero.");
  if (o.vals && o.vals.length !== L.length) throw new Error(`Keep the same number of bars (${o.vals.length}).`);
  o.names = L.map(m => m[1]);
  o.vals = L.map(m => +m[2]);
  o.unit = L.map(m => m[3]);
  o.dec = Math.max(...L.map(m => places(m[2])));
}
export function setDots(o, T, i) {
  const a = +T[i++];
  let rows, cols;
  if (T[i] === 'by') {
    rows = a;
    cols = +T[i + 1];
    i += 2;
  } else {
    cols = Math.min(a, Math.ceil(Math.sqrt(a * 1.6)));
    rows = Math.ceil(a / cols);
  }
  const n = T[i - 2] === 'by' ? rows * cols : a;
  if (!(
    Number.isInteger(rows) &&
    Number.isInteger(cols) &&
    Number.isInteger(n) &&
    n >= 1 &&
    n <= 100 &&
    rows <= 20 &&
    cols <= 20
  ))
    throw new Error('Use 1 to 100 dots, like: 12 or 3 by 4');
  o.rows = rows;
  o.cols = cols;
  o.count = n;
  return i;
}
export function setMark(o, v) {
  if (!(v >= o.x0 && v <= o.x1)) throw new Error(`The mark must be a number from ${o.x0} to ${o.x1}.`);
  o.mark = v;
  o.dec = places(v);
}
export function setIcon(o, name) {
  const key = name.trim().toLowerCase();
  if (!Object.hasOwn(ICONS, key))
    throw new Error(
      `There is no icon called "${name}".${near(key, Object.keys(ICONS)) || ` Use ${Object.keys(ICONS).join(', ')}.`}`,
    );
  o.name = key;
}
export const base = o =>
  ({
    image: o.ratio >= 1 ? [520, 520 / o.ratio] : [440 * o.ratio, 440],
    icon: [260, 260],
    model: [420, 420],
    graph: o.numbers ? [700, 460] : [640, 420],
    plane: [560, 560],
    space: [640, 640],
    code: o.type === 'code' && codeSize(o),
    table: o.type === 'table' && [o.rows[0].length * 230, o.rows.length * 78],
    bars: [680, 440],
    numberline: [960, 170],
    rectangle: [576, 360],
    dots: [o.cols * 64, o.rows * 64],
    molecule: o.mix && sizeOf(o.mix),
    globe: [460, 460],
  })[o.type] ||
  o.sim?.size || [360, 360];

export function contentsOf(stage) {
  function setPicture(o, name) {
    const picture = stage.pictures?.get(name.toLowerCase());
    if (stage.pictures && !picture)
      throw new Error(
        `There is no image called "${name}".${near(name.toLowerCase(), stage.pictures.keys()) || ' Add the file first.'}`,
      );
    o.name = name;
    o.picture = picture;
    o.ratio = picture ? (picture.naturalWidth || picture.width) / (picture.naturalHeight || picture.height) || 1 : 4 / 3;
  }
  function setModel(o, name) {
    const key = name.toLowerCase(),
      ready = BUILT_IN_MODELS.includes(key);
    if (!ready && !/\.(glb|stl|obj)$/.test(key))
      throw new Error(
        `"${name}" isn't a 3D model. Use a GLB, STL or OBJ file, or one of: ${BUILT_IN_MODELS.join(', ')}.${near(key, BUILT_IN_MODELS)}`,
      );
    if (!ready && stage.models && !stage.models.has(key))
      throw new Error(`There is no 3D model called "${name}".${near(key, stage.models.keys()) || ' Add the file first.'}`);
    o.name = name;
    o.model = ready ? key : stage.models?.get(key);
  }
  /* the atoms spread out over a wide picture, or over a tall one */
  const setMolecule = (o, text) => {
    o.mix = mixture(text, stage.W / (stage.F.floor - stage.F.top));
    o.formula = o.mix.formula;
    o.apart = false;
  };
  function setSize(o) {
    if (o.spot) return;
    const [w, h] = base(o),
      z = Math.min(
        o.size * stage.K,
        (stage.W - 100) / w,
        o.type === 'code' || o.type === 'molecule' || o.sim ? (stage.F.floor - stage.F.top - 40) / h : Infinity,
      );
    o.w = w * z;
    o.h = h * z;
  }
  return { setPicture, setModel, setMolecule, setSize };
}
