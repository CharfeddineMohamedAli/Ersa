import assert from 'node:assert/strict';
import { test } from 'node:test';
import { check, readModel } from '../src/index.js';
import { BUILT_IN_MODELS, builtInModel, paintModel } from '../src/engine/models.js';

const text = t => new TextEncoder().encode(t);
const messages = (script, options) => check(script, options).problems.map(p => `${p.line}: ${p.message}`);

/* a GLB file with one red triangle, moved and scaled by its node */
export function smallGlb(extra = {}) {
  const body = new Uint8Array(44);
  new Float32Array(body.buffer, 0, 9).set([0, 0, 0, 1, 0, 0, 0, 1, 0]);
  new Uint16Array(body.buffer, 36, 3).set([0, 1, 2]);
  let json = JSON.stringify({
    asset: { version: '2.0' },
    scenes: [{ nodes: [0] }],
    nodes: [{ mesh: 0, translation: [5, 5, 5], scale: [2, 4, 2] }],
    meshes: [{ primitives: [{ attributes: { POSITION: 0 }, indices: 1, material: 0 }] }],
    materials: [{ pbrMetallicRoughness: { baseColorFactor: [1, 0, 0, 1] } }],
    accessors: [
      { bufferView: 0, componentType: 5126, count: 3, type: 'VEC3' },
      { bufferView: 1, componentType: 5123, count: 3, type: 'SCALAR' },
    ],
    bufferViews: [
      { buffer: 0, byteOffset: 0, byteLength: 36 },
      { buffer: 0, byteOffset: 36, byteLength: 6 },
    ],
    buffers: [{ byteLength: 44 }],
    ...extra,
  });
  while (json.length % 4) json += ' ';
  const out = new Uint8Array(12 + 8 + json.length + 8 + body.length),
    view = new DataView(out.buffer);
  [0x46546c67, 2, out.length, json.length, 0x4e4f534a].forEach((v, i) => view.setUint32(i * 4, v, true));
  out.set(text(json), 20);
  view.setUint32(20 + json.length, body.length, true);
  view.setUint32(24 + json.length, 0x004e4942, true);
  out.set(body, 28 + json.length);
  return out;
}

test('reads OBJ files, with square faces and negative numbers', () => {
  const model = readModel('a.obj', text('v 0 0 0\nv 1 0 0\nv 1 1 0\nv 0 1 0\nf 1/1/1 2/2/2 3/3/3 4/4/4\nf -4 -3 -2\n'));
  assert.equal(model.points.length / 9, 3);
});

test('reads both kinds of STL file', () => {
  const words =
    'solid a\nfacet normal 0 0 1\nouter loop\nvertex 0 0 0\nvertex 1 0 0\nvertex 0 0 5\nendloop\nendfacet\nendsolid a';
  const ascii = readModel('a.stl', text(words));
  const bytes = new Uint8Array(134),
    view = new DataView(bytes.buffer);
  view.setUint32(80, 1, true);
  [0, 0, 0, 1, 0, 0, 0, 0, 5].forEach((v, i) => view.setFloat32(96 + i * 4, v, true));
  const binary = readModel('A.STL', bytes);
  assert.deepEqual(ascii.points, binary.points);
  assert.ok(ascii.points[7] > ascii.points[1], 'z in the file points up on screen');
});

test('reads GLB files, with places, sizes and colors', () => {
  const model = readModel('a.glb', smallGlb());
  assert.deepEqual([...model.colors], [255, 0, 0]);
  const size = k => Math.max(...[0, 3, 6].map(i => model.points[i + k])) - Math.min(...[0, 3, 6].map(i => model.points[i + k]));
  assert.ok(Math.abs(size(1) / size(0) - 2) < 1e-4);
});

test('explains files it cannot read', () => {
  assert.throws(() => readModel('a.fbx', text('x')), /GLB, STL or OBJ/);
  assert.throws(() => readModel('a.glb', text('not a model at all')), /damaged/);
  assert.throws(() => readModel('a.obj', text('v 0 0 0')), /no surfaces/);
  assert.throws(() => readModel('a.glb', smallGlb({ extensionsRequired: ['KHR_draco_mesh_compression'] })), /compressed/);
});

test('paints models in front of what is behind them', () => {
  /* a near red-ish square drawn first, and a far one drawn second */
  const quad = (s, z) => [-s, -s, z, s, -s, z, s, s, z, -s, -s, z, s, s, z, -s, s, z];
  const points = Float32Array.from([...quad(0.4, 0.5), ...quad(0.6, -0.5)]);
  const normals = points.map((_, i) => (i % 3 === 2 ? 1 : 0));
  const pixels = paintModel(
    { points, normals, colors: Uint8Array.from([255, 0, 0, 255, 0, 0, 0, 0, 255, 0, 0, 255]) },
    64,
    0,
    0,
    null,
  );
  const middle = (32 * 64 + 32) * 4;
  assert.ok(pixels[middle] > 100 && pixels[middle + 2] === 0);
  assert.equal(pixels[3], 0);
});

test('built-in models are complete', () => {
  for (const name of BUILT_IN_MODELS) {
    const { points, normals, colors } = builtInModel(name);
    assert.equal(points.length, normals.length);
    assert.equal(colors.length, points.length / 3);
  }
});

test('checks camera moves', () => {
  const start = 'circle c\ncube k\ndraw c and k\n';
  assert.deepEqual(
    messages(
      `${start}zoom in on c\npan to k\nzoom in on c and k 1.5\nzoom out\nview k from top\nview all from corner\norbit\norbit k 0.5`,
    ),
    [],
  );
  assert.match(messages(`${start}pan to c`)[0], /Zoom in first/);
  assert.match(messages(`${start}view c from top`)[0], /is flat/);
  assert.match(messages(`${start}view k from topp`)[0], /End with a view/);
  assert.match(messages(`${start}zoom in on c 90`)[0], /1\.1 to 20/);
  assert.match(messages(`${start}text t "hi" at top left\nzoom in on k 5\nshow t`)[0], /Zoom out first/);
  assert.match(messages('circle c\ndraw c\norbit')[0], /nothing 3D/);
});

test('zoom and pan always fit what they look at', async () => {
  const { createEngine } = await import('../src/engine/engine.js');
  const canvas = {
    getContext: () =>
      new Proxy({}, { get: (o, k) => (k === 'measureText' ? t => ({ width: t.length * 30 }) : (o[k] ?? (() => {}))) }),
  };
  const film = createEngine(canvas).compile('circle c, size 0.3\ngraph g "x^2"\ndraw c and g\nzoom in on c\npan to g\nzoom out');
  const [, close, pan, out] = film.steps;
  const g = pan.b.get('g');
  assert.ok(close.camB.z > 3);
  assert.ok(g.w * pan.camB.z < 1600 && g.h * pan.camB.z < 900);
  assert.equal(out.camB.z, 1);
});

test('checks model names', () => {
  assert.deepEqual(messages('model m "car.glb"\nmodel r "rocket"\ndraw m and r'), []);
  assert.match(messages('model m "car.glb"', { models: {} })[0], /no 3D model called/);
  assert.match(messages('model m "rockt"')[0], /Did you mean "rocket"/);
});
