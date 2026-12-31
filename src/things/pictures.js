/* Icons, and pictures from files. */
import { ICONS, ICON_COLORS } from '../data/icons.js';
import { near } from '../engine/tools.js';

function setIcon(o, name) {
  const key = name.trim().toLowerCase();
  if (!Object.hasOwn(ICONS, key))
    throw new Error(
      `There is no icon called "${name}".${near(key, Object.keys(ICONS)) || ` Use ${Object.keys(ICONS).join(', ')}.`}`,
    );
  o.name = key;
}
function setPicture(stage, o, name) {
  const picture = stage.pictures?.get(name.toLowerCase());
  if (stage.pictures && !picture)
    throw new Error(
      `There is no image called "${name}".${near(name.toLowerCase(), stage.pictures.keys()) || ' Add the file first.'}`,
    );
  o.name = name;
  o.picture = picture;
  o.ratio = picture ? (picture.naturalWidth || picture.width) / (picture.naturalHeight || picture.height) || 1 : 4 / 3;
}

export const icon = {
  ink: 'next',
  spins: 1,
  rotates: true,
  size: () => [260, 260],
  make(o, row) {
    const w = row.T[row.i++];
    if (!w?.q?.trim()) row.die('An icon needs a name in quotes, like: icon i "sun"');
    setIcon(o, w.q);
    if (ICON_COLORS[o.name]) o.color = ICON_COLORS[o.name];
  },
  turn(o, w) {
    if (w?.q === undefined) return false;
    setIcon(o, w.q);
    return true;
  },
  pen:
    ({ g, drawIcon, change }) =>
    (o, { p, part, al, col }) => {
      g.translate(o.x, o.y);
      change(o, p, (q, k) => {
        g.rotate(o.yaw);
        drawIcon(q.name, o.w, al * k, col, part);
      });
    },
};

export const image = {
  glow: false,
  spins: 1,
  rotates: true,
  size: o => (o.ratio >= 1 ? [520, 520 / o.ratio] : [440 * o.ratio, 440]),
  make(o, row) {
    const w = row.T[row.i++];
    if (!w?.q?.trim()) row.die('An image needs a file name in quotes, like: image p "photo.png"');
    setPicture(row.stage, o, w.q.trim());
  },
  turn(o, w, row) {
    if (w?.q === undefined) return false;
    setPicture(row.stage, o, w.q.trim());
    row.resize(o);
    return true;
  },
  pen:
    ({ g, drawPicture, change }) =>
    (o, { p, part, al }) => {
      g.translate(o.x, o.y);
      change(o, p, (q, k) => {
        g.rotate(o.yaw);
        drawPicture(q, o.w, o.h, al * k * part);
      });
    },
};
