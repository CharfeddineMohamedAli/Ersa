/* The 3D space: axes, surfaces, paths, points and arrows that share one world.
   They are built as one mesh and painted together, so what is in front hides what is behind. */
import { DISTANCE, turner } from './view3d.js';

const REACH = 0.68,
  TALL = 0.8;

/** Turns graph numbers (x, y and z, with z up) into the unit space that the painter uses. */
export const toUnit = (space, [x, y, z]) => {
  const along = (v, low, high) => (v - (low + high) / 2) / ((high - low) / 2);
  return [
    along(x, space.x0, space.x1) * REACH,
    along(z, space.z0, space.z1) * REACH * TALL,
    -along(y, space.y0, space.y1) * REACH,
  ];
};
/** Where the three axes meet: at zero, or as close to it as the space goes. */
export const origin = space => ['x', 'y', 'z'].map(k => Math.max(space[`${k}0`], Math.min(space[`${k}1`], 0)));
/** How long 1 on the x axis is in unit space. */
export const unitOf = space => REACH / ((space.x1 - space.x0) / 2);
/** Turns a list of [axis, angle] into one matrix. The axes are those of the space, so x stays x. */
export const turning = list =>
  list.reduce(
    (m, [axis, angle]) => {
      const [x, y, z] = { x: [1, 0, 0], y: [0, 0, -1], z: [0, 1, 0] }[axis],
        c = Math.cos(angle),
        s = Math.sin(angle),
        k = 1 - c;
      const r = [
        [c + x * x * k, x * y * k - z * s, x * z * k + y * s],
        [y * x * k + z * s, c + y * y * k, y * z * k - x * s],
        [z * x * k - y * s, z * y * k + x * s, c + z * z * k],
      ];
      return r.map(row => [0, 1, 2].map(j => row[0] * m[0][j] + row[1] * m[1][j] + row[2] * m[2][j]));
    },
    [
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 1],
    ],
  );
/** Where a point in unit space lands on the stage, from the middle of the space's box. */
export function project(point, yaw, tilt, size) {
  const [x, y, z] = turner(yaw, tilt)(point),
    k = (DISTANCE / (DISTANCE - z)) * size * 0.47;
  return [x * k, -y * k];
}

const minus = (a, b) => a.map((v, i) => v - b[i]);
const plus = (a, b, k = 1) => a.map((v, i) => v + b[i] * k);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = v => {
  const l = Math.hypot(...v) || 1;
  return v.map(q => q / l);
};

/** Collects triangles. finish() gives a model for paintModel. */
export function builder() {
  const points = [],
    normals = [],
    colors = [],
    clear = [],
    finishes = [];
  let solid = 1,
    finish = 0;
  const triangle = (corners, facing, rgb) => {
    /* the painter expects corners to go around the same way that the surface faces */
    const [a, b, c] = corners,
      out = cross(minus(b, a), minus(c, a));
    if (out[0] * facing[0][0] + out[1] * facing[0][1] + out[2] * facing[0][2] < 0) {
      corners = [a, c, b];
      facing = [facing[0], facing[2], facing[1]];
    }
    points.push(...corners.flat());
    normals.push(...facing.flat());
    colors.push(...rgb);
    clear.push(solid);
    finishes.push(finish);
  };
  const quad = ([a, b, c, d], [na, nb, nc, nd], rgb) => {
    triangle([a, b, c], [na, nb, nc], rgb);
    triangle([a, c, d], [na, nc, nd], rgb);
  };
  /* a round bar along a line of points, whose thickness can change on the way */
  const tube = (line, radius, rgb, sides = 8) => {
    if (line.length < 2) return;
    const thick = typeof radius === 'function' ? radius : () => radius;
    let side = null;
    const rings = line.map((p, i) => {
      const way = unit(minus(line[Math.min(line.length - 1, i + 1)], line[Math.max(0, i - 1)]));
      /* carries the last direction along, so the bar never twists */
      const start = side ?? (Math.abs(way[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]);
      const across = unit(cross(way, start));
      const up = cross(across, way);
      side = up;
      return Array.from({ length: sides }, (_, k) => {
        const t = (k / sides) * Math.PI * 2,
          n = plus(
            across.map(v => v * Math.cos(t)),
            up,
            Math.sin(t),
          );
        return [plus(p, n, thick(i)), n];
      });
    });
    for (let i = 0; i + 1 < rings.length; i++)
      for (let k = 0; k < sides; k++) {
        const four = [rings[i][k], rings[i + 1][k], rings[i + 1][(k + 1) % sides], rings[i][(k + 1) % sides]];
        quad(
          four.map(q => q[0]),
          four.map(q => q[1]),
          rgb,
        );
      }
  };
  return {
    /* how much the next things cover what is behind them: 1 is solid, 0.3 is mostly see-through */
    cover(k) {
      solid = k;
    },
    /* and how they take the light: 0 is matte, 1 is shiny, 2 glows */
    coat(k) {
      finish = k;
    },
    /* a flat piece with any number of corners */
    sheet(corners, rgb) {
      const up = unit(cross(minus(corners[1], corners[0]), minus(corners[2], corners[0])));
      for (let i = 1; i + 1 < corners.length; i++) triangle([corners[0], corners[i], corners[i + 1]], [up, up, up], rgb);
    },
    /* a ready model, turned by a matrix, scaled and put in its place. Without rgb it keeps its own colors */
    model({ points: P, normals: N, colors: C }, middle, scale, m, rgb, flash) {
      const turned = (list, i) => m.map(r => r[0] * list[i] + r[1] * list[i + 1] + r[2] * list[i + 2]);
      for (let i = 0; i < P.length; i += 3) {
        const p = turned(P, i),
          n = turned(N, i);
        for (let k = 0; k < 3; k++) {
          points.push(middle[k] + p[k] * scale);
          normals.push(n[k]);
        }
        if (i % 9) continue;
        for (let k = 0; k < 3; k++) {
          const own = rgb ? rgb[k] : C ? C[i / 3 + k] : 210;
          colors.push(rgb ? own : own + (255 - own) * flash);
        }
        clear.push(solid);
        finishes.push(finish);
      }
    },
    tube,
    arrow(from, to, radius, rgb) {
      const way = minus(to, from),
        length = Math.hypot(...way);
      if (length < 1e-6) return;
      const head = Math.min(length * 0.6, radius * 7),
        neck = plus(from, unit(way), length - head);
      tube([from, neck], radius, rgb, 10);
      tube([plus(neck, unit(way), -radius * 0.2), neck, to], i => (i === 0 ? radius : i === 1 ? radius * 2.8 : 0), rgb, 14);
    },
    ball(middle, radius, rgb) {
      const rows = 10,
        columns = 16,
        at = (i, j) => {
          const a = (i / rows) * Math.PI,
            b = (j / columns) * Math.PI * 2;
          return [Math.sin(a) * Math.cos(b), Math.cos(a), Math.sin(a) * Math.sin(b)];
        };
      for (let i = 0; i < rows; i++)
        for (let j = 0; j < columns; j++) {
          const four = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)];
          quad(
            four.map(n => plus(middle, n, radius)),
            four,
            rgb,
          );
        }
    },
    /* f(x, y) over the floor of the space, colored by height, up to "part" of the way across */
    surface(space, f, rgb, part) {
      const n = 40,
        x = i => space.x0 + (i / n) * (space.x1 - space.x0),
        y = j => space.y0 + (j / n) * (space.y1 - space.y0),
        values = [];
      for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) values.push(f(x(i), y(j)));
      const value = (i, j) => values[Math.max(0, Math.min(n, i)) * (n + 1) + Math.max(0, Math.min(n, j))];
      const place = (i, j) => toUnit(space, [x(i), y(j), Math.max(space.z0, Math.min(space.z1, value(i, j)))]);
      const facing = (i, j) => {
        const [a, b, c, d] = [
          place(Math.max(0, i - 1), j),
          place(Math.min(n, i + 1), j),
          place(i, Math.max(0, j - 1)),
          place(i, Math.min(n, j + 1)),
        ];
        const v = unit(cross(minus(b, a), minus(d, c)));
        return v.every(Number.isFinite) ? v : [0, 1, 0];
      };
      const normal = Array.from({ length: (n + 1) ** 2 }, (_, k) => facing(Math.floor(k / (n + 1)), k % (n + 1)));
      for (let i = 0; i < n * part; i++)
        for (let j = 0; j < n; j++) {
          const four = [
              [i, j],
              [i + 1, j],
              [i + 1, j + 1],
              [i, j + 1],
            ],
            zs = four.map(q => value(...q));
          if (!zs.every(Number.isFinite) || zs.every(z => z > space.z1) || zs.every(z => z < space.z0)) continue;
          const high = Math.max(0, Math.min(1, (zs.reduce((s, z) => s + z, 0) / 4 - space.z0) / (space.z1 - space.z0))),
            check = (Math.floor(i / 4) + Math.floor(j / 4)) % 2 ? 1 : 0.86;
          quad(
            four.map(q => place(...q)),
            four.map(([a, b]) => normal[a * (n + 1) + b]),
            rgb.map((c, k) => Math.min(255, (c * (0.62 + high * 0.5) + [46, 34, 0][k] * high) * check)),
          );
        }
    },
    finish: () => ({
      points: Float32Array.from(points),
      normals: Float32Array.from(normals),
      colors: Uint8ClampedArray.from(colors),
      finishes: finishes.some(k => k) ? Uint8Array.from(finishes) : null,
      clear: clear.some(k => k < 1) ? Float32Array.from(clear) : null,
    }),
  };
}

/** The three axes and a faint floor, growing out from the middle. */
export function axes(build, space, part, tones) {
  const [ox, oy, floor] = origin(space),
    { x0, x1, y0, y1, z0, z1 } = space,
    line = tones[0],
    faint = tones[1],
    at = (x, y, z) => toUnit(space, [x, y, z]),
    /* from where the axes meet toward one end */
    to = (from, end) => from + (end - from) * part,
    grid = (low, high) => {
      const half = (high - low) / 2,
        step = half > 6 ? Math.ceil(half / 5) : half < 1 ? half / 2 : 1,
        out = [];
      for (let k = Math.ceil(low / step - 1e-9); k * step <= high + 1e-9; k++) out.push(k * step);
      return out;
    };
  for (const x of grid(x0, x1)) build.tube([at(x, to(oy, y0), floor), at(x, to(oy, y1), floor)], 0.0022, faint, 4);
  for (const y of grid(y0, y1)) build.tube([at(to(ox, x0), y, floor), at(to(ox, x1), y, floor)], 0.0022, faint, 4);
  /* each axis goes a little further than its numbers */
  build.arrow(at(to(ox, x0), oy, floor), at(to(ox, x1 + (x1 - x0) * 0.06), oy, floor), 0.0055, line);
  build.arrow(at(ox, to(oy, y0), floor), at(ox, to(oy, y1 + (y1 - y0) * 0.06), floor), 0.0055, line);
  build.arrow(at(ox, oy, to(floor, z0)), at(ox, oy, to(floor, z1 + (z1 - z0) * 0.06)), 0.0055, line);
}
