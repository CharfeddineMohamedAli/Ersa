/* The 3D space, everything that stands in it, and its surfaces. */
import { evenly, middleOf } from '../engine/corners.js';
import { formula, why } from '../engine/formula.js';
import { extent, paintModel } from '../engine/models.js';
import { bodyOf, hostOf, onStage, seat, turnsNow } from '../engine/places.js';
import { lerp, num, places, within } from '../engine/tools.js';
import { CORNER, DISTANCE, FINISHES, turner } from '../engine/view3d.js';
import { axes, builder, project, origin, toUnit, unitOf } from '../engine/world.js';
import { bothWays, finishFrom, heightFrom, hostFrom, rangeFrom, switchOn } from './reading.js';

function setSurface(o, text, own) {
  try {
    o.fn = formula(text, ['x', 'y'], own);
  } catch (e) {
    if (why(e)) throw new Error(`Can't read the formula "${text}".${why(e)}`);
    throw new Error(`Can't read the formula "${text}". Use x and y, like: surface f "x^2 - y^2" on w`);
  }
  o.src = text;
}

function pen({ g, stage, fitText }) {
  const { mix } = stage,
    /* the mesh of each space, built again only when something in it changes */
    paintings = new Map();
  /* everything in a space is built as one mesh, so that near things hide far ones */
  function drawSpace(o, space, things, s, scale, most) {
    const shapeOf = q => JSON.stringify([q.spot, q.big, q.turns, q.type, q.name, q.painted, q.track, q.finish]);
    const state = q => {
      const p = Math.max(0, Math.min(1, q.p));
      const pen = !q.a.alpha && q.b.alpha && q.b.pen === s.line,
        flash = q.pulse === null ? 0 : 0.7 * Math.sin(q.pulse * Math.PI * 2) ** 2;
      return {
        q,
        p,
        part: pen ? p : 1,
        al: pen ? 1 : Math.max(0, Math.min(1, lerp(q.a.alpha, q.b.alpha, p))),
        flash,
        rgb: mix(q.a.color, q.b.color, p)
          .match(/\d+/g)
          .map(v => lerp(+v, 255, flash)),
        moving:
          q.a.src !== q.b.src ||
          q.a.at !== q.b.at ||
          (q.b.spot && shapeOf(q.a) !== shapeOf(q.b)) ||
          String(q.a.pts) !== String(q.b.pts) ||
          String(q.a.xyz) !== String(q.b.xyz) ||
          [q.a.vx, q.a.vy, q.a.vz].join() !== [q.b.vx, q.b.vy, q.b.vz].join(),
      };
    };
    const own = state(o),
      inside = things.filter(q => q.b.of && (q.a.alpha || q.b.alpha) && hostOf(s.b, q.b).id === space.id).map(state);
    if (own.al <= 0) return;
    const key = [own, ...inside]
      .map(e =>
        [
          e.q.b.id,
          e.part,
          e === own ? '' : e.al,
          e.flash,
          e.rgb,
          e.q.b.src,
          e.q.b.at,
          e.q.b.xyz,
          e.q.b.vx,
          e.q.b.vy,
          e.q.b.vz,
          e.q.b.spot && shapeOf(e.q.b),
          String(e.q.b.pts),
          e.q.b.finish,
          e.moving || inside.some(f => f.moving && f.q.b.id === e.q.b.of) ? e.p : '',
        ].join(),
      )
      .join('|');
    let kept = paintings.get(space.id);
    if (!kept || kept.shape !== key || kept.film !== s.b) {
      const build = builder(),
        on = id => things.find(q => q.b.id === id);
      if (!o.b.bare) axes(build, space, own.part, stage.skin.axes);
      for (const { q, p, part, al, rgb: tint, flash } of inside) {
        const { a, b } = q,
          at = v => toUnit(space, v),
          between = (A, B) => A.map((v, i) => lerp(v, B[i], p));
        build.cover(al);
        build.coat(FINISHES[b.finish] ?? 0);
        if (b.spot) {
          const middle = seat(space, q, p),
            m = turnsNow(a, b, p),
            put = (o, k, grow) => {
              const model = bodyOf(o);
              if (!model || k <= 0) return;
              build.cover(al * k);
              const scale = (lerp(a.big, b.big, p) * unitOf(space) * grow) / extent(model).longest;
              build.model(model, middle, scale, m, o.type !== 'model' || o.painted ? tint : null, flash);
            };
          if (a.type === b.type && a.name === b.name) put(b, 1, part);
          else {
            put(a, 1 - p, 1);
            put(b, p, 1);
          }
        } else if (b.type === 'line' || b.type === 'polygon') {
          const [A, B] = evenly(a.pts, b.pts),
            P = A.map((v, i) => at(between(v, B[i])));
          if (b.type === 'line') build.tube([P[0], P[1].map((v, k) => lerp(P[0][k], v, part))], 0.013, tint);
          else {
            const C = middleOf({ pts: P });
            const grown = P.map(v => v.map((q, k) => lerp(C[k], q, part)));
            build.cover(al * lerp(a.fill ?? 0.45, b.fill ?? 0.45, p));
            build.sheet(grown, tint);
            build.cover(al);
            grown.forEach((v, i) => build.tube([v, grown[(i + 1) % grown.length]], 0.009, tint, 6));
          }
        } else if (b.type === 'field') {
          const peak = lerp(a.peak, b.peak, p),
            [cx, cy] = [(space.x0 + space.x1) / 2, (space.y0 + space.y1) / 2],
            [rx, ry] = [((space.x1 - space.x0) / 2) * 0.8, ((space.y1 - space.y0) / 2) * 0.8];
          for (const x of [-1, -0.5, 0, 0.5, 1])
            for (const y of [-1, -0.5, 0, 0.5, 1])
              for (const k of [0.15, 0.5, 0.85]) {
                const q = [cx + x * rx, cy + y * ry, lerp(space.z0, space.z1, k)],
                  v = between(a.fn(...q), b.fn(...q)),
                  size = Math.hypot(...v),
                  long = rx * 0.4 * Math.max(0.3, Math.sqrt(Math.min(1, size / peak))) * part;
                if (!Number.isFinite(size) || size < 1e-9) continue;
                const half = v.map(c => (c / size) * long * 0.5);
                build.arrow(at(q.map((c, i) => c - half[i])), at(q.map((c, i) => c + half[i])), 0.006, tint);
              }
        } else if (b.type === 'surface')
          build.surface(space, a.fn === b.fn ? b.fn : (x, y) => lerp(a.fn(x, y), b.fn(x, y), p), tint, part);
        else if (b.type === 'path') {
          const line = Array.from({ length: 181 }, (_, i) => {
            const t = lerp(b.from, lerp(b.from, b.till, part), i / 180);
            return at(between(a.pos(t), b.pos(t)));
          }).filter(v => v.every(Number.isFinite));
          build.tube(line, 0.011, tint);
        } else if (b.type === 'vector')
          build.arrow(at([0, 0, 0]), at(between([a.vx, a.vy, a.vz], [b.vx, b.vy, b.vz]).map(v => v * part)), 0.013, tint);
        else if (b.type === 'point') {
          const t = lerp(a.at, b.at, p),
            [A, B] = b.xyz ? [a.xyz, b.xyz] : [on(b.of).a.pos(t), on(b.of).b.pos(t)],
            v = at(A.map((v, i) => lerp(v, B[i], b.xyz ? p : within(on(b.of).p))));
          if (v.every(Number.isFinite)) build.ball(v, 0.036 * Math.min(1, part * 1.5), tint);
        }
      }
      kept = { canvas: kept?.canvas, shape: key, film: s.b, mesh: build.finish() };
      paintings.set(space.id, kept);
    }
    const yaw = space.yaw + CORNER.yaw,
      side = Math.max(16, Math.min(most, Math.round((space.h * 1.1 * scale * 2) / 8) * 8)),
      look = [side, yaw.toFixed(4), space.tilt.toFixed(4), o.lamp.map(v => v.toFixed(3))].join();
    if (kept.look !== look) {
      if (kept.canvas?.width !== side) kept.canvas = stage.makeCanvas(side, side);
      const c = kept.canvas.getContext('2d'),
        image = c.createImageData(side, side);
      const pixels = paintModel(kept.mesh, side, yaw, space.tilt, null, { light: o.lamp });
      image.data.set(pixels);
      kept.depth = pixels.depth;
      c.putImageData(image, 0, 0);
      kept.look = look;
    }
    const size = space.h * 1.1;
    g.globalAlpha = own.al;
    g.imageSmoothingQuality = 'high';
    g.drawImage(kept.canvas, space.x - size / 2, space.y - size / 2, size, size);
    if (o.b.bare) return;
    g.globalAlpha = own.al * Math.max(0, own.part * 2 - 1);
    /* a label with something solid in front of it isn't drawn */
    const covered = v => {
      const u = toUnit(space, v),
        [x, y] = project(u, yaw, space.tilt, side / 1.1),
        at = Math.round(side / 2 + y) * side + Math.round(side / 2 + x);
      return kept.depth[at] > DISTANCE / (DISTANCE - turner(yaw, space.tilt)(u)[2]) + 0.012;
    };
    g.fillStyle = stage.skin.soft;
    const [ox, oy, floor] = origin(space),
      [hx, hy] = [(space.x1 - space.x0) / 2, (space.y1 - space.y0) / 2];
    for (const [name, v] of [
      ['x', [space.x1 + hx * 0.22, oy, floor]],
      ['y', [ox, space.y1 + hy * 0.22, floor]],
      ['z', [ox, oy, space.z1 + (space.z1 - space.z0) * 0.12]],
    ]) {
      if (covered(v)) continue;
      const [x, y] = onStage(space, v);
      fitText(name, x, y, Math.max(26, space.h * 0.05), 80);
    }
    if (o.b.numbers) {
      g.fillStyle = stage.skin.dim;
      const size = Math.max(20, space.h * 0.036),
        [fx, fy] = [hx * 0.09, hy * 0.09],
        write = (n, v) => {
          if (covered(v)) return;
          const [x, y] = onStage(space, v);
          fitText(num(n, places(n)), x, y, size, 90);
        },
        ticks = (from, to, most) => {
          const rough = (to - from) / most,
            ten = 10 ** Math.floor(Math.log10(rough)),
            step = [1, 2, 5, 10].map(k => k * ten).find(k => k >= rough - 1e-9);
          const out = [];
          for (let k = Math.ceil(from / step - 1e-9); k * step <= to + 1e-9; k++) if (k) out.push(+(k * step).toFixed(6));
          return out;
        };
      for (const n of ticks(space.x0, space.x1, 6)) write(n, [n, oy - fy, floor]);
      for (const n of ticks(space.y0, space.y1, 6)) write(n, [ox - fx, n, floor]);
      for (const n of ticks(space.z0, space.z1, 6)) if (Math.abs(n - floor) > 1e-6) write(n, [ox - fx, oy + fy, n]);
    }
  }
  return (o, { things, host, step, scale, sharp }) => {
    const { id } = o.b;
    drawSpace(o, { ...host({ b: { of: id } }), id }, [...things.values()], step, scale, 1800 * sharp);
  };
}

export const space = {
  glow: false,
  spins: 1,
  rotates: true,
  words: ['numbers', 'plain'],
  size: () => [640, 640],
  make: o => void Object.assign(o, { x0: -3, x1: 3 }),
  word(o, w, row) {
    if (w === 'numbers') return switchOn(o, row, 'numbers');
    if (w === 'plain') return switchOn(o, row, 'bare');
    if (!['x', 'y', 'z'].includes(w)) return rangeFrom(o, w, row);
    (row.axes ??= {})[w] = heightFrom(w, '-1 to 5', row);
    return true;
  },
  /* "from -3 to 3" is for every direction, and "x 0 to 4" for one */
  finish(o, { die, axes = {} }) {
    bothWays(o);
    const all = [o.x0, o.x1];
    for (const k of ['x', 'y', 'z']) [o[`${k}0`], o[`${k}1`]] = axes[k] ?? all;
    const halves = ['x', 'y', 'z'].map(k => (o[`${k}1`] - o[`${k}0`]) / 2);
    if (!(all[0] < 0 && halves[0] <= 50 && halves[1] <= 50))
      die('A space can go up to 50, like: from -3 to 3. Or set each direction: x 0 to 4, y -2 to 2, z 0 to 5');
  },
  pen,
};

/* the space it is in draws it */
export const surface = {
  ink: 'blue',
  make(o, row) {
    const w = row.T[row.i++],
      like = 'surface f "x^2 - y^2" on w';
    if (!w?.q) row.die(`A surface needs a formula in quotes, like: ${like}`);
    hostFrom(o, row, { of: ['space'], like }, 'on');
    setSurface(o, w.q, row.film.own);
  },
  word: finishFrom,
  turn(o, w, row) {
    if (w?.q === undefined) return false;
    setSurface(o, w.q, row.film.own);
    return true;
  },
};
