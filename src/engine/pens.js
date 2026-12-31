/* The pens that several things draw with: icons, pictures, 3D models and lists of corners. */
import { ICONS } from '../data/icons.js';
import { builtInModel, paintModel } from './models.js';
import { inner } from './places.js';

/** Keeps what is drawn next inside the graph or plane, with some room around it. */
export function clipTo(g, host, room = 0) {
  const d = host.type === 'graph' ? inner(host, host.numbers) : host;
  g.beginPath();
  g.rect(d.x - d.w / 2 - room, d.y - d.h / 2 - room, d.w + room * 2, d.h + room * 2);
  g.clip();
}

export function pensOf(stage) {
  const { g, fitText } = stage,
    icons = new Map(),
    /* a model is painted into its own small canvas, and painted again only when something about it changes */
    paintings = new Map();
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
  function drawModel(q, size, yaw, tilt, rgb, al, part, scale, most, look) {
    if (!q.model) return drawPicture({ name: q.name }, size, size, al);
    const side = Math.max(16, Math.min(most, Math.round((size * 1.1 * scale * 2) / 8) * 8)),
      key = [q.name, side, yaw.toFixed(4), tilt.toFixed(4), rgb, look.finish, look.light.map(v => v.toFixed(3))].join();
    let kept = paintings.get(q.id);
    if (kept?.key !== key || kept.model !== q.model) {
      const mesh = typeof q.model === 'string' ? builtInModel(q.model) : q.model;
      if (kept?.canvas.width !== side) kept = { canvas: stage.makeCanvas(side, side) };
      const c = kept.canvas.getContext('2d'),
        image = c.createImageData(side, side);
      image.data.set(paintModel(mesh, side, yaw, tilt, rgb, look));
      c.putImageData(image, 0, 0);
      paintings.set(q.id, Object.assign(kept, { key, model: q.model }));
    }
    const s = size * 1.1;
    g.save();
    /* drawing a model reveals it from the ground up */
    if (part < 1) {
      g.beginPath();
      g.rect(-s / 2, s / 2 - s * part, s, s * part);
      g.clip();
    }
    g.globalAlpha = al;
    g.imageSmoothingQuality = 'high';
    g.drawImage(kept.canvas, -s / 2, -s / 2, s, s);
    g.restore();
  }

  /* gets a line through some points ready, to fill it or draw it */
  const shape = points => {
    g.beginPath();
    points.forEach((q, i) => (i ? g.lineTo(...q) : g.moveTo(...q)));
  };
  /* draws a thing as it is, or fades from what it was to what it will be when that is something else */
  const change = ({ a, b }, p, draw) => {
    const same = a.type === b.type && a.name === b.name && a.kind === b.kind && a.parts?.length === b.parts?.length;
    for (const [q, k] of same
      ? [[b, 1]]
      : [
          [a, 1 - p],
          [b, p],
        ]) {
      if (k <= 0) continue;
      g.save();
      draw(q, k);
      g.restore();
    }
  };
  return { drawIcon, drawPicture, drawModel, shape, change };
}
