/* Flat shapes, slices of a circle, icons and pictures. */
import { ICONS } from '../data/icons.js';
import { lerp } from '../engine/tools.js';

export const radial = {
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

export function shapesOf(stage) {
  const { g, fitText } = stage,
    icons = new Map();
  function drawIcon(name, size, al, col, part) {
    if (!icons.has(name))
      icons.set(name, { area: ICONS[name].area.map(d => new stage.Path(d)), line: ICONS[name].line.map(d => new stage.Path(d)) });
    const { area, line } = icons.get(name);
    g.save();
    g.scale(size / 100, size / 100);
    g.translate(-50, -50);
    g.fillStyle = g.strokeStyle = col;
    g.globalAlpha = al * 0.22 * Math.max(0, part * 2 - 1);
    for (const p of area) g.fill(p);
    g.globalAlpha = al;
    g.lineWidth = Math.max(3, 600 / size);
    if (part < 1) g.setLineDash([400 * part, 400]);
    if (part > 0.01) for (const p of [...area, ...line]) g.stroke(p);
    g.restore();
  }
  function drawPicture(q, w, h, al) {
    g.save();
    g.globalAlpha = al;
    if (q.picture) g.drawImage(q.picture, -w / 2, -h / 2, w, h);
    else {
      g.strokeStyle = g.fillStyle = stage.skin.line;
      g.lineWidth = 4;
      g.strokeRect(-w / 2, -h / 2, w, h);
      fitText(q.name, 0, 0, 36, w * 0.9);
    }
    g.restore();
  }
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
  return { drawIcon, drawPicture, slices };
}
