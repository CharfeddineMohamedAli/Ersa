/* How movements feel. */
const drop = t => {
  const [n, d] = [7.5625, 2.75];
  if (t < 1 / d) return n * t * t;
  if (t < 2 / d) return n * (t - 1.5 / d) ** 2 + 0.75;
  if (t < 2.5 / d) return n * (t - 2.25 / d) ** 2 + 0.9375;
  return n * (t - 2.625 / d) ** 2 + 0.984375;
};
/** Each takes the time that has passed, from 0 to 1, and gives how far along things are. Some go past 1 on the way. */
export const EASES = {
  smooth: t => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2),
  linear: t => t,
  'ease in': t => t * t * t,
  'ease out': t => 1 - (1 - t) ** 3,
  bounce: drop,
  spring: t => (t === 0 || t === 1 ? t : 2 ** (-9 * t) * Math.sin(((t * 10 - 0.75) * Math.PI * 2) / 3) + 1),
  overshoot: t => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2,
};
