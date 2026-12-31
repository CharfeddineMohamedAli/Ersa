/* Graphs and what belongs to them (curves, points, tangents, areas), and planes with their vectors.
   Everything is drawn from the box of the graph or plane, so it follows when that moves or changes. */

export const ON_GRAPH = ['curve', 'point', 'tangent', 'area'];

/** The part of a graph's box that holds the curve. Numbers on the axes need room beside and below it. */
export const inner = (o, numbers) =>
  numbers ? { ...o, x: o.x + o.w * 0.045, y: o.y - o.h * 0.045, w: o.w * 0.91, h: o.h * 0.91 } : o;

/** Marks at round steps that divide a range into about "count" parts. */
export function ticks(low, high, count) {
  const rough = (high - low) / count,
    size = 10 ** Math.floor(Math.log10(rough)),
    step = [1, 2, 5, 10].map(m => m * size).find(m => m >= rough - 1e-12),
    out = [];
  for (let k = Math.ceil(low / step - 1e-9); k * step <= high + 1e-9 * step; k++) out.push(k * step);
  return { at: out, digits: Math.max(0, -Math.floor(Math.log10(step) + 1e-9)) };
}
const slope = (f, x) => {
  const h = 1e-4 * Math.max(1, Math.abs(x));
  return (f(x + h) - f(x - h)) / (2 * h);
};
export const times = (a, b) => [
  a[0] * b[0] + a[1] * b[2],
  a[0] * b[1] + a[1] * b[3],
  a[2] * b[0] + a[3] * b[2],
  a[2] * b[1] + a[3] * b[3],
];

export function plotter({ g, stroke, fitText, lerp, num, skin }) {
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
    const { X, Y } = frame(host, p),
      n = 240;
    g.beginPath();
    let up = true;
    for (let i = 0; i <= n * part; i++) {
      const x = lerp(x0, x1, i / n),
        y = f(x);
      if (!Number.isFinite(y)) {
        up = true;
        continue;
      }
      const at = [X(x), Math.max(-1e4, Math.min(1e4, Y(y)))];
      up ? g.moveTo(...at) : g.lineTo(...at);
      up = false;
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
      } else line(host, blend(a.fn, b.fn, p), host.b.x0, host.b.x1, part, p);
    });
  };
  const blend = (a, b, p) => (a === b ? a : x => lerp(a(x), b(x), p));

  return {
    graph(o, part, al, col, p) {
      o = inner(o, o.b.numbers);
      const { a, b } = o,
        { X, Y, left, top } = frame(o, p),
        soft = al * Math.min(1, part * 3);
      g.strokeStyle = skin().line;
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
        g.fillStyle = skin().soft;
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
    /* fa and fb are the curves this belongs to, before and after */
    point(o, host, fa, fb, part, al, p) {
      host = inner(host, host.b.numbers);
      const x = lerp(o.a.at, o.b.at, p),
        { X, Y } = frame(host, p),
        size = 15 * Math.min(1, part * 2);
      g.globalAlpha = al;
      g.beginPath();
      g.arc(X(x), Y(blend(fa, fb, p)(x)), size, 0, 7);
      g.fill();
    },
    tangent(o, host, fa, fb, part, al, p) {
      host = inner(host, host.b.numbers);
      const x = lerp(o.a.at, o.b.at, p),
        f = blend(fa, fb, p),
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
        f = blend(fa, fb, p),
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
    plane(o, part, al, col, p) {
      const { a, b } = o,
        m = a.m.map((v, i) => lerp(v, b.m[i], p)),
        unit = o.w / (b.x1 - b.x0),
        n = Math.ceil(Math.max(-b.x0, b.x1)),
        far = n * 4,
        at = (x, y) => [o.x + (m[0] * x + m[1] * y) * unit, o.y - (m[2] * x + m[3] * y) * unit];
      if (b.bare) return;
      inside(o, 2, () => {
        g.lineWidth = 2;
        g.strokeStyle = skin().line;
        g.globalAlpha = al * 0.28 * part;
        for (let k = -n; k <= n; k++) {
          stroke(
            [
              [o.x + k * unit, o.y - o.h / 2],
              [o.x + k * unit, o.y + o.h / 2],
            ],
            1,
          );
          stroke(
            [
              [o.x - o.w / 2, o.y + k * unit],
              [o.x + o.w / 2, o.y + k * unit],
            ],
            1,
          );
        }
        for (let k = -far; k <= far; k++) {
          const main = k === 0;
          g.strokeStyle = main ? skin().colors.ink : col;
          g.lineWidth = main ? 4 : 2.5;
          g.globalAlpha = al * (main ? 0.9 : 0.55);
          stroke([at(k, -far * part), at(k, far * part)], 1);
          stroke([at(-far * part, k), at(far * part, k)], 1);
        }
      });
      if (!b.numbers) return;
      /* each number sits in the corner of its two lines, so what is drawn along them doesn't cover it */
      const marks = ticks(b.x0, b.x1, b.x1 > 6 ? 5 : b.x1 * 2),
        size = Math.min(26, Math.max(20, unit * 0.36));
      g.fillStyle = skin().colors.ink;
      g.globalAlpha = al * Math.max(0, part * 2 - 1);
      for (const v of marks.at) {
        if (Math.abs(v) < 1e-9) continue;
        const text = num(v, marks.digits),
          half = (text.length * size) / 3.6 + 8;
        for (const [x, y] of [at(v, 0), at(0, v)])
          if (Math.abs(x - o.x) <= o.w / 2 + 1 && Math.abs(y - o.y) <= o.h / 2 + 1)
            fitText(text, x - half, y + size * 0.75, size, unit * 2);
      }
    },
    vector(o, host, part, al, p) {
      const { a, b } = o,
        m = host.a.m.map((v, i) => lerp(v, host.b.m[i], host.p ?? p)),
        unit = host.w / (host.b.x1 - host.b.x0),
        x = lerp(a.vx, b.vx, p),
        y = lerp(a.vy, b.vy, p),
        tip = [host.x + (m[0] * x + m[1] * y) * unit * part, host.y - (m[2] * x + m[3] * y) * unit * part],
        length = Math.hypot(tip[0] - host.x, tip[1] - host.y);
      if (length < 1) return;
      const t = Math.atan2(tip[1] - host.y, tip[0] - host.x),
        k = Math.min(30, length * 0.45);
      g.globalAlpha = al;
      g.lineWidth = 8;
      stroke(
        [
          [host.x, host.y],
          [tip[0] - k * 0.7 * Math.cos(t), tip[1] - k * 0.7 * Math.sin(t)],
        ],
        1,
      );
      g.beginPath();
      g.moveTo(...tip);
      for (const s of [-0.42, 0.42]) g.lineTo(tip[0] - k * 1.15 * Math.cos(t + s), tip[1] - k * 1.15 * Math.sin(t + s));
      g.fill();
    },
    table(o, part, al, col, p) {
      const { rows } = o.b,
        tall = o.h / rows.length,
        wide = o.w / rows[0].length,
        [left, top] = [o.x - o.w / 2, o.y - o.h / 2];
      rows.forEach((r, j) => {
        const k = Math.max(0, Math.min(1, part * (rows.length + 1) - j));
        g.globalAlpha = al * k * (j ? 0 : 0.25);
        g.fillStyle = col;
        g.fillRect(left, top, o.w, j ? 0 : tall);
        g.globalAlpha = al * k;
        g.fillStyle = j ? skin().colors.ink : col;
        r.forEach((text, c) => fitText(text, left + wide * (c + 0.5), top + tall * (j + 0.52), tall * 0.5, wide * 0.9));
        g.globalAlpha = al * k * 0.5;
        g.lineWidth = j ? 2 : 4;
        g.strokeStyle = j ? skin().line : col;
        if (j < rows.length - 1)
          stroke(
            [
              [left, top + tall * (j + 1)],
              [left + o.w, top + tall * (j + 1)],
            ],
            1,
          );
      });
    },
  };
}
