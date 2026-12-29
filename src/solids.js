import { DISTANCE, LIGHT, turner } from './space.js';

/* 3D shapes, drawn on an ordinary 2D canvas. All of them are convex, so a face
   is visible exactly when it points at the viewer, and no depth sorting is needed. */

const circle = (count, radius, y) =>
  Array.from({ length: count }, (_, i) => {
    const a = (i / count) * Math.PI * 2;
    return [Math.cos(a) * radius, y, Math.sin(a) * radius];
  });
const loop = points => points.map((p, i) => [p, points[(i + 1) % points.length]]);

function box(r) {
  const top = [
    [-r, r, -r],
    [r, r, -r],
    [r, r, r],
    [-r, r, r],
  ];
  const low = top.map(([x, , z]) => [x, -r, z]);
  return { faces: [top, low, ...sides(top, low)], edges: [...loop(top), ...loop(low), ...top.map((p, i) => [p, low[i]])] };
}
function sides(top, low) {
  return top.map((p, i) => {
    const j = (i + 1) % top.length;
    return [p, top[j], low[j], low[i]];
  });
}
function pointed(low, tip, every) {
  return {
    faces: [low, ...loop(low).map(([a, b]) => [a, b, tip])],
    edges: [...loop(low), ...low.filter((_, i) => i % every === 0).map(p => [p, tip])],
  };
}
function cylinder(r, h) {
  const top = circle(48, r, h),
    low = circle(48, r, -h);
  return {
    faces: [top, low, ...sides(top, low)],
    edges: [...loop(top), ...loop(low), ...top.map((p, i) => [p, low[i]]).filter((_, i) => i % 8 === 0)],
  };
}
function sphere(r) {
  const rows = 18,
    columns = 36,
    faces = [],
    edges = [];
  const at = (i, j) => {
    const a = (i / rows) * Math.PI,
      b = (j / columns) * Math.PI * 2;
    return [Math.sin(a) * Math.cos(b) * r, Math.cos(a) * r, Math.sin(a) * Math.sin(b) * r];
  };
  for (let i = 0; i < rows; i++)
    for (let j = 0; j < columns; j++) {
      faces.push(
        i === 0
          ? [at(0, 0), at(1, j), at(1, j + 1)]
          : i === rows - 1
            ? [at(i, j), at(rows, 0), at(i, j + 1)]
            : [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)],
      );
      if (j % 6 === 0) edges.push([at(i, j), at(i + 1, j)]);
      if (i === 5 || i === 9 || i === 13) edges.push([at(i, j), at(i, j + 1)]);
    }
  return { faces, edges, round: true };
}

const square = (r, y) => [
  [-r, y, -r],
  [r, y, -r],
  [r, y, r],
  [-r, y, r],
];
const MESHES = {
  cube: box(0.62),
  sphere: sphere(0.95),
  cylinder: cylinder(0.64, 0.72),
  cone: pointed(circle(48, 0.76, -0.68), [0, 0.86, 0], 8),
  pyramid: pointed(square(0.66, -0.62), [0, 0.86, 0], 1),
};
export const SOLIDS = Object.keys(MESHES);

/** The triangles of a solid, all facing out, as one flat list of numbers. */
export const solidPoints = type =>
  MESHES[type].faces.flatMap(face =>
    face.slice(2).flatMap((c, i) => {
      const [a, b] = [face[0], face[i + 1]],
        out =
          dot(
            cross(minus(b, a), minus(c, a)),
            [0, 1, 2].map(k => a[k] + b[k] + c[k]),
          ) > 0;
      return (out ? [a, b, c] : [a, c, b]).flat();
    }),
  );

const minus = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** Draws one solid centered on 0, 0. rgb is [r, g, b]; part from 0 to 1 draws it stroke by stroke. */
export function drawSolid(g, type, size, yaw, tilt, rgb, alpha, part, light = LIGHT) {
  const mesh = MESHES[type],
    scale = size * 0.47;
  const turn = turner(yaw, tilt);
  const flat = ([x, y, z]) => {
    const k = (scale * DISTANCE) / (DISTANCE - z);
    return [x * k, -y * k];
  };
  const shade = k => `rgb(${rgb.map(c => Math.round(Math.min(255, c * k)))})`;
  const facing = (points, middle) => {
    let n = cross(minus(points[1], points[0]), minus(points[2], points[0]));
    if (dot(n, middle) < 0) n = n.map(v => -v);
    const length = Math.hypot(...n) || 1;
    return n.map(v => v / length);
  };
  const center = points =>
    points.reduce((s, p) => [s[0] + p[0], s[1] + p[1], s[2] + p[2]], [0, 0, 0]).map(v => v / points.length);
  const seen = (normal, point) => dot(normal, minus([0, 0, DISTANCE], point)) > 0;
  const path = points => {
    g.beginPath();
    points.map(flat).forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p)));
  };

  g.save();
  g.lineJoin = g.lineCap = 'round';
  const fill = Math.max(0, part * 2 - 1);
  const front = new Map(),
    key = p => p.map(v => v.toFixed(4)).join(),
    join = (p, q) => [key(p), key(q)].sort().join('|');
  for (const face of mesh.faces) {
    const points = face.map(turn),
      middle = center(points),
      normal = facing(points, middle);
    if (!seen(normal, middle)) continue;
    points.forEach((p, i) => {
      const q = points[(i + 1) % points.length],
        name = join(p, q);
      front.set(name, { p, q, faces: (front.get(name)?.faces ?? 0) + 1 });
    });
    if (!fill) continue;
    g.globalAlpha = alpha * fill;
    g.fillStyle = g.strokeStyle = shade(0.3 + 0.6 * Math.max(0, dot(normal, light)));
    g.lineWidth = 1.5;
    path([...points, points[0]]);
    g.fill();
    /* closes the hairlines between faces, but would show as a grid on a see-through shape */
    if (alpha * fill > 0.99) g.stroke();
  }
  g.strokeStyle = shade(1.15);
  const line = (p, q) => {
    path([p, [0, 1, 2].map(i => p[i] + (q[i] - p[i]) * Math.min(1, part * 1.5))]);
    g.stroke();
  };
  g.globalAlpha = alpha * (mesh.round ? 0.45 : 1);
  g.lineWidth = mesh.round ? 3 : 5;
  for (const [a, b] of mesh.edges) {
    const p = turn(a),
      q = turn(b);
    if (front.has(join(p, q))) line(p, q);
  }
  /* an edge with only one visible face is part of the outline */
  g.globalAlpha = alpha;
  g.lineWidth = 5;
  for (const { p, q, faces } of front.values()) if (faces === 1) line(p, q);
  g.restore();
}
