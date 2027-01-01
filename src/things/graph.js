/* Graphs and what belongs to them: curves, tangents and areas. Points are in point.js.
   Everything is drawn from the box of the graph, so it follows when that moves or changes. */
import { formula, why } from '../engine/formula.js';
import { hostOf, inner } from '../engine/places.js';
import { lerp, num, ticks } from '../engine/tools.js';
import { dataFrom, heightFrom, hostFrom, rangeFrom, sheetFrom, shownOn, switchOn } from './reading.js';

function sample(o, s, own) {
  const f = formula(s, ['x'], own),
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
function setPoints(o, points, labels, dotted) {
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
/** A line through points, as a function. Outside of them there is nothing. */
function through(points) {
  const P = [...points].sort((a, b) => a[0] - b[0]);
  const f = x => {
    let [low, high] = [0, P.length - 1];
    if (!(x >= P[low][0] - 1e-9 && x <= P[high][0] + 1e-9)) return NaN;
    while (high - low > 1) {
      const middle = (low + high) >> 1;
      P[middle][0] <= x ? (low = middle) : (high = middle);
    }
    const [a, b] = [P[low], P[high]];
    return b[0] === a[0] ? a[1] : a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]);
  };
  /* rows of data are always joined */
  f.joined = true;
  return f;
}
/* Where a curve jumps between two values of x, such as tan(x) at 90 degrees: the last x before it and the first one after.
   A steep curve that holds together gets flatter when you look closer, and a jump doesn't. */
function jump(f, from, to) {
  const gap = () => Math.abs(f(to) - f(from)),
    first = gap();
  for (let k = 0; k < 30; k++) {
    const middle = (from + to) / 2,
      y = f(middle);
    if (!Number.isFinite(y)) break;
    if (Math.abs(y - f(from)) > Math.abs(f(to) - y)) to = middle;
    else from = middle;
  }
  return gap() > first / 2 ? [from, to] : null;
}
const slope = (f, x) => {
  const h = 1e-4 * Math.max(1, Math.abs(x));
  return (f(x + h) - f(x - h)) / (2 * h);
};

function piecesFrom(row, like) {
  const n = +row.word('a number');
  if (row.T[row.i] === 'bars') row.i++;
  if (!(Number.isInteger(n) && n >= 1 && n <= 200)) row.die(`Use 1 to 200 bars, like: ${like}`);
  return n;
}
function formulaFor(o, text, { die, film }) {
  try {
    sample(o, text, film.own);
  } catch (e) {
    die(`Can't read the formula "${text}".${why(e)}`);
  }
}
/* the shared part of the pens below */
export function plotter({ g, stroke, fitText, stage }) {
  /* turns graph numbers into places on the stage, part of the way from one graph to the next */
  const frame = (o, given) => {
    /* a graph and the things on it can move at different times */
    const p = o.p ?? given;
    const { a, b } = o,
      y0 = lerp(a.y0, b.y0, p),
      y1 = lerp(a.y1, b.y1, p);
    return {
      left: o.x - o.w / 2,
      top: o.y - o.h / 2,
      X: x => o.x - o.w / 2 + ((x - b.x0) / (b.x1 - b.x0)) * o.w,
      Y: y => o.y + o.h / 2 - ((y - y0) / (y1 - y0)) * o.h,
      sx: o.w / (b.x1 - b.x0),
      sy: o.h / (y1 - y0),
    };
  };
  const inside = (o, room, draw) => {
    g.save();
    g.beginPath();
    g.rect(o.x - o.w / 2 - room, o.y - o.h / 2 - room, o.w + room * 2, o.h + room * 2);
    g.clip();
    draw();
    g.restore();
  };
  function line(host, f, x0, x1, part, p) {
    const { X, Y, sy } = frame(host, p),
      n = 240,
      point = (x, y) => [X(x), Math.max(-1e4, Math.min(1e4, Y(y)))];
    g.beginPath();
    let up = true,
      last = null;
    for (let i = 0; i <= n * part; i++) {
      const x = lerp(x0, x1, i / n),
        y = f(x);
      if (!Number.isFinite(y)) {
        up = true;
        continue;
      }
      /* nothing joins the two sides of a jump */
      const apart = !up && !f.joined && Math.abs(y - last.y) * sy > host.h * 0.05 && jump(f, last.x, x);
      if (apart) {
        g.lineTo(...point(apart[0], f(apart[0])));
        g.moveTo(...point(apart[1], f(apart[1])));
      }
      up ? g.moveTo(...point(x, y)) : g.lineTo(...point(x, y));
      up = false;
      last = { x, y };
    }
    g.stroke();
  }
  /* a line, or separate points when it shows data that way */
  const trace = (o, host, part, al, p) => {
    const { a, b } = o,
      { X, Y } = frame(host, p);
    const dots = (spots, k) => {
      if (k <= 0) return;
      const size = Math.max(3.5, Math.min(11, 90 / Math.sqrt(spots.length)));
      g.fillStyle = g.strokeStyle;
      g.globalAlpha = al * k * (spots.length > 60 ? 0.65 : 1);
      for (let i = 0; i < spots.length * part; i++) {
        g.beginPath();
        g.arc(X(spots[i][0]), Y(spots[i][1]), size, 0, 7);
        g.fill();
      }
    };
    inside(host, 12, () => {
      if (a.spots || b.spots) {
        const one = (q, k) =>
          q.spots ? dots(q.spots, k) : ((g.globalAlpha = al * k), k > 0 && line(host, q.fn, b.x0, b.x1, 1, p));
        if (a.spots === b.spots) return dots(b.spots, 1);
        if (a.spots?.length === b.spots?.length)
          return dots(
            a.spots.map((q, i) => q.map((v, k) => lerp(v, b.spots[i][k], p))),
            1,
          );
        one(a, 1 - p);
        one(b, p);
      } else line(host, mixed(a.fn, b.fn, p), host.b.x0, host.b.x1, part, p);
    });
  };
  const mixed = (a, b, p) => (a === b ? a : Object.assign(x => lerp(a(x), b(x), p), { joined: a.joined || b.joined }));

  return {
    graph(o, part, al, col, p) {
      o = inner(o, o.b.numbers);
      const { a, b } = o,
        { X, Y, left, top } = frame(o, p),
        soft = al * Math.min(1, part * 3);
      g.strokeStyle = stage.skin.line;
      g.lineWidth = 3;
      g.globalAlpha = soft;
      const zeroY = Math.max(top, Math.min(top + o.h, Y(0))),
        zeroX = b.x0 <= 0 && b.x1 >= 0 ? X(0) : b.numbers ? left : null;
      stroke(
        [
          [left, zeroY],
          [left + o.w, zeroY],
        ],
        1,
      );
      if (zeroX !== null)
        stroke(
          [
            [zeroX, top],
            [zeroX, top + o.h],
          ],
          1,
        );
      if (b.numbers) {
        const size = Math.max(24, o.h * 0.062);
        g.fillStyle = stage.skin.soft;
        const across = ticks(b.x0, b.x1, 7);
        const named = b.labels;
        if (named) across.at = named.map((_, k) => k + 1).filter(k => (k - 1) % Math.ceil(named.length / 8) === 0);
        for (const x of across.at) {
          if (!named && Math.abs(x) < 1e-9 && b.x0 < 0) continue;
          stroke(
            [
              [X(x), zeroY - 7],
              [X(x), zeroY + 7],
            ],
            1,
          );
          fitText(named ? named[x - 1] : num(x, across.digits), X(x), zeroY + size * 0.95, size, o.w / 8);
        }
        const side = (q, k) => {
          if (k <= 0) return;
          g.globalAlpha = soft * k;
          const marks = ticks(q.y0, q.y1, 5);
          for (const y of marks.at) {
            if (Math.abs(y) < 1e-9 || Y(y) < top - 2 || Y(y) > top + o.h + 2) continue;
            stroke(
              [
                [zeroX - 7, Y(y)],
                [zeroX + 7, Y(y)],
              ],
              1,
            );
            const text = num(y, marks.digits);
            fitText(text, zeroX - 16 - (Math.min(6, text.length) * size) / 3.6, Y(y), size, o.w / 7);
          }
        };
        if (a.y0 === b.y0 && a.y1 === b.y1) side(b, 1);
        else (side(a, 1 - p * 2), side(b, p * 2 - 1));
      }
      g.globalAlpha = al;
      g.strokeStyle = col;
      g.lineWidth = 7;
      trace(o, o, part, al, p);
    },
    curve(o, host, part, al, col, p) {
      host = inner(host, host.b.numbers);
      g.globalAlpha = al;
      trace(o, host, part, al, p);
    },
    point(o, host, fa, fb, part, al, p) {
      host = inner(host, host.b.numbers);
      const x = lerp(o.a.at, o.b.at, p),
        { X, Y } = frame(host, p),
        size = 15 * Math.min(1, part * 2);
      g.globalAlpha = al;
      g.beginPath();
      g.arc(X(x), Y(mixed(fa, fb, p)(x)), size, 0, 7);
      g.fill();
    },
    tangent(o, host, fa, fb, part, al, p) {
      host = inner(host, host.b.numbers);
      const x = lerp(o.a.at, o.b.at, p),
        f = mixed(fa, fb, p),
        { X, Y, sx, sy } = frame(host, p),
        dx = sx,
        dy = -slope(f, x) * sy,
        reach = (host.w * 0.32 * part) / (Math.hypot(dx, dy) || 1),
        [cx, cy] = [X(x), Y(f(x))];
      if (![dy, cy].every(Number.isFinite)) return;
      g.globalAlpha = al;
      g.lineWidth = 6;
      inside(host, 30, () =>
        stroke(
          [
            [cx - dx * reach, cy - dy * reach],
            [cx + dx * reach, cy + dy * reach],
          ],
          1,
        ),
      );
    },
    area(o, host, fa, fb, part, al, p) {
      host = inner(host, host.b.numbers);
      const { a, b } = o,
        f = mixed(fa, fb, p),
        { X, Y } = frame(host, p),
        x0 = lerp(a.from, b.from, p),
        x1 = lerp(x0, lerp(a.till, b.till, p), part),
        safe = x => (Number.isFinite(f(x)) ? Math.max(-1e4, Math.min(1e4, Y(f(x)))) : Y(0));
      const smooth = k => {
        g.globalAlpha = al * k * 0.45;
        g.beginPath();
        g.moveTo(X(x0), Y(0));
        for (let i = 0; i <= 80; i++) g.lineTo(X(lerp(x0, x1, i / 80)), safe(lerp(x0, x1, i / 80)));
        g.lineTo(X(x1), Y(0));
        g.fill();
      };
      const bars = (n, k) => {
        const wide = (lerp(a.till, b.till, p) - x0) / n;
        g.lineWidth = Math.max(1, 4 - n / 15);
        for (let i = 0; i < n * part; i++) {
          const x = x0 + wide * i,
            y = safe(x + wide / 2),
            box = [X(x), Math.min(y, Y(0)), X(x + wide) - X(x), Math.abs(y - Y(0))];
          g.globalAlpha = al * k * 0.4;
          g.fillRect(...box);
          g.globalAlpha = al * k;
          g.strokeRect(...box);
        }
      };
      const one = (n, k) => k > 0 && (n ? bars(n, k) : smooth(k));
      inside(host, 5, () => {
        if (a.bars === b.bars) one(b.bars, 1);
        else (one(a.bars, 1 - p), one(b.bars, p));
      });
    },
  };
}
/* the curve that something is on, before and after, and the graph that holds it */
export function holder(o, things) {
  const on = things.get(o.b.of);
  return { host: on.type === 'curve' ? things.get(on.b.of) : on, before: on.a.fn, after: on.b.fn };
}

/* a graph and a curve hold the same things: a formula, or the rows of a data file */
const line = {
  ink: 'next',
  data(o, row) {
    const { fromData, show, T, die } = row,
      { sheet, cols, rows } = fromData(o.type, 2),
      [x, y] = cols,
      /* names such as months go side by side */
      named = rows.some(q => typeof q[x] !== 'number'),
      points = rows.map((q, k) => [named ? k + 1 : q[x], q[y]]).filter(q => typeof q[1] === 'number');
    if (!points.length) die(`The column "${sheet.columns[y]}" has no numbers.`);
    const dotted = T[row.i] === 'points' || T[row.i] === 'dots';
    if (dotted) row.i++;
    setPoints(o, points, named ? rows.map(q => show(q[x])) : null, dotted);
  },
  turn(o, w, row) {
    const { x0, x1 } = o;
    if (sheetFrom(o, w, row)) {
      if (o.type === 'graph') Object.assign(o, { x0: Math.min(x0, o.x0), x1: Math.max(x1, o.x1) });
      return true;
    }
    if (w?.q === undefined) return false;
    Object.assign(o, { spots: null, labels: null });
    formulaFor(o, w.q, row);
    return true;
  },
};

export const graph = {
  ...line,
  words: ['numbers'],
  size: o => (o.numbers ? [700, 460] : [640, 420]),
  make(o) {
    o.x0 = -5;
    o.x1 = 5;
  },
  word(o, w, row) {
    if (w === 'numbers') return switchOn(o, row, 'numbers');
    if (w === 'y') {
      const [y0, y1] = heightFrom('y', '-2 to 6', row);
      Object.assign(o, { y0, y1, fixed: true });
      return true;
    }
    if (w.q !== undefined) return switchOn(row, row, 'formula', w.q);
    if (dataFrom(o, row)) return (row.filled = true);
    return rangeFrom(o, w, row);
  },
  finish(o, row) {
    if (row.filled) return;
    if (!row.formula) row.die('A graph needs a formula in quotes, like "x^2".');
    formulaFor(o, row.formula, row);
  },
  pen(tools) {
    const plots = plotter(tools);
    return (o, { p, part, al, col }) => plots.graph(o, part, al, col, p);
  },
};

export const curve = {
  ...line,
  make(o, row) {
    const filled = dataFrom(o, row),
      w = filled ? null : row.T[row.i++];
    if (!filled && !w?.q) row.die('A curve needs a formula in quotes, like: curve k "x + 1" on g');
    const like = filled ? 'curve k from d year cost on g' : 'curve k "x + 1" on g',
      c = hostFrom(o, row, { of: ['graph'], like }, 'on');
    Object.assign(o, { x0: c.x0, x1: c.x1, fixed: true });
    if (!filled) formulaFor(o, w.q, row);
  },
  pen(tools) {
    const plots = plotter(tools);
    return (o, { p, part, al, col, things }) => plots.curve(o, holder(o, things).host, part, al, col, p);
  },
};

export const tangent = {
  ink: 'yellow',
  make(o, row) {
    const like = 'tangent p on g at 1',
      c = hostFrom(o, row, { of: ['graph', 'curve'], like }, 'on', 'to', 'of');
    if (row.word('"at"') !== 'at') row.die(`Write it like: ${like}`);
    o.at = shownOn(c, row)(+row.word('a number'));
  },
  turn(o, w, row) {
    o.at = shownOn(hostOf(row.b, o), row)(+w);
    row.dur = 2;
    return true;
  },
  pen(tools) {
    const plots = plotter(tools);
    return (o, { p, part, al, things }) => {
      const { host, before, after } = holder(o, things);
      plots.tangent(o, host, before, after, part, al, p);
    };
  },
};

export const area = {
  ink: 'green',
  make(o, row) {
    const { word, die, T } = row,
      like = 'area a under g from 0 to 2',
      ok = shownOn(hostFrom(o, row, { of: ['graph', 'curve'], like }, 'under', 'of'), row);
    if (word('"from"') !== 'from') die(`Write it like: ${like}`);
    o.from = ok(+word('a number'));
    if (word('"to"') !== 'to') die(`Write it like: ${like}`);
    o.till = ok(+word('a number'));
    if (!(o.till > o.from)) die('The area must go from a smaller to a larger number.');
    o.bars = 0;
    if (T[row.i] === 'in') {
      row.i++;
      o.bars = piecesFrom(row, `${like} in 8 bars`);
    }
  },
  turn(o, w, row) {
    const { T, die } = row,
      ok = shownOn(hostOf(row.b, o), row),
      from = ok(+w);
    if (T[row.i++] !== 'to') die('Write it like: turn a into 0 to 3');
    const till = ok(+T[row.i++]);
    if (!(till > from)) die('The area must go from a smaller to a larger number.');
    Object.assign(o, { from, till });
    return true;
  },
  cut(o, row) {
    o.bars = piecesFrom(row, 'cut a into 30 bars');
  },
  pen(tools) {
    const plots = plotter(tools);
    return (o, { p, part, al, things }) => {
      const { host, before, after } = holder(o, things);
      plots.area(o, host, before, after, part, al, p);
    };
  },
};
