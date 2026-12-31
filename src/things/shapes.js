/* Flat shapes and 3D shapes, which can all turn into each other, and a circle that is cut into slices. */
import { solidModel } from '../engine/models.js';
import { is3D } from '../engine/places.js';
import { SOLIDS, drawSolid } from '../engine/solids.js';
import { CORNER, FINISHES } from '../engine/space.js';
import { lerp, near } from '../engine/tools.js';
import { cornersPen } from './geometry.js';
import { cornersFrom, finishFrom, hostFrom, standFrom, switchOn } from './reading.js';

export const SHAPES = ['circle', 'square', 'rectangle', 'triangle', 'polygon'];

const radial = {
  circle: () => 0.5,
  square: (c, s) => 0.5 / Math.max(Math.abs(c), Math.abs(s)),
  triangle: (c, s) => Math.min(...[0.5 / s, 0.25 / (c - 0.5 * s), 0.25 / (-c - 0.5 * s)].filter(r => r > 0)),
};
radial.rectangle = radial.square;
radial.polygon = (c, s, a, n) => {
  const one = (Math.PI * 2) / n,
    from = (((a + Math.PI / 2) % one) + one) % one;
  return (0.5 * Math.cos(one / 2)) / Math.cos(Math.min(from, one) - one / 2);
};
export const outline = ({ type, sides }, w, h) =>
  Array.from({ length: 97 }, (_, i) => {
    /* the nearest points move onto the corners, so that they stay sharp */
    const corner = type === 'polygon' && Math.round((Math.round((i * sides) / 96) * 96) / sides) === i,
      a = (corner ? Math.round((i * sides) / 96) / sides : i / 96) * Math.PI * 2 - Math.PI / 2,
      c = Math.cos(a),
      s = Math.sin(a),
      r = radial[type](c, s, a, sides);
    return [c * r * w, s * r * h];
  });

const sidesFrom = (row, message) => {
  const n = +row.T[row.i++];
  return Number.isInteger(n) && n >= 3 && n <= 24 ? n : row.die(message);
};

function turn(o, w, row) {
  const { T, die, b, stage } = row;
  if (o.pts) {
    if (!w?.q) die(`Give the new corners, like: turn ${o.id} into "0 0, 2 0, 2 2"`);
    o.pts = cornersFrom(w.q, o.pts[0].length);
    return true;
  }
  if (w?.q !== undefined) return false;
  if (o.spot && !SOLIDS.includes(w)) die(`In a space, turn it into ${SOLIDS.join(', ')}.${near(String(w), SOLIDS)}`);
  const forms = [...SHAPES, ...SOLIDS];
  if (!forms.includes(w)) die(`Turn it into ${forms.join(', ')}.${near(w || '', forms)}`);
  if (w !== 'circle' && [...b.values()].some(q => q.of === o.id && q.type === 'radius' && q.alpha)) die('Fade its radius first.');
  const s = 360 * Math.min(o.size * stage.K, (stage.W - 100) / (w === 'rectangle' ? 576 : 360));
  if (o.u && w === 'rectangle') {
    o.w = Math.PI * o.R;
    o.h = o.R;
  } else {
    o.w = w === 'rectangle' ? s * 1.6 : s;
    o.h = s;
  }
  if (w === 'polygon') o.sides = sidesFrom(row, `Say how many sides, like: turn ${o.id} into polygon 6`);
  o.type = w;
  o.n = 0;
  o.u = 0;
  return true;
}

function pen(tools) {
  const { g, stroke, shape, change, drawModel, stage } = tools,
    onPlane = cornersPen(tools);
  function slices(o, u, col) {
    const n = o.n,
      R = o.R,
      d = (Math.PI * 2) / n,
      half = n / 2;
    for (let i = 0; i < n; i++) {
      const low = i < half,
        th = (i + 0.5) * d,
        slot = low ? n - 2 - 2 * i : 2 * (i - half) + 1,
        q = low ? Math.PI / 2 : Math.PI * 1.5;
      const x = lerp(0, (slot - (n - 1) / 2) * R * Math.sin(d / 2), u),
        y = lerp(0, low ? -R / 2 : R / 2, u),
        a = lerp(th, q, u);
      g.beginPath();
      g.moveTo(x, y);
      g.arc(x, y, R, a - d / 2, a + d / 2);
      g.closePath();
      const base = g.globalAlpha;
      g.globalAlpha = base * (low ? 0.85 : 0.45);
      g.fillStyle = col;
      g.fill();
      g.globalAlpha = base;
      g.strokeStyle = stage.skin.back.at(-1);
      g.lineWidth = 2;
      g.stroke();
    }
  }

  /* a flat shape and a 3D one can't be blended point by point, so they fade across instead */
  function mixed(o, { p, part, al, col, scale, sharp }) {
    const rgb = col.match(/\d+/g).map(Number),
      yaw = o.yaw + CORNER.yaw;
    change(o, p, (q, k) => {
      if (!SOLIDS.includes(q.type)) {
        g.rotate(o.yaw);
        const P = outline(q, o.w, o.h);
        g.globalAlpha = al * k * (q.fill ?? 0.22);
        shape(P);
        g.fill();
        g.globalAlpha = al * k;
        stroke(P, 1);
      } else if (q.finish && q.finish !== 'matte')
        drawModel(
          { id: q.id, name: q.type, model: solidModel(q.type) },
          o.h,
          yaw,
          o.tilt,
          rgb,
          al * k,
          part,
          scale,
          2000 * sharp,
          { light: o.lamp, finish: FINISHES[q.finish] },
        );
      else drawSolid(g, q.type, o.h, yaw, o.tilt, rgb, al * k, part, o.lamp);
    });
  }
  return (o, now) => {
    const { a, b } = o,
      { p, part, al, col, drawing } = now;
    if (b.pts) return onPlane(o, now);
    g.translate(o.x, o.y);
    if (is3D(a) || is3D(b)) return mixed(o, now);
    g.rotate(o.yaw);
    const solid = k => {
      const A = outline(a, o.w, o.h),
        B = outline(b, o.w, o.h),
        P = A.map((q, i) => [lerp(q[0], B[i][0], p), lerp(q[1], B[i][1], p)]);
      g.globalAlpha = al * k * lerp(a.fill ?? 0.22, b.fill ?? 0.22, p) * (drawing ? Math.max(0, p * 2 - 1) : 1);
      g.beginPath();
      P.forEach((q, i) => (i ? g.lineTo(...q) : g.moveTo(...q)));
      g.fill();
      g.globalAlpha = al * k;
      if (part > 0.005) stroke(P, part);
    };
    if (a.n && b.n) slices(b, lerp(a.u, b.u, p), col);
    else if (b.n) {
      solid(1 - p);
      g.globalAlpha = al * p;
      slices(b, 0, col);
    } else if (a.n) {
      g.globalAlpha = al * (1 - p);
      slices(a, a.u, col);
      g.fillStyle = g.strokeStyle = col;
      g.lineWidth = 7;
      solid(p);
    } else solid(1);
  };
}

const flat = {
  ink: 'next',
  spins: 1,
  rotates: true,
  word: (o, w, row) => w === 'filled' && switchOn(o, row, 'fill', 1),
  turn,
  pen,
};
const solid = { ...flat, word: (o, w, row) => finishFrom(o, w, row) || standFrom(o, w, row) };

export const circle = {
  ...flat,
  /* into slices */
  cut(o, row) {
    const n = +row.word('a number');
    if (row.T[row.i] === 'slices') row.i++;
    if (!(n >= 6 && n <= 60 && n % 2 === 0)) row.die('Use an even number of slices from 6 to 60.');
    o.n = n;
    o.R = o.w / 2;
  },
};
export const square = flat;
export const rectangle = { ...flat, size: () => [576, 360] };
export const triangle = flat;
export const polygon = {
  ...flat,
  make(o, row) {
    const { T } = row;
    if (T[row.i]?.q === undefined) {
      o.sides = sidesFrom(
        row,
        'Say how many sides, from 3 to 24, like: polygon q 6. Or give its corners: polygon q "0 0, 3 0, 0 4" on p',
      );
      return;
    }
    const text = T[row.i++].q,
      c = hostFrom(o, row, { of: ['plane', 'graph', 'space'], like: 'polygon q "0 0, 3 0, 0 4" on p' }, 'on');
    o.pts = cornersFrom(text, c.type === 'space' ? 3 : 2);
  },
};
export const solids = Object.fromEntries(SOLIDS.map(type => [type, solid]));
