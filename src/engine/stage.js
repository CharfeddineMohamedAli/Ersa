/* The stage: its size, its colors, the files that a script can use, and the pen that draws on it. */
import { FORMATS, LOOKS } from '../data/looks.js';
import { lerp, rgb } from './tools.js';

export const font = s => `600 ${s}px Archivo, Helvetica, Arial, "Liberation Sans", sans-serif`;

const byName = files => files && new Map(Object.entries(files).map(([name, file]) => [name.toLowerCase(), file]));

export function stageOf(canvas, options) {
  const g = canvas.getContext('2d');
  const stage = {
    g,
    F: FORMATS.wide,
    W: FORMATS.wide.w,
    H: FORMATS.wide.h,
    /* how much the shapes shrink, when that solves layout problems */
    K: 1,
    captions: options.captions ?? true,
    /* whether the script that is being read has captions */
    caps: false,
    /* the colors of the film that is being read or drawn */
    skin: LOOKS.dark,
    /* files by name, without case, because phones like to change it */
    pictures: null,
    models: null,
    data: null,
    makeCanvas:
      options.createCanvas ??
      ((w, h) =>
        globalThis.document
          ? Object.assign(document.createElement('canvas'), { width: w, height: h })
          : new OffscreenCanvas(w, h)),
    /* the canvas for videos draws a glow in full, even when the thing itself is see-through */
    fadeGlow: !!options.createCanvas,
    Path: options.Path2D ?? globalThis.Path2D,
  };
  const setFormat = name => {
      if (!Object.hasOwn(FORMATS, name)) throw new Error(`Unknown format "${name}". Use ${Object.keys(FORMATS).join(', ')}.`);
      const F = FORMATS[name];
      Object.assign(stage, { F, W: F.w, H: F.h });
    },
    setCaptions = on => void (stage.captions = !!on),
    setImages = images => void (stage.pictures = byName(images)),
    setModels = files => void (stage.models = byName(files)),
    setData = files => void (stage.data = files);
  if (options.data) setData(options.data);
  if (options.models) setModels(options.models);
  if (options.images) setImages(options.images);
  if (options.format) setFormat(options.format);

  const fitText = (t, x, y, size, max) => {
    g.font = font(size);
    const w = g.measureText(t).width;
    if (w > max) g.font = font((size * max) / w);
    g.fillText(t, x, y);
  };
  const MID = () => (stage.caps ? stage.F.capMid : stage.F.mid);
  const FLOOR = () => (stage.caps ? stage.F.capFloor : stage.F.floor);
  const EDGE = () => (stage.caps ? stage.F.capFloor + 20 : stage.H);
  const CAP = () => {
    g.font = '500 50px Archivo, Helvetica, Arial, "Liberation Sans", sans-serif';
  };
  function wrap(text) {
    CAP();
    const out = [''];
    for (const w of text.split(/\s+/)) {
      const q = (out.at(-1) + ' ' + w).trim();
      if (g.measureText(q).width <= stage.W - 160) out[out.length - 1] = q;
      else out.push(w);
    }
    return out;
  }
  function caption(text) {
    const L = wrap(text);
    CAP();
    g.globalAlpha = 1;
    g.fillStyle = stage.skin.colors.ink;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    L.forEach((q, i) => g.fillText(q, stage.W / 2, stage.F.capY + (i - (L.length - 1) / 2) * 56));
  }
  const mix = (a, b, p) => {
    const x = rgb(stage.skin.colors[a]),
      y = rgb(stage.skin.colors[b]);
    return `rgb(${x.map((v, i) => Math.round(lerp(v, y[i], p)))})`;
  };
  function stroke(pts, part) {
    let len = 0;
    g.beginPath();
    pts.forEach((p, i) => {
      i ? g.lineTo(...p) : g.moveTo(...p);
      if (i) len += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]);
    });
    if (part < 1) g.setLineDash([len * part, len + 9]);
    g.stroke();
    g.setLineDash([]);
  }
  function background(y = 0, h = stage.H) {
    const [middle, edge] = stage.skin.back;
    if (edge) {
      const fill = g.createRadialGradient(
        stage.W / 2,
        stage.H * 0.42,
        0,
        stage.W / 2,
        stage.H * 0.42,
        Math.hypot(stage.W, stage.H) * 0.6,
      );
      fill.addColorStop(0, middle);
      fill.addColorStop(1, edge);
      g.fillStyle = fill;
    } else g.fillStyle = middle;
    g.fillRect(0, y, stage.W, h);
    if (!stage.skin.squares) return;
    g.strokeStyle = stage.skin.squares;
    g.lineWidth = 2;
    g.beginPath();
    for (let x = 50; x < stage.W; x += 50) (g.moveTo(x, y), g.lineTo(x, y + h));
    for (let q = Math.ceil((y + 1) / 50) * 50; q < y + h; q += 50) (g.moveTo(0, q), g.lineTo(stage.W, q));
    g.stroke();
  }

  return Object.assign(stage, {
    setFormat,
    setCaptions,
    setImages,
    setModels,
    setData,
    fitText,
    MID,
    FLOOR,
    EDGE,
    CAP,
    wrap,
    caption,
    mix,
    stroke,
    background,
  });
}
