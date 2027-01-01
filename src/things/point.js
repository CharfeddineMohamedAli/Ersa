/* A point: on a graph, on a curve or path, or anywhere on a plane or in a space. */
import { formula } from '../engine/formula.js';
import { clipTo } from '../engine/pens.js';
import { hostOf } from '../engine/places.js';
import { lerp, places } from '../engine/tools.js';
import { cornersPen } from './geometry.js';
import { holder, plotter } from './graph.js';
import { drawMark } from './numberline.js';
import { amountFrom, hostFrom, numbersFrom, plainNumbers, shownOn } from './reading.js';

const alongPath = (c, { die }, at) =>
  at >= c.from - 1e-9 && at <= c.till + 1e-9
    ? at
    : die(`Use a number from ${+c.from.toFixed(2)} to ${+c.till.toFixed(2)}, because that is where the path goes.`);

export const point = {
  ink: 'yellow',
  make(o, row) {
    const { word, die, T, v } = row,
      like = `${v} p on g at 1`,
      c = hostFrom(o, row, { of: ['graph', 'curve', 'plane', 'space', 'path', 'numberline'], like }, 'on', 'to', 'of');
    if (word('"at"') !== 'at') die(`Write it like: ${like}`);
    if (c.type === 'plane') {
      const [n, k] = numbersFrom(T, row.i);
      if (n.length !== 2) die(`On a plane, a point needs two numbers, like: point ${o.id} on ${c.id} at 2 1`);
      row.i = k;
      o.pts = [n];
    } else if (c.type === 'space') {
      o.xyz = plainNumbers([T[row.i++], T[row.i++], T[row.i++]]);
      if (o.xyz.some(Number.isNaN)) die('In a space, a point needs three numbers, like: point p on w at 1 2 0');
    } else if (c.type === 'path') {
      o.at = alongPath(c, row, amountFrom(row));
      o.color = 'red';
    } else {
      o.at = shownOn(c, row)(+word('a number'));
      if (c.type === 'numberline') o.color = 'red';
    }
  },
  turn(o, w, row) {
    const { T, die, b } = row,
      c = b.get(o.of);
    if (o.pts) {
      const [n, k] = numbersFrom(T, row.i - 1);
      if (n.length !== 2) die(`Write it like: turn ${o.id} into 3 1`);
      row.i = k;
      o.pts = [n];
    } else if (o.xyz) {
      o.xyz = plainNumbers([w, T[row.i++], T[row.i++]]);
      if (o.xyz.some(Number.isNaN)) die('Write it like: turn p into 1 2 0');
      row.dur = 1.6;
    } else if (c.type === 'path') {
      let at;
      try {
        at = formula(String(w), [])(0);
      } catch {
        die('Write it like: turn p into 3');
      }
      o.at = alongPath(c, row, at);
      row.dur = 2.4;
    } else {
      o.at = shownOn(hostOf(b, o), row)(+w);
      row.dur = 2;
    }
    return true;
  },
  pen(tools) {
    const { g } = tools,
      onPlane = cornersPen(tools),
      plots = plotter(tools);
    return (o, now) => {
      const { p, part, al, things } = now;
      if (o.b.pts) return onPlane(o, now);
      if (things.get(o.b.of).b.type === 'path') {
        clipTo(g, now.host(o), 20);
        g.globalAlpha = al;
        g.beginPath();
        g.arc(o.x, o.y, 15 * Math.min(1, part * 2), 0, 7);
        return g.fill();
      }
      if (things.get(o.b.of).b.type === 'numberline') {
        const line = now.host(o);
        g.globalAlpha = al;
        return drawMark(tools, line, o.x, lerp(o.a.at, o.b.at, p), Math.max(places(o.a.at), places(o.b.at)), part);
      }
      const { host, before, after } = holder(o, things);
      plots.point(o, host, before, after, part, al, p);
    };
  },
};
