/* Where everything is at one moment: its place, size and angle, and how far along its change is. */
import { seat } from '../things/scene3d.js';
import { EASES } from './ease.js';
import { CARRIED, MARKS, fromUnit, hostOf, markPlace, onStage, where } from './layout.js';
import { CORNER, LIGHT } from './space.js';
import { lerp, within } from './tools.js';

export function momentOf(stage, { boxAround }) {
  /* s is the step that is playing and time is in seconds */
  return function moment(s, time) {
    const now = new Map();
    /* how far along something is that starts at "at" and lasts "dur" seconds */
    const progress = ({ at, dur, feel }) => {
      const raw = within((time - s.t0 - at) / dur);
      return { raw, p: EASES[feel](raw), dur };
    };
    /* what a thing is placed by moves on the same clock, so labels stay with their shape */
    const clockIn = (part, id) => {
      for (let q = id, k = 0; q && k < 20; k++) {
        if (part.touched.has(q)) return part;
        const o = part.b.get(q);
        q = o?.rel?.ref ?? (MARKS.includes(o?.type) ? o.of : null);
      }
      return { ...part, feel: 'smooth' };
    };
    /* changes that can't be added up, such as a new shape, play one after another. Those that overlap in time become one */
    const current = changes => {
      const runs = [];
      for (const c of changes) {
        const r = runs.at(-1);
        if (r && c.at < r.at + r.dur - 1e-6) {
          const from = Math.min(r.at, c.at);
          Object.assign(r, {
            b: c.b,
            dur: Math.max(r.at + r.dur, c.at + c.dur) - from,
            at: from,
            feel: c.feel === 'smooth' ? r.feel : c.feel,
          });
        } else runs.push({ ...c });
      }
      return runs.findLast(r => time - s.t0 >= r.at) ?? runs[0];
    };
    const PLACE = ['x', 'y', 'w', 'h'];
    for (const [id, end] of s.b) {
      const first = s.a.get(id) || end;
      let m = null,
        yaw = first.yaw || 0,
        tilt = first.tilt ?? CORNER.tilt,
        pulse = null,
        way = null;
      const changes = [];
      for (const part of s.parts) {
        const B = part.b.get(id);
        if (!B) continue;
        const A = part.a.get(id) ?? B,
          clock = clockIn(part, id),
          { raw, p } = progress(clock);
        /* every line adds its own movement, so a thing can grow while it moves and turn at another speed */
        if (A.alpha && !m) m = PLACE.map(k => A[k]);
        if (B.alpha && !A.alpha) {
          if (!m || raw > 0) m = PLACE.map(k => B[k]);
        } else if (A.alpha && B.alpha) PLACE.forEach((k, i) => (m[i] += (B[k] - A[k]) * p));
        const turn = (B.yaw || 0) - (A.yaw || 0);
        yaw += turn * (Math.abs(turn) > 7 ? lerp(raw, p, 0.4) : p);
        tilt += ((B.tilt ?? CORNER.tilt) - (A.tilt ?? CORNER.tilt)) * p;
        if (part.orbit?.has(id)) tilt += 0.45 * Math.sin(raw * Math.PI) ** 2;
        if (part.flash?.has(id) && raw > 0 && raw < 1) pulse = raw;
        if ((!way || raw > 0) && JSON.stringify(A.rel) !== JSON.stringify(B.rel)) way = { a: A, b: B, raw, p };
        if (part.main.has(id)) changes.push({ a: A, b: B, at: clock.at, dur: clock.dur, feel: clock.feel });
      }
      const spot = m ?? PLACE.map(k => end[k]);
      now.set(id, { ...Object.fromEntries(PLACE.map((k, i) => [k, spot[i]])), yaw, tilt, pulse, way, change: current(changes) });
    }
    /* a thing that doesn't change itself follows what it belongs to */
    for (const [id, o] of now) {
      const b = s.b.get(id),
        lead = o.change ?? now.get(b.of)?.change ?? clockIn(s.parts.at(-1), id),
        change = o.change ?? { a: s.a.get(id) || b, b };
      const [from, to] = [change.a, change.b].map(q => q.lamp ?? LIGHT);
      const way = from.map((v, k) => lerp(v, to[k], progress(lead).p)),
        long = from === to ? 1 : Math.hypot(...way) || 1;
      Object.assign(o, {
        lamp: way.map(v => v / long),
        a: change.a,
        b: change.b,
        type: change.b.type,
        n: change.b.n,
        ...progress(lead),
      });
    }
    const poseOf = ({ yaw, tilt }) => ({ yaw, tilt });
    /* a graph, plane or space part of the way through a change, and where something on it is right now */
    const hostNow = o => {
      const h = hostOf(s.b, o.b),
        q = now.get(h.id),
        p = within(q.p),
        half = { ...q.b, x: q.x, y: q.y, w: q.w, h: q.h, ...poseOf(q) };
      if (q.b.m) half.m = q.a.m.map((v, i) => lerp(v, q.b.m[i], p));
      if (q.b.y0 !== undefined) Object.assign(half, { y0: lerp(q.a.y0, q.b.y0, p), y1: lerp(q.a.y1, q.b.y1, p) });
      return half;
    };
    const numbersNow = o => {
      const p = within(o.p),
        host = now.get(o.b.of),
        q = within(host.p),
        /* where it is on the old host and on the new one */
        on = owner => {
          if (o.b.type === 'point' && !o.b.xyz && !o.b.pts) return where({ type: 'point', at: lerp(o.a.at, o.b.at, p) }, owner);
          const to = where(o.b, owner);
          return where(o.a, owner).map((v, i) => lerp(v, to[i], p));
        },
        to = on(host.b);
      return on(host.a).map((v, i) => lerp(v, to[i], q));
    };
    /* things on a curve or in a turning space don't move in straight lines, so their places are worked out again */
    if (s.v !== 'wait')
      for (const o of now.values())
        if (
          (o.b.spot || (CARRIED.includes(o.type) && o.b.of) || MARKS.includes(o.type) || o.way?.b.rel?.along) &&
          (o.a.alpha || o.b.alpha)
        ) {
          let x, y;
          if (MARKS.includes(o.type)) {
            const h = now.get(o.b.of),
              fs = lerp(h.a.fs, h.b.fs, within(h.p)),
              /* on the old and the new words, for the old and the new part */
              on = (words, q) => boxAround({ ...words, fs, x: h.x, y: h.y, w: h.w, h: h.h }, q),
              half = q => {
                const [A, B] = [on(h.a, q), on(h.b, q)];
                return A && B ? A.map((v, k) => lerp(v, B[k], within(h.p))) : (A ?? B);
              },
              [A, B] = [half(o.a), half(o.b)],
              box = A && B ? A.map((v, k) => lerp(v, B[k], within(o.p))) : (A ?? B);
            if (!box) continue;
            const spot = markPlace(o.b, box);
            [x, y] = [spot.x, spot.y];
            Object.assign(o, { w: spot.w, h: spot.h });
          } else if (o.b.spot) {
            const host = hostNow(o);
            [x, y] = fromUnit(host, seat(host, o, within(o.p)));
          } else if (o.way?.b.rel?.along) {
            /* travels the whole path, after a short glide to where it begins */
            const { a, b, raw, p } = o.way,
              way = s.b.get(b.rel.along),
              [from, to] = b.rel.back ? [way.till, way.from] : [way.from, way.till],
              host = hostNow({ b: way }),
              start = onStage(host, way.pos(from)),
              glide = a.alpha ? Math.max(0, 1 - raw * 5) ** 2 : 0;
            if (a.alpha && !raw) continue;
            [x, y] = onStage(host, way.pos(lerp(from, to, within(p)))).map((v, k) => v + ([a.x, a.y][k] - start[k]) * glide);
          } else if (!CARRIED.includes(o.type) || !o.b.of) continue;
          else [x, y] = onStage(hostNow(o), numbersNow(o));
          if (!Number.isFinite(x + y)) continue;
          const [dx, dy] = [x - o.x, y - o.y];
          Object.assign(o, { x, y });
          for (const q of now.values())
            if (q.b.rel?.ref === o.b.id && q.a.rel?.ref === o.b.id) Object.assign(q, { x: q.x + dx, y: q.y + dy });
        }

    return { now, progress, current, hostNow };
  };
}
