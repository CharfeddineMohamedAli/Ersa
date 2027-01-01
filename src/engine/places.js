/* Where things are: what they stand on, the box around them, and which of them have no place of their own. */
import { middleOf } from './corners.js';
import { builtInModel, extent, solidModel } from './models.js';
import { SOLIDS } from './solids.js';
import { lerp } from './tools.js';
import { CORNER } from './view3d.js';
import { project, toUnit, turning, unitOf } from './world.js';

/* the triangles of a shape or model that stands in a space. Null when its file isn't there */
export const bodyOf = o =>
  o.type === 'model' ? (typeof o.model === 'string' ? builtInModel(o.model) : o.model) : solidModel(o.type);
/* where its middle is, in unit space. With two numbers it stands on the floor */
export const seatOf = (space, o) => {
  if (o.spot.length === 3) return toUnit(space, o.spot);
  const body = bodyOf(o),
    u = toUnit(space, [...o.spot, Math.max(space.z0, Math.min(space.z1, 0))]);
  if (body) u[1] += (extent(body).tall / extent(body).longest / 2) * o.big * unitOf(space);
  return u;
};
/* things that have no place of their own, because they belong to something else */
export const ON_GRAPH = ['curve', 'point', 'tangent', 'area'];
export const MARKS = ['brace', 'box'];
export const CARRIED = ['point', 'vector', 'path', 'surface', 'line', 'polygon', 'angle', 'field', 'flow'];
export const isLine = o =>
  !!o.spot ||
  !!o.pts ||
  ['radius', 'arrow', 'vector', 'path', 'surface', 'field', 'flow', ...MARKS, ...ON_GRAPH].includes(o.type);
/* where a brace or a box goes, given what it is around */
export const markPlace = (o, [x0, y0, x1, y1]) => {
  const x = (x0 + x1) / 2;
  if (o.type === 'box') return { x, y: (y0 + y1) / 2, w: x1 - x0 + 26, h: y1 - y0 + 24 };
  const w = Math.max(44, x1 - x0 + 6);
  return { x, y: o.side === 'over' ? y0 - 26 : y1 + 26, w, h: 28 };
};
/* the circle, graph or plane that something belongs to, through a curve if it is on one */
export const hostOf = (st, o) => {
  let host = st.get(o.of);
  while (host?.type === 'curve' || host?.type === 'path') host = st.get(host.of);
  return host;
};
/* a surface is where its height is, in the middle of the floor */
const middleOfSurface = (o, space) => {
  const [x, y] = [(space.x0 + space.x1) / 2, (space.y0 + space.y1) / 2];
  return [x, y, o.fn(x, y)];
};
/* the numbers that say where a point, vector, path or surface is, in its own graph, plane or space */
export const where = (o, owner) =>
  o.pts
    ? middleOf(o)
    : o.type === 'field' || o.type === 'flow'
      ? [0, 0, 0]
      : o.type === 'vector'
        ? [o.vx, o.vy, o.vz]
        : o.type === 'path'
          ? o.pos(o.till)
          : o.type === 'surface'
            ? middleOfSurface(o, owner)
            : owner.type === 'path'
              ? owner.pos(o.at)
              : owner.type === 'space'
                ? o.xyz
                : owner.type === 'numberline'
                  ? [o.at]
                  : [o.at, owner.fn(o.at)];
export const fromUnit = (host, u) => {
  const [x, y] = project(u, (host.yaw || 0) + CORNER.yaw, host.tilt ?? CORNER.tilt, host.h);
  return [host.x + x, host.y + y];
};
/* and the same place on the stage */
export const onStage = (host, v) => {
  if (host.type === 'space') return fromUnit(host, toUnit(host, v));
  if (host.type === 'plane') {
    const unit = host.w / (host.x1 - host.x0);
    return [host.x + (host.m[0] * v[0] + host.m[1] * v[1]) * unit, host.y - (host.m[2] * v[0] + host.m[3] * v[1]) * unit];
  }
  if (host.type === 'numberline')
    return [host.x + ((v[0] - host.x0) / (host.x1 - host.x0) - 0.5) * (host.w - 60), host.y + host.h * 0.08];
  const d = inner(host, host.numbers);
  return [
    d.x - d.w / 2 + ((v[0] - host.x0) / (host.x1 - host.x0)) * d.w,
    d.y + d.h / 2 - ((v[1] - host.y0) / (host.y1 - host.y0)) * d.h,
  ];
};
export const boxOf = o => [o.x - o.w / 2, o.y - o.h / 2, o.x + o.w / 2, o.y + o.h / 2];
const inBox = (a, b) => a[0] >= b[0] - 1 && a[1] >= b[1] - 1 && a[2] <= b[2] + 1 && a[3] <= b[3] + 1;
export function clash(a, b) {
  if (isLine(a) || isLine(b)) return false;
  const p = boxOf(a),
    q = boxOf(b);
  if (p[0] >= q[2] - 4 || q[0] >= p[2] - 4 || p[1] >= q[3] - 4 || q[1] >= p[3] - 4) return false;
  if (a.type === 'text' && b.type === 'text') return true;
  /* things with an exact place may cover others on purpose */
  if ([a, b].some(o => o.rel?.xy || o.rel?.along)) return false;
  if ((a.rel?.k === 'inside' && a.rel.ref === b.id) || (b.rel?.k === 'inside' && b.rel.ref === a.id))
    return !(inBox(p, q) || inBox(q, p));
  const radial = (t, s) =>
    t.type === 'text' &&
    t.rel?.on === s.id &&
    (s.type === 'graph' || s.type === 'plane' || s.type === 'space' || (s.type === 'circle' && inBox(boxOf(t), boxOf(s))));
  return !(radial(a, b) || radial(b, a));
}
const FLAT = ['circle', 'square', 'rectangle', 'triangle', 'polygon'];
/* text that an exact place puts half on a shape and half off it is hard to read, and never on purpose */
export function sticksOut(text, shape) {
  if (text.type !== 'text' || !['circle', 'square', 'rectangle'].includes(shape.type) || !(text.rel?.xy || shape.rel?.xy))
    return false;
  const away = Math.abs(text.y - shape.y) / (shape.h / 2);
  if (away > 0.9) return false;
  /* a circle is less wide above and below its middle */
  const half = (shape.w / 2) * (shape.type === 'circle' ? Math.sqrt(1 - away * away) : 1),
    both = Math.min(text.x + text.w / 2, shape.x + half) - Math.max(text.x - text.w / 2, shape.x - half);
  return both > 20 && both < text.w - 20 && both < half * 2 - 20;
}
/* whether a shape fills the picture behind something, so that a color that the background hides can be read on it */
export const backs = (shape, o, glows) =>
  shape.alpha > 0.5 &&
  shape.color !== o.color &&
  ((FLAT.includes(shape.type) && (shape.fill === 1 || glows)) || SOLIDS.includes(shape.type) || shape.type === 'image') &&
  Math.abs(o.x - shape.x) < shape.w / 2 &&
  Math.abs(o.y - shape.y) < shape.h / 2;
/* text goes in front, then points and vectors, then the rest; areas go behind their curve */
export const depth = o =>
  ({ area: 0, text: 4, point: 3, vector: 3, tangent: 2, path: 2, brace: 3, box: 3, line: 2, angle: 2 })[o.type] ?? 1;
export const is3D = o => SOLIDS.includes(o.type) || o.type === 'model' || o.type === 'space';
/* zooms toward one fixed point, so the picture never drifts on the way */
export function between(a, b, p) {
  const z = a.z * Math.pow(b.z / a.z, p);
  if (Math.abs(b.z / a.z - 1) < 0.001) return { x: lerp(a.x, b.x, p), y: lerp(a.y, b.y, p), z };
  const at = k => {
    const still = (b[k] * b.z - a[k] * a.z) / (b.z - a.z);
    return still + ((a[k] - still) * a.z) / z;
  };
  return { x: at('x'), y: at('y'), z };
}
export function ends(a, b, pad = [0, 0]) {
  const cut = (o, dx, dy, extra) => {
    const l = Math.hypot(dx, dy) || 1,
      u = dx / l,
      v = dy / l,
      r =
        (o.type === 'circle' || o.type === 'sphere') && !o.n
          ? o.w / 2
          : Math.min(o.w / 2 / Math.max(Math.abs(u), 1e-6), o.h / 2 / Math.max(Math.abs(v), 1e-6));
    const far = r + 16 + (Math.abs(dy) > Math.abs(dx) * 1.5 ? extra : 0);
    return [o.x + u * far, o.y + v * far];
  };
  return [...cut(a, b.x - a.x, b.y - a.y, pad[0]), ...cut(b, a.x - b.x, a.y - b.y, pad[1])];
}

export const seat = (space, { a, b }, p) => {
  const from = seatOf(space, a);
  if (b.track && b.track !== a.track) {
    /* rides along a path, after a short glide to where it begins */
    const { pos, start, end } = b.track,
      first = toUnit(space, pos(start)),
      glide = a.alpha ? Math.max(0, 1 - p * 5) ** 2 : 0;
    return toUnit(space, pos(lerp(start, end, p))).map((v, k) => v + (from[k] - first[k]) * glide);
  }
  return seatOf(space, b).map((v, k) => lerp(from[k], v, p));
};
export const turnsNow = (a, b, p) => {
  const old = a.turns?.length ?? 0;
  return turning((b.turns ?? []).map(([axis, angle], i) => [axis, i < old ? angle : angle * p]));
};
/** The part of a graph's box that holds the curve. Numbers on the axes need room beside and below it. */
export const inner = (o, numbers) =>
  numbers ? { ...o, x: o.x + o.w * 0.045, y: o.y - o.h * 0.045, w: o.w * 0.91, h: o.h * 0.91 } : o;
