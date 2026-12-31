/* Small sums with lists of corners, which lines, polygons, angles and boxes share. */
/** The point a label goes by: the middle of a line or polygon, or just inside an angle. */
export function middleOf({ type, pts }) {
  if (type === 'angle') {
    const [v, a, b] = pts,
      way = [a, b].map(q => {
        const d = [q[0] - v[0], q[1] - v[1]],
          l = Math.hypot(...d) || 1;
        return d.map(k => k / l);
      });
    return v.map((q, k) => q + (way[0][k] + way[1][k]) * 0.45);
  }
  return pts[0].map((_, k) => {
    const all = pts.map(q => q[k]);
    return (Math.min(...all) + Math.max(...all)) / 2;
  });
}
/** Two lists of corners with the same length, so that one can change into the other. */
export function evenly(a, b) {
  const n = Math.max(a.length, b.length),
    fill = q => Array.from({ length: n }, (_, i) => q[Math.min(i, q.length - 1)]);
  return [fill(a), fill(b)];
}
/** Degrees between the two arms of an angle, from 0 to 180. */
export const degreesOf = ([v, a, b]) => {
  const [p, q] = [a, b].map(w => [w[0] - v[0], w[1] - v[1]]);
  return (Math.abs(Math.atan2(p[0] * q[1] - p[1] * q[0], p[0] * q[0] + p[1] * q[1])) * 180) / Math.PI;
};

/** A box with round corners, around 0 0. */
export const rounded = (w, h, r) => {
  const k = Math.min(r, w / 2, h / 2),
    out = [];
  for (const [cx, cy, a] of [
    [w / 2 - k, -h / 2 + k, -Math.PI / 2],
    [w / 2 - k, h / 2 - k, 0],
    [-w / 2 + k, h / 2 - k, Math.PI / 2],
    [-w / 2 + k, -h / 2 + k, Math.PI],
  ])
    for (let i = 0; i <= 6; i++) {
      const t = a + ((i / 6) * Math.PI) / 2;
      out.push([cx + k * Math.cos(t), cy + k * Math.sin(t)]);
    }
  return [...out, out[0]];
};
