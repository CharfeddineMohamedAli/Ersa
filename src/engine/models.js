/* Reads 3D model files and draws them. A model is a plain object:
   { points: Float32Array (9 numbers for each triangle), normals: the same, colors: 3 numbers for each triangle, or null } */
import { SOLIDS, solidPoints } from './solids.js';
import { DISTANCE, LIGHT, turner } from './view3d.js';

const MOST = 400000;
const problem = message => Object.assign(new Error(message), { readable: true });

/** Reads a GLB, STL or OBJ file. The data can be an ArrayBuffer or a typed array. */
export function readModel(name, data) {
  const bytes =
    data instanceof ArrayBuffer ? new Uint8Array(data) : new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
  const kind = /\.(\w+)$/.exec(name)?.[1].toLowerCase();
  const read = { glb: readGlb, stl: readStl, obj: readObj }[kind];
  if (!read) throw problem(`"${name}" isn't a 3D file this tool can read. Use GLB, STL or OBJ.`);
  try {
    return finish(read(bytes));
  } catch (e) {
    if (e.readable) throw e;
    throw problem(`The 3D model "${name}" couldn't be read. The file may be damaged.`);
  }
}

/* centers the model, scales it to fit whichever way it turns, and works out smooth shading */
function finish({ points, colors = null }) {
  const count = points.length / 9;
  if (!count) throw problem('This 3D file has no surfaces in it.');
  if (count > MOST)
    throw problem(
      `This 3D model is too detailed (${Math.round(count / 1000)} thousand triangles). The limit is ${MOST / 1000} thousand.`,
    );
  const low = [Infinity, Infinity, Infinity],
    high = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < points.length; i++) {
    const v = points[i];
    if (!Number.isFinite(v)) throw new Error('bad number');
    if (v < low[i % 3]) low[i % 3] = v;
    if (v > high[i % 3]) high[i % 3] = v;
  }
  const middle = low.map((v, k) => (v + high[k]) / 2);
  let far = 0;
  for (let i = 0; i < points.length; i += 3)
    far = Math.max(far, Math.hypot(points[i] - middle[0], points[i + 1] - middle[1], points[i + 2] - middle[2]));
  const out = new Float32Array(points.length);
  for (let i = 0; i < points.length; i++) out[i] = ((points[i] - middle[i % 3]) / (far || 1)) * 0.95;
  return { points: out, normals: smooth(out), colors };
}

/* corners that share a place share their shading, unless the surface has a sharp edge there */
function smooth(points) {
  const count = points.length / 9,
    face = new Float32Array(count * 3),
    normals = new Float32Array(points.length),
    places = new Map();
  for (let t = 0; t < count; t++) {
    const i = t * 9;
    const ax = points[i + 3] - points[i],
      ay = points[i + 4] - points[i + 1],
      az = points[i + 5] - points[i + 2];
    const bx = points[i + 6] - points[i],
      by = points[i + 7] - points[i + 1],
      bz = points[i + 8] - points[i + 2];
    const x = ay * bz - az * by,
      y = az * bx - ax * bz,
      z = ax * by - ay * bx,
      l = Math.hypot(x, y, z) || 1;
    face.set([x / l, y / l, z / l], t * 3);
    for (let c = 0; c < 3; c++) {
      const key = `${Math.round(points[i + c * 3] * 1e4)},${Math.round(points[i + c * 3 + 1] * 1e4)},${Math.round(points[i + c * 3 + 2] * 1e4)}`;
      const list = places.get(key);
      list ? list.push(i + c * 3) : places.set(key, [i + c * 3]);
    }
  }
  for (const list of places.values()) {
    for (const corner of list) {
      const own = Math.floor(corner / 9) * 3;
      let x = face[own],
        y = face[own + 1],
        z = face[own + 2];
      if (list.length <= 64) {
        const [fx, fy, fz] = [x, y, z];
        x = y = z = 0;
        for (const other of list) {
          const f = Math.floor(other / 9) * 3;
          if (face[f] * fx + face[f + 1] * fy + face[f + 2] * fz > 0.75) ((x += face[f]), (y += face[f + 1]), (z += face[f + 2]));
        }
      }
      const l = Math.hypot(x, y, z) || 1;
      normals[corner] = x / l;
      normals[corner + 1] = y / l;
      normals[corner + 2] = z / l;
    }
  }
  return normals;
}

function readObj(bytes) {
  const at = [],
    points = [];
  for (const line of new TextDecoder().decode(bytes).split('\n')) {
    const part = line.trim().split(/\s+/);
    if (part[0] === 'v') at.push(part.slice(1, 4).map(Number));
    else if (part[0] === 'f') {
      const corners = part.slice(1).map(p => {
        const n = parseInt(p, 10);
        return at[n < 0 ? at.length + n : n - 1];
      });
      for (let i = 1; i + 1 < corners.length; i++) points.push(...corners[0], ...corners[i], ...corners[i + 1]);
      if (points.length > MOST * 9 + 9) break;
    }
  }
  return { points };
}

function readStl(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const count = bytes.length >= 84 ? view.getUint32(80, true) : -1;
  let points;
  if (bytes.length === 84 + count * 50) {
    if (count > MOST) return { points: { length: count * 9 } };
    points = new Float32Array(count * 9);
    for (let t = 0; t < count; t++)
      for (let k = 0; k < 9; k++) points[t * 9 + k] = view.getFloat32(84 + t * 50 + 12 + k * 4, true);
  } else {
    points = Float32Array.from(
      [...new TextDecoder().decode(bytes).matchAll(/vertex\s+(\S+)\s+(\S+)\s+(\S+)/g)].flatMap(m => [+m[1], +m[2], +m[3]]),
    );
    points = points.subarray(0, points.length - (points.length % 9));
  }
  /* STL files are made for 3D printing, where z is up */
  for (let i = 0; i < points.length; i += 3) [points[i + 1], points[i + 2]] = [points[i + 2], -points[i + 1]];
  return { points };
}

const multiply = (a, b) => {
  const out = new Array(16).fill(0);
  for (let c = 0; c < 4; c++)
    for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) out[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k];
  return out;
};
function nodeMatrix({ matrix, translation: t = [0, 0, 0], rotation: [x, y, z, w] = [0, 0, 0, 1], scale: s = [1, 1, 1] }) {
  if (matrix) return matrix;
  return [
    (1 - 2 * (y * y + z * z)) * s[0],
    2 * (x * y + z * w) * s[0],
    2 * (x * z - y * w) * s[0],
    0,
    2 * (x * y - z * w) * s[1],
    (1 - 2 * (x * x + z * z)) * s[1],
    2 * (y * z + x * w) * s[1],
    0,
    2 * (x * z + y * w) * s[2],
    2 * (y * z - x * w) * s[2],
    (1 - 2 * (x * x + y * y)) * s[2],
    0,
    t[0],
    t[1],
    t[2],
    1,
  ];
}
function readGlb(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (view.getUint32(0, true) !== 0x46546c67) throw new Error('not a GLB file');
  let json, body;
  for (let i = 12; i + 8 <= bytes.length;) {
    const size = view.getUint32(i, true),
      type = view.getUint32(i + 4, true),
      part = bytes.subarray(i + 8, i + 8 + size);
    if (type === 0x4e4f534a) json = JSON.parse(new TextDecoder().decode(part));
    else if (type === 0x004e4942) body ??= part;
    i += 8 + size;
  }
  const packed = (json.extensionsRequired ?? []).filter(e => /draco|meshopt|quantization/i.test(e));
  if (packed.length) throw problem('This GLB file is compressed. Export it again without compression.');
  const data = new DataView(body.buffer, body.byteOffset, body.byteLength);
  const numbers = (index, width) => {
    const a = json.accessors[index],
      v = json.bufferViews[a.bufferView],
      [size, get] = { 5126: [4, 'getFloat32'], 5125: [4, 'getUint32'], 5123: [2, 'getUint16'], 5121: [1, 'getUint8'] }[
        a.componentType
      ],
      start = (v.byteOffset ?? 0) + (a.byteOffset ?? 0),
      step = v.byteStride ?? size * width;
    if (a.count > MOST * 3) throw problem('This 3D model is too detailed.');
    const out = new Float64Array(a.count * width);
    for (let i = 0; i < a.count; i++)
      for (let k = 0; k < width; k++) out[i * width + k] = data[get](start + i * step + k * size, true);
    return out;
  };
  const points = [],
    colors = [];
  const visit = (index, parent, depth) => {
    if (depth > 60) throw new Error('too deep');
    const node = json.nodes[index],
      m = multiply(parent, nodeMatrix(node));
    for (const p of node.mesh === undefined ? [] : json.meshes[node.mesh].primitives) {
      if ((p.mode ?? 4) !== 4) continue;
      const at = numbers(p.attributes.POSITION, 3),
        order = p.indices === undefined ? null : numbers(p.indices, 1),
        base = json.materials?.[p.material]?.pbrMetallicRoughness?.baseColorFactor ?? [0.8, 0.8, 0.8],
        color = base.slice(0, 3).map(c => Math.round(255 * Math.pow(c, 1 / 2.2))),
        total = Math.floor((order ? order.length : at.length / 3) / 3) * 3;
      for (let i = 0; i < total; i++) {
        const j = (order ? order[i] : i) * 3,
          x = at[j],
          y = at[j + 1],
          z = at[j + 2];
        points.push(
          m[0] * x + m[4] * y + m[8] * z + m[12],
          m[1] * x + m[5] * y + m[9] * z + m[13],
          m[2] * x + m[6] * y + m[10] * z + m[14],
        );
        if (i % 3 === 0) colors.push(...color);
      }
      if (colors.length > MOST * 3) throw problem('This 3D model is too detailed.');
    }
    for (const child of node.children ?? []) visit(child, m, depth + 1);
  };
  const same = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  for (const root of json.scenes?.[json.scene ?? 0]?.nodes ?? json.nodes.map((_, i) => i)) visit(root, same, 0);
  return { points, colors: Uint8Array.from(colors) };
}

/* ---- two models that are always there, so there is something to try ---- */
function lathe(profile, paint, turns = 40) {
  const points = [],
    colors = [];
  const at = ([r, y], j) => [r * Math.cos((j / turns) * Math.PI * 2), y, r * Math.sin((j / turns) * Math.PI * 2)];
  for (let i = 0; i + 1 < profile.length; i++)
    for (let j = 0; j < turns; j++) {
      const a = at(profile[i], j),
        b = at(profile[i + 1], j),
        c = at(profile[i + 1], j + 1),
        d = at(profile[i], j + 1);
      points.push(...a, ...b, ...c, ...a, ...c, ...d);
      const color = paint(i, j);
      colors.push(...color, ...color);
    }
  return { points, colors };
}
/** Puts 3D parts together as one model. Each part has a place, three sizes and a color. */
export function assembled(parts, colorOf) {
  const points = [],
    colors = [];
  for (const { type, at, size, turn, color } of parts) {
    const solid = solidModel(type),
      sides = extent(solid).sides,
      [c, s] = [Math.cos(turn), Math.sin(turn)];
    for (let i = 0; i < solid.points.length; i += 3) {
      /* the script has z up, and the painter has y up */
      const [x, y, z] = [0, 2, 1].map((k, n) => (solid.points[i + n] / sides[n]) * size[k]);
      points.push(at[0] + x * c + z * s, at[2] + y, -at[1] - x * s + z * c);
      if (i % 9 === 0) colors.push(...colorOf(color));
    }
  }
  return finish({ points, colors: Uint8Array.from(colors) });
}
function donut() {
  const profile = Array.from({ length: 25 }, (_, i) => [
    1 + 0.45 * Math.cos((i / 24) * Math.PI * 2),
    0.45 * Math.sin((i / 24) * Math.PI * 2),
  ]);
  const { points, colors } = lathe(profile, i => (i > 0 && i < 11 ? [240, 110, 160] : [214, 160, 92]), 48);
  return finish({ points, colors: Uint8Array.from(colors) });
}
function rocket() {
  const profile = [
    [0, 1.7],
    [0.13, 1.5],
    [0.25, 1.25],
    [0.34, 0.95],
    [0.38, 0.6],
    [0.38, 0.1],
    [0.36, -0.4],
    [0.3, -0.85],
    [0.22, -0.85],
    [0.28, -1.1],
    [0, -1.05],
  ];
  const { points, colors } = lathe(profile, i => (i < 3 ? [228, 60, 70] : i < 7 ? [232, 234, 240] : [110, 114, 126]));
  for (let k = 0; k < 4; k++) {
    const a = (k * Math.PI) / 2 + Math.PI / 4,
      c = Math.cos(a),
      s = Math.sin(a),
      t = 0.035;
    const put = (r, y, side) => [r * c - s * t * side, y, r * s + c * t * side];
    const shape = [
      [0.3, -0.25],
      [0.78, -0.95],
      [0.78, -1.25],
      [0.28, -0.85],
    ];
    for (const side of [1, -1])
      for (const [p, q, r] of [
        [0, 1, 2],
        [0, 2, 3],
      ])
        points.push(...put(...shape[p], side), ...put(...shape[q], side), ...put(...shape[r], side));
    shape.forEach((p, i) => {
      const q = shape[(i + 1) % 4];
      points.push(...put(...p, 1), ...put(...q, 1), ...put(...q, -1), ...put(...p, 1), ...put(...q, -1), ...put(...p, -1));
    });
    for (let i = 0; i < 12; i++) colors.push(228, 60, 70);
  }
  return finish({ points, colors: Uint8Array.from(colors) });
}
const MAKERS = { donut, rocket },
  made = {};
export const BUILT_IN_MODELS = Object.keys(MAKERS);
export const builtInModel = name => (made[name] ??= MAKERS[name]());
/** A cube, sphere, cylinder, cone or pyramid as a model. */
export const solidModel = type => (SOLIDS.includes(type) ? (made[type] ??= finish({ points: solidPoints(type) })) : null);

const measured = new WeakMap();
/** How large a model is: its longest side, and its height. */
export function extent(model) {
  if (!measured.has(model)) {
    const low = [Infinity, Infinity, Infinity],
      high = [-Infinity, -Infinity, -Infinity];
    model.points.forEach((v, i) => {
      if (v < low[i % 3]) low[i % 3] = v;
      if (v > high[i % 3]) high[i % 3] = v;
    });
    const sides = high.map((v, k) => v - low[k]);
    measured.set(model, { longest: Math.max(...sides), tall: sides[1], sides });
  }
  return measured.get(model);
}

/**
 * Draws a model into pixels, with a depth for each one, so parts can overlap in any way.
 * Returns RGBA data for a square of size by size. The model fills 1 / 1.1 of it.
 */
export function paintModel(model, size, yaw, tilt, rgb, { light = LIGHT, finish = 0 } = {}) {
  const { points, normals, colors, clear, finishes } = model,
    pixels = new Uint8ClampedArray(size * size * 4),
    depth = new Float32Array(size * size),
    turn = turner(yaw, tilt),
    scale = (size / 1.1) * 0.47,
    half = size / 2,
    X = [0, 0, 0],
    Y = [0, 0, 0],
    D = [0, 0, 0],
    S = [0, 0, 0],
    M = [0, 0, 0],
    /* halfway between the light and the viewer: a shiny thing is brightest where it faces this way */
    half2 = [light[0], light[1], light[2] + 1],
    long = Math.hypot(...half2) || 1;
  /* paints one triangle. "solid" is how much it covers what is behind it, from 0 to 1 */
  const paint = (i, solid) => {
    const t = i / 3;
    for (let c = 0; c < 3; c++) {
      const p = turn([points[i + c * 3], points[i + c * 3 + 1], points[i + c * 3 + 2]]),
        k = DISTANCE / (DISTANCE - p[2]);
      X[c] = half + p[0] * k * scale;
      Y[c] = half - p[1] * k * scale;
      D[c] = k;
    }
    const area = (X[1] - X[0]) * (Y[2] - Y[0]) - (X[2] - X[0]) * (Y[1] - Y[0]);
    if (!area) return;
    const away = area > 0 ? -1 : 1; // on screen y goes down, so a face toward the viewer has a negative area
    const look = finishes ? finishes[i / 9] : finish;
    for (let c = 0; c < 3; c++) {
      const n = turn([normals[i + c * 3], normals[i + c * 3 + 1], normals[i + c * 3 + 2]]);
      S[c] = look === 2 ? 1 : 0.32 + 0.68 * Math.max(0, away * (n[0] * light[0] + n[1] * light[1] + n[2] * light[2]));
      if (look === 1) M[c] = (away * (n[0] * half2[0] + n[1] * half2[1] + n[2] * half2[2])) / long;
    }
    const r = rgb ? rgb[0] : colors ? colors[t] : 210,
      g = rgb ? rgb[1] : colors ? colors[t + 1] : 210,
      b = rgb ? rgb[2] : colors ? colors[t + 2] : 210;
    const x0 = Math.max(0, Math.floor(Math.min(...X))),
      x1 = Math.min(size - 1, Math.ceil(Math.max(...X))),
      y0 = Math.max(0, Math.floor(Math.min(...Y))),
      y1 = Math.min(size - 1, Math.ceil(Math.max(...Y)));
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) {
        const px = x + 0.5,
          py = y + 0.5,
          u = ((X[1] - px) * (Y[2] - py) - (X[2] - px) * (Y[1] - py)) / area,
          v = ((X[2] - px) * (Y[0] - py) - (X[0] - px) * (Y[2] - py)) / area,
          w = 1 - u - v;
        if (u < -1e-6 || v < -1e-6 || w < -1e-6) continue;
        const z = u * D[0] + v * D[1] + w * D[2],
          at = y * size + x;
        if (z <= depth[at]) continue;
        const s = u * S[0] + v * S[1] + w * S[2],
          glint = look === 1 ? 235 * Math.max(0, u * M[0] + v * M[1] + w * M[2]) ** 48 : 0;
        if (solid < 1) {
          const o = at * 4,
            under = (pixels[o + 3] / 255) * (1 - solid),
            all = solid + under;
          pixels[o] = ((r * s + glint) * solid + pixels[o] * under) / all;
          pixels[o + 1] = ((g * s + glint) * solid + pixels[o + 1] * under) / all;
          pixels[o + 2] = ((b * s + glint) * solid + pixels[o + 2] * under) / all;
          pixels[o + 3] = all * 255;
          continue;
        }
        depth[at] = z;
        pixels[at * 4] = r * s + glint;
        pixels[at * 4 + 1] = g * s + glint;
        pixels[at * 4 + 2] = b * s + glint;
        pixels[at * 4 + 3] = 255;
      }
  };
  const later = [];
  for (let i = 0; i < points.length; i += 9) {
    const solid = clear ? clear[i / 9] : 1;
    if (solid >= 1) paint(i, 1);
    else if (solid > 0) later.push(i);
  }
  /* see-through triangles come last, from the farthest to the nearest */
  const near = i => [0, 3, 6].reduce((sum, c) => sum + turn([points[i + c], points[i + c + 1], points[i + c + 2]])[2], 0);
  for (const [, i] of later.map(i => [near(i), i]).sort((p, q) => p[0] - q[0])) paint(i, clear[i / 9]);
  /* so that labels can tell whether something is in front of them */
  return Object.assign(pixels, { depth });
}
