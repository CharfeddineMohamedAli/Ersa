/* Balls that bounce off each other in a box, like the atoms of a gas. They can be a mix of colors, sizes and speeds. */
import { COL } from '../data/looks.js';
import { lerp, near } from '../engine/tools.js';
import { dice, recorded, switches, world } from './physics.js';

const [W, H] = [560, 380],
  MOST = 60;
const SIZES = { tiny: 0.4, small: 0.6, large: 1.6, big: 1.6 },
  SPEEDS = { slow: 0.4, fast: 1.8 },
  /* the part of the box where a group starts: from and to, across and down */
  SIDES = {
    left: [0, 0.5, 0, 1],
    right: [0.5, 1, 0, 1],
    top: [0, 1, 0, 0.5],
    bottom: [0, 1, 0.5, 1],
    middle: [0.3, 0.7, 0.25, 0.75],
    center: [0.3, 0.7, 0.25, 0.75],
  };

/** Reads "10 big red left, 20 small blue right". */
export function mixFrom(text) {
  const groups = text
    .split(/[,;]/)
    .filter(q => q.trim())
    .map(part => {
      const group = { count: 1, size: 1, speed: 1, color: null, side: [0, 1, 0, 1] };
      for (const w of part.trim().toLowerCase().split(/\s+/)) {
        if (/^\d+$/.test(w)) group.count = +w;
        else if (Object.hasOwn(SIZES, w)) group.size = SIZES[w];
        else if (Object.hasOwn(SPEEDS, w)) group.speed = SPEEDS[w];
        else if (Object.hasOwn(SIDES, w)) group.side = SIDES[w];
        else if (COL[w]) group.color = w;
        else if (!/^(balls?|on|at|in|the|and|ones?)$/.test(w))
          throw new Error(
            `"${w}" doesn't fit here.${near(w, [...Object.keys(SIZES), ...Object.keys(SPEEDS), ...Object.keys(SIDES), ...Object.keys(COL)]) || ' Write it like: "10 big red left, 10 small blue right"'}`,
          );
      }
      return group;
    });
  const all = groups.reduce((sum, q) => sum + q.count, 0);
  if (!(all >= 1 && all <= MOST && groups.every(q => q.count))) throw new Error(`Use 1 to ${MOST} balls in all.`);
  return groups;
}

/* a place for every ball of a mix where it touches no other. When there is no room, all of them get smaller */
function placed(mix, next, falling) {
  const list = mix.flatMap(q => Array.from({ length: q.count }, () => q)),
    /* the large ones first, because they are the hardest to place */
    order = list.map((_, i) => i).sort((a, b) => list[b].size - list[a].size);
  for (let unit = Math.min(30, 118 / Math.sqrt(list.length)); ; unit *= 0.92) {
    const spots = [];
    for (const i of order) {
      const { side, size } = list[i],
        r = unit * size,
        between = (from, to, all) => lerp(from * all + r, to * all - r, next());
      let spot = null;
      for (let k = 0; k < 300 && !spot; k++) {
        const x = between(side[0], side[1], W),
          y = between(side[2], side[3], H);
        if (spots.every(q => !q || Math.hypot(q.x - x, q.y - y) > q.r + r + 1)) spot = { x, y, r };
      }
      if (!spot) break;
      spots[i] = spot;
    }
    if (spots.filter(Boolean).length < list.length) continue;
    const first = spots.flatMap(({ x, y }, i) => {
      const way = next() * Math.PI * 2,
        fast = (150 + next() * 130) * list[i].speed;
      return [x, y, Math.cos(way) * fast * (falling ? 0.6 : 1), Math.sin(way) * fast * (falling ? 0.2 : 1)];
    });
    return { first, radii: spots.map(q => q.r), colors: list.map(q => q.color) };
  }
}

/* balls that are all the same start in rows, a little out of line */
function rows(count, next, falling) {
  const [w, h] = [W, H],
    r = Math.min(30, 118 / Math.sqrt(count)),
    across = Math.ceil(Math.sqrt((count * w) / h)),
    down = Math.ceil(count / across);
  /* place and speed of each ball: x, y, vx, vy */
  const first = [];
  for (let i = 0; i < count; i++) {
    const way = next() * Math.PI * 2,
      fast = 150 + next() * 130,
      gap = [w / across, h / down];
    first.push(
      ((i % across) + 0.5) * gap[0] + (next() - 0.5) * Math.max(0, gap[0] - 2 * r) * 0.8,
      (Math.floor(i / across) + 0.5) * gap[1] + (next() - 0.5) * Math.max(0, gap[1] - 2 * r) * 0.8,
      Math.cos(way) * fast * (falling ? 0.6 : 1),
      Math.sin(way) * fast * (falling ? 0.2 : 1),
    );
  }
  return { first, radii: Array(count).fill(r), colors: [] };
}

function simulate({ count = 8, mix, falling }) {
  const [w, h] = [W, H],
    total = mix ? mix.reduce((sum, q) => sum + q.count, 0) : count,
    next = dice(total * 7919 + 17),
    { first, radii, colors } = mix ? placed(mix, next, falling) : rows(count, next, falling),
    /* i is where a ball starts in the state: x, y and its speed in both directions */
    r = i => radii[i / 4];
  const keeps = falling ? 0.82 : 1;
  const go = (old, t) => {
    const s = [...old];
    for (let i = 0; i < s.length; i += 4) {
      if (falling) s[i + 3] += 900 * t;
      for (const [k, side] of [
        [0, w],
        [1, h],
      ]) {
        s[i + k] += s[i + k + 2] * t;
        if (s[i + k] < r(i)) [s[i + k], s[i + k + 2]] = [r(i), Math.abs(s[i + k + 2]) * keeps];
        if (s[i + k] > side - r(i)) [s[i + k], s[i + k + 2]] = [side - r(i), -Math.abs(s[i + k + 2]) * keeps];
      }
    }
    for (let i = 0; i < s.length; i += 4)
      for (let j = i + 4; j < s.length; j += 4) {
        const [dx, dy] = [s[j] - s[i], s[j + 1] - s[i + 1]],
          d = Math.hypot(dx, dy);
        if (d >= r(i) + r(j) || !d) continue;
        const [nx, ny] = [dx / d, dy / d],
          into = (s[i + 2] - s[j + 2]) * nx + (s[i + 3] - s[j + 3]) * ny,
          apart = (r(i) + r(j) - d) / 2;
        s[i] -= nx * apart;
        s[i + 1] -= ny * apart;
        s[j] += nx * apart;
        s[j + 1] += ny * apart;
        /* equal balls swap the speed they have towards each other, and a heavy one loses less of it */
        if (into <= 0) continue;
        const push = (into * (1 + keeps)) / 2,
          [mi, mj] = [r(i) ** 2, r(j) ** 2],
          [one, two] = [(2 * mj) / (mi + mj), (2 * mi) / (mi + mj)];
        s[i + 2] -= push * nx * one;
        s[i + 3] -= push * ny * one;
        s[j + 2] += push * nx * two;
        s[j + 3] += push * ny * two;
      }
    return s;
  };
  return { at: recorded(first, go), size: [w, h], radii, colors };
}

const switched = switches('falling');

export const balls = world({
  most: MOST,
  words: ['falling'],
  simulate,
  word(o, w, row) {
    if (w.q === undefined) return switched(o, w, row);
    row.i++;
    o.how.mix = mixFrom(w.q);
    return true;
  },
  draw:
    ({ g, stroke, stage }, { ball }) =>
    (o, { sim, s, state: now, part, col }) => {
      const [w, h] = [o.w / 2, o.h / 2];
      g.strokeStyle = stage.skin.colors.gray;
      g.lineWidth = 5 * s;
      stroke(
        [
          [-w, -h],
          [w, -h],
          [w, h],
          [-w, h],
          [-w, -h],
        ],
        part,
      );
      for (let i = 0; i < now.length; i += 4) {
        const own = sim.colors[i / 4];
        g.fillStyle = own ? stage.skin.colors[own] : col;
        if (own) g.shadowColor = g.fillStyle;
        ball(now[i] * s - w, now[i + 1] * s - h, sim.radii[i / 4] * s * part);
      }
    },
});
