/* Bars, number lines and dots. */
import { lerp, num } from '../engine/tools.js';

export function chartsOf(stage) {
  const { g, stroke, fitText } = stage;
  function drawBars(o, a, b, p, part, al, col) {
    const v = b.vals.map((x, i) => lerp(a.vals[i], x, p)),
      max = lerp(Math.max(...a.vals), Math.max(...b.vals), p) || 1,
      n = v.length,
      slot = o.w / n,
      fs = Math.max(30, o.h * 0.085),
      foot = fs * 1.5,
      room = o.h - foot - fs * 1.4,
      y0 = o.h / 2 - foot;
    g.strokeStyle = stage.skin.line;
    g.lineWidth = 3;
    stroke(
      [
        [-o.w / 2, y0],
        [o.w / 2, y0],
      ],
      1,
    );
    v.forEach((x, i) => {
      const grow = Math.max(0, Math.min(1, part * (1 + n * 0.15) - i * 0.15)),
        h = (x / max) * room * grow,
        cx = -o.w / 2 + slot * (i + 0.5);
      g.fillStyle = col;
      g.fillRect(cx - slot * 0.34, y0 - h, slot * 0.68, h);
      g.fillStyle = stage.skin.colors.ink;
      fitText(num(x * grow, Math.max(a.dec, b.dec)) + b.unit[i], cx, y0 - h - fs * 0.65, fs, slot * 0.95);
      if (a.names[i] !== b.names[i]) {
        g.globalAlpha = al * Math.max(0, 1 - p * 2);
        fitText(a.names[i], cx, y0 + fs * 0.85, fs, slot * 0.92);
        g.globalAlpha = al * Math.max(0, p * 2 - 1);
      }
      fitText(b.names[i], cx, y0 + fs * 0.85, fs, slot * 0.92);
      g.globalAlpha = al;
    });
  }
  function drawNumbers(o, a, b, p, part, al, col) {
    const span = b.x1 - b.x0,
      mag = Math.pow(10, Math.floor(Math.log10(span / 10))),
      step = [1, 2, 5, 10].map(m => m * mag).find(m => span / m <= 12.01),
      fs = Math.max(36, o.h * 0.2),
      half = o.w / 2 - 30,
      X = v => -half + ((v - b.x0) / span) * half * 2,
      y = o.h * 0.08,
      d = Math.max(0, -Math.floor(Math.log10(step) + 1e-9)),
      end = lerp(-half, half, part);
    g.strokeStyle = g.fillStyle = stage.skin.soft;
    g.lineWidth = 5;
    stroke(
      [
        [-half, y],
        [end, y],
      ],
      1,
    );
    for (let k = Math.ceil(b.x0 / step - 1e-9); k * step <= b.x1 + 1e-9; k++) {
      const x = X(k * step);
      if (x > end + 1) break;
      stroke(
        [
          [x, y - 12],
          [x, y + 12],
        ],
        1,
      );
      fitText(num(k * step, d), x, y + o.h * 0.3, fs, ((half * 2 * step) / span) * 0.9);
    }
    if (b.mark !== undefined && part > 0.98) {
      const v = lerp(a.mark ?? b.mark, b.mark, p),
        x = X(v);
      g.fillStyle = col;
      g.beginPath();
      g.arc(x, y, 17, 0, 7);
      g.fill();
      fitText(num(v, Math.max(a.dec || 0, b.dec || 0)), x, y - o.h * 0.33, fs * 1.2, 200);
    }
  }
  function drawDots(o, a, b, p, part, al, col) {
    const at = (q, i) => {
      const c = q.w / q.cols;
      return [((i % q.cols) - (q.cols - 1) / 2) * c, (Math.floor(i / q.cols) - (q.rows - 1) / 2) * c, c * 0.34];
    };
    g.fillStyle = col;
    for (let i = 0, n = Math.max(a.count, b.count); i < n; i++) {
      const A = at(i < a.count ? a : b, i),
        B = at(i < b.count ? b : a, i),
        k = i >= a.count ? p : i >= b.count ? 1 - p : 1;
      const pop = part < 1 ? Math.max(0, Math.min(1, (part * (n + 4)) / 4 - i / 4)) : 1;
      g.globalAlpha = al * k;
      g.beginPath();
      g.arc(lerp(A[0], B[0], p), lerp(A[1], B[1], p), lerp(A[2], B[2], p) * pop, 0, 7);
      g.fill();
    }
  }
  return { drawBars, drawNumbers, drawDots };
}
