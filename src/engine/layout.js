/* Decides where everything goes, and says when things overlap. */
import {
  MARKS,
  ON_GRAPH,
  boxOf,
  clash,
  ends,
  fromUnit,
  hostOf,
  inner,
  isLine,
  markPlace,
  onStage,
  seatOf,
  where,
} from './places.js';
import { font } from './stage.js';
import { unitOf } from './world.js';

export function layoutOf(stage, { spot, equation }) {
  const { g, FLOOR, MID, EDGE } = stage;
  /* the box, on the stage, around a thing or around one part of its words */
  const boxAround = (h, { part, nth }) => {
    let q = null;
    if (h.math) q = spot(h.text, h.fs, part, nth);
    else if (part && h.lines) {
      g.font = font(h.fs);
      const wide = t => g.measureText(t).width;
      let left = nth ?? 1;
      h.lines.forEach((t, i) => {
        for (let k = t.indexOf(part); k >= 0 && !q; k = t.indexOf(part, k + 1)) {
          if (--left) continue;
          const x = -wide(t) / 2 + wide(t.slice(0, k)),
            y = (i - (h.lines.length - 1) / 2) * h.fs * 1.15;
          q = [x, y - h.fs * 0.42, x + wide(part), y + h.fs * 0.42];
        }
      });
    }
    if (!q && part) return null;
    q ??= [-h.w / 2, -h.h / 2, h.w / 2, h.h / 2];
    return [h.x + q[0], h.y + q[1], h.x + q[2], h.y + q[3]];
  };
  function layout(st) {
    const all = [...st.values()],
      vis = o => o.alpha > 0;
    for (const o of all) {
      if (o.type === 'text') {
        let s = 64 * o.size;
        const max = stage.W - 120;
        if (o.math) {
          s = 84 * o.size;
          let e = equation(o.text, s);
          if (e.w > max) {
            s *= max / e.w;
            e = equation(o.text, s);
          }
          o.fs = s;
          o.w = e.w;
          o.h = e.up + e.dn + 8;
        } else {
          g.font = font(s);
          const wide = t => g.measureText(t).width;
          let L = [o.text];
          if (wide(o.text) > max) {
            const words = o.text.split(/\s+/),
              n = Math.min(3, words.length, Math.ceil(wide(o.text) / max)),
              aim = (wide(o.text) / n) * 1.08;
            L = [''];
            for (const q of words) {
              const t = (L.at(-1) + ' ' + q).trim();
              if (L.length < n && wide(t) > aim && L.at(-1)) L.push(q);
              else L[L.length - 1] = t;
            }
          }
          let w = Math.max(...L.map(wide));
          if (w > max) {
            s *= max / w;
            w = max;
          }
          o.lines = L;
          o.fs = s;
          o.w = w;
          o.h = s * 1.15 * L.length;
        }
      }
      const by = o.rel?.ref && st.get(o.rel.ref);
      if (by?.of) o.rel.on = hostOf(st, by).id;
    }
    /* free things share the middle: side by side, or stacked when the stage is tall */
    const tall = stage.H > stage.W,
      ax = tall ? ['above', 'below', 'h', 18] : ['left', 'right', 'w', 24],
      free = all.filter(o => !o.rel && !isLine(o) && vis(o));
    const reach = (o, side) => {
      let m = o[ax[2]] / 2;
      for (const c of all)
        if (vis(c) && c.rel?.ref === o.id && c.rel.k !== 'inside') {
          if (c.rel.k === side) m = Math.max(m, o[ax[2]] / 2 + ax[3] + c[ax[2]]);
          else if (!ax.includes(c.rel.k)) m = Math.max(m, c[ax[2]] / 2);
        }
      return m;
    };
    const ex = free.map(o => [reach(o, ax[0]), reach(o, ax[1])]),
      used = ex.reduce((s, e) => s + e[0] + e[1], 0),
      room = (tall ? FLOOR() - stage.F.top - 120 : stage.W - 120) - used;
    const gap = Math.max(
      all.some(o => o.type === 'arrow' && vis(o)) ? 110 : 50,
      Math.min(170, room / Math.max(1, free.length - 1)),
    );
    let at = (tall ? MID() : stage.W / 2) - (used + gap * (free.length - 1)) / 2;
    if (free.length === 1) at = (tall ? MID() : stage.W / 2) - ex[0][0];
    const done = new Set(),
      put = [];
    free.forEach((o, i) => {
      const c = at + ex[i][0];
      o.x = tall ? stage.W / 2 : c;
      o.y = tall ? c : MID();
      at += ex[i][0] + ex[i][1] + gap;
      done.add(o.id);
      put.push(o);
    });
    const place = o => {
      if (done.has(o.id)) return;
      done.add(o.id);
      const r = o.rel;
      if (o.type === 'radius') {
        const c = st.get(o.of);
        place(c);
        Object.assign(o, { x: c.x + c.w / 4, y: c.y, w: c.w / 2, h: 8 });
        return;
      }
      if (o.spot) {
        const c = st.get(o.of);
        place(c);
        const [x, y] = fromUnit(c, seatOf(c, o)),
          size = o.big * unitOf(c) * c.h * 0.47;
        Object.assign(o, { x, y, w: size, h: size });
        return;
      }
      if (MARKS.includes(o.type)) {
        const c = st.get(o.of);
        place(c);
        Object.assign(o, markPlace(o, boxAround(c, o) ?? boxAround(c, {})));
        return;
      }
      if (
        o.pts ||
        ['vector', 'field', 'flow'].includes(o.type) ||
        o.type === 'path' ||
        o.type === 'surface' ||
        (o.type === 'point' && ['path', 'space'].includes(st.get(o.of).type))
      ) {
        const c = hostOf(st, o);
        place(c);
        const [x, y] = onStage(c, where(o, st.get(o.of)));
        Object.assign(o, { x: Number.isFinite(x) ? x : c.x, y: Number.isFinite(y) ? y : c.y, w: 30, h: 30 });
        if (o.type === 'polygon') {
          const P = o.pts.map(v => onStage(c, v));
          [o.w, o.h] = [0, 1].map(k => 2 * Math.max(15, ...P.map(v => Math.abs(v[k] - [x, y][k]))));
        }
        return;
      }
      if (ON_GRAPH.includes(o.type) && hostOf(st, o).type === 'numberline') {
        const c = hostOf(st, o);
        place(c);
        /* its number is above it, and those of the line below, so a label goes around both */
        const [x, y] = onStage(c, [o.at]);
        Object.assign(o, { x, y: y - 5, w: 40, h: Math.max(150, c.h * 0.88) });
        return;
      }
      if (ON_GRAPH.includes(o.type)) {
        const c = hostOf(st, o),
          f = o.type === 'curve' ? o.fn : st.get(o.of).fn;
        place(c);
        const d = inner(c, c.numbers);
        const x = o.type === 'curve' ? c.x1 : o.type === 'area' ? (o.from + o.till) / 2 : o.at,
          y = Math.max(c.y0, Math.min(c.y1, Number.isFinite(f(x)) ? f(x) : 0)),
          half = o.type === 'area' ? 0.5 : 1;
        Object.assign(o, {
          x: d.x - d.w / 2 + ((x - c.x0) / (c.x1 - c.x0)) * d.w,
          y: d.y + d.h / 2 - ((y * half - c.y0) / (c.y1 - c.y0)) * d.h,
          w: 34,
          h: 34,
        });
        return;
      }
      if (o.type === 'arrow') {
        const a = st.get(o.from),
          b = st.get(o.to);
        place(a);
        place(b);
        /* a steep arrow starts and stops outside the labels in its way */
        const label = (q, side) =>
          all.reduce(
            (m, c) => (vis(c) && c.rel?.ref === q.id && c.rel.k === side ? Math.max(m, c.h + (side === 'below' ? 24 : 18)) : m),
            0,
          );
        const down = b.y > a.y;
        o.pad = [label(a, down ? 'below' : 'above'), label(b, down ? 'above' : 'below')];
        const e = ends(a, b, o.pad);
        Object.assign(o, {
          x: (e[0] + e[2]) / 2,
          y: (e[1] + e[3]) / 2,
          w: Math.abs(e[2] - e[0]) + 8,
          h: Math.abs(e[3] - e[1]) + 8,
        });
        return;
      }
      let dx = 0,
        dy = 0;
      if (!r) {
        o.x = stage.W / 2;
        o.y = MID();
      } else if (r.ref) {
        const b = st.get(r.ref);
        place(b);
        let k = r.k;
        if (b.type === 'arrow' && b.h > b.w && (k === 'above' || k === 'below')) k = 'right';
        const go = () => {
          o.x = b.x;
          o.y = b.y;
          dx = dy = 0;
          if (k === 'above') {
            o.y -= b.h / 2 + 18 + o.h / 2;
            dy = -1;
          }
          if (k === 'below') {
            o.y += b.h / 2 + 24 + o.h / 2;
            dy = 1;
          }
          if (k === 'left') {
            o.x -= b.w / 2 + 28 + o.w / 2;
            dx = -1;
          }
          if (k === 'right') {
            o.x += b.w / 2 + 28 + o.w / 2;
            dx = 1;
          }
        };
        go();
        if (dx && (o.x - o.w / 2 < 15 || o.x + o.w / 2 > stage.W - 15)) {
          k = k === 'left' ? 'above' : 'below';
          go();
        }
        if (dy && o.w < stage.W - 40) o.x = Math.max(20 + o.w / 2, Math.min(stage.W - 20 - o.w / 2, o.x));
      } else if (r.xy) {
        o.x = r.xy[0] * stage.W;
        o.y = r.xy[1] * stage.H;
      } else if (r.along) {
        const h = st.get(r.along),
          c = hostOf(st, h);
        place(c);
        [o.x, o.y] = onStage(c, h.pos(r.back ? h.from : h.till));
      } else {
        const p = r.at;
        o.x = stage.W / 2;
        o.y = MID();
        const corner = / /.test(p);
        if (p.includes('left')) o.x = corner ? 60 + o.w / 2 : Math.max(stage.W / 4, 60 + o.w / 2);
        if (p.includes('right')) o.x = corner ? stage.W - 60 - o.w / 2 : Math.min(stage.W * 0.75, stage.W - 60 - o.w / 2);
        if (p.includes('top')) {
          o.y = stage.F.top + o.h / 2;
          dy = 1;
        }
        if (p.includes('bottom')) {
          o.y = FLOOR() - o.h / 2;
          dy = -1;
        }
      }
      if (vis(o)) {
        if (dx || dy) {
          const sx = o.x,
            sy = o.y;
          let k = 0;
          const far = r.at ? (/ /.test(r.at) ? 13 : 6) : st.get(r.ref).type === 'arrow' ? 3 : 30;
          while (k++ < far && put.some(q => clash(o, q))) {
            o.x += dx * 16;
            o.y += dy * 16;
          }
          if (k > 1) {
            o.x += dx * 12;
            o.y += dy * 12;
          }
          const b = boxOf(o);
          if (put.some(q => clash(o, q)) || b[0] < 0 || b[1] < 0 || b[2] > stage.W || b[3] > EDGE()) {
            o.x = sx;
            o.y = sy;
          }
        }
        put.push(o);
      }
    };
    all.forEach(place);
  }
  /* where the camera is: the point in the middle of the picture, and how much larger things look */
  function view(st, cam) {
    const things = (cam?.ids ?? []).map(id => st.get(id)).filter(Boolean);
    if (!things.length) return { x: stage.W / 2, y: MID(), z: 1 };
    const all = things.map(boxOf),
      [x0, y0] = [0, 1].map(k => Math.min(...all.map(q => q[k]))),
      [x1, y1] = [2, 3].map(k => Math.max(...all.map(q => q[k]))),
      room = 2 * Math.min(MID() - 20, (stage.caps ? stage.F.capFloor : stage.H - 20) - MID());
    const z = cam.z ?? Math.max(1.15, Math.min(8, (stage.W * 0.78) / (x1 - x0), (room * 0.82) / (y1 - y0)));
    return { x: (x0 + x1) / 2, y: (y0 + y1) / 2, z };
  }
  return { boxAround, layout, view };
}
