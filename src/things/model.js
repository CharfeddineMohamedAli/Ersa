/* 3D models, from files or built in. */
import { BUILT_IN_MODELS } from '../engine/models.js';
import { near } from '../engine/tools.js';
import { CORNER, FINISHES } from '../engine/view3d.js';
import { finishFrom, standFrom } from './reading.js';

function setModel(stage, o, name) {
  const key = name.toLowerCase(),
    ready = BUILT_IN_MODELS.includes(key);
  if (!ready && !/\.(glb|stl|obj)$/.test(key))
    throw new Error(
      `"${name}" isn't a 3D model. Use a GLB, STL or OBJ file, or one of: ${BUILT_IN_MODELS.join(', ')}.${near(key, BUILT_IN_MODELS)}`,
    );
  if (!ready && stage.models && !stage.models.has(key))
    throw new Error(`There is no 3D model called "${name}".${near(key, stage.models.keys()) || ' Add the file first.'}`);
  o.name = name;
  o.model = ready ? key : stage.models?.get(key);
}

export const model = {
  glow: false,
  spins: 1,
  rotates: true,
  size: () => [420, 420],
  make(o, row) {
    const w = row.T[row.i++];
    if (!w?.q?.trim()) row.die('A model needs a name in quotes, like: model m "car.glb"');
    setModel(row.stage, o, w.q.trim());
  },
  word: (o, w, row) => finishFrom(o, w, row) || standFrom(o, w, row),
  turn(o, w, row) {
    if (w?.q === undefined) return false;
    setModel(row.stage, o, w.q.trim());
    return true;
  },
  pen:
    ({ g, drawModel, change }) =>
    (o, { p, part, al, col, scale, sharp }) => {
      g.translate(o.x, o.y);
      change(o, p, (q, k) =>
        drawModel(
          q,
          o.h,
          o.yaw + CORNER.yaw,
          o.tilt,
          q.painted ? col.match(/\d+/g).map(Number) : null,
          al * k,
          part,
          scale,
          2000 * sharp,
          { light: o.lamp, finish: FINISHES[q.finish] ?? 0 },
        ),
      );
    },
};
