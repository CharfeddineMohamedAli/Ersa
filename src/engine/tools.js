/* Small helpers that everything else uses: blending, rounding, guessing at typing mistakes. */
export const lerp = (a, b, p) => a + (b - a) * p;
export const dist = (a, b) => {
  let d = [...Array(b.length + 1).keys()];
  for (let i = 1; i <= a.length; i++) {
    let q = [i];
    for (let j = 1; j <= b.length; j++) q[j] = Math.min(d[j] + 1, q[j - 1] + 1, d[j - 1] + (a[i - 1] !== b[j - 1]));
    d = q;
  }
  return d[b.length];
};
export const near = (w, list) => {
  const s = [...list].map(x => [dist(w, x), x]).sort((a, b) => a[0] - b[0])[0];
  return s && s[0] <= 2 ? ` Did you mean "${s[1]}"?` : '';
};
export const pretty = s => s.replace(/\^(\d)/g, (_, d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]);
export const places = v => (String(v).split('.')[1] || '').length;
export const num = (v, d) => (Math.abs(v) < 1e-9 ? 0 : v).toFixed(d).replace('-', '−');
export const within = v => Math.max(0, Math.min(1, v));
export const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
/* colors as "#rrggbb" or "rgb(r, g, b)" */
export const blend = (a, b, p) => {
  const [x, y] = [a, b].map(c => (c[0] === '#' ? rgb(c) : c.match(/\d+/g).map(Number)));
  return `rgb(${x.map((v, i) => Math.round(lerp(v, y[i], p)))})`;
};
/** Marks at round steps that divide a range into about "count" parts. */
export function ticks(low, high, count) {
  const rough = (high - low) / count,
    size = 10 ** Math.floor(Math.log10(rough)),
    step = [1, 2, 5, 10].map(m => m * size).find(m => m >= rough - 1e-12),
    out = [];
  for (let k = Math.ceil(low / step - 1e-9); k * step <= high + 1e-9 * step; k++) out.push(k * step);
  return { at: out, digits: Math.max(0, -Math.floor(Math.log10(step) + 1e-9)) };
}
