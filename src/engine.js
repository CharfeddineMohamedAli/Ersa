import { typesetter } from './equation.js';
import { formula } from './formula.js';
import { ICON_COLORS, ICONS } from './icons.js';
import { EASES, unroll } from './motion.js';
import { natural } from './natural.js';
import { through } from './data.js';
import { codeSize, cornersFrom, evenly, extras, middleOf, numbersFrom, partsFrom, setCode, setField } from './extras.js';
import { assembled, BUILT_IN_MODELS, builtInModel, extent, paintModel, solidModel } from './models.js';
import { drawSolid, SOLIDS } from './solids.js';
import { inner, ON_GRAPH, plotter, times } from './plots.js';
import { CORNER, DISTANCE, FINISHES, LAMPS, LIGHT, VIEWS, turner } from './space.js';
import { axes, builder, project, toUnit, turning, unitOf } from './world.js';
import { simulate, WORLDS, worlds } from './simulate.js';
import { COL, FORMATS, LOOKS, RESERVED, SHAPES, TYPES, VERBS } from './words.js';

/**
 * The engine reads a script, lays out every scene, checks it and draws it.
 *
 * compile(script) returns a "film": { steps, cues, total, probs }.
 *   Each step holds the scene before (a) and after (b); render() blends between them,
 *   so any moment can be drawn directly, in any order.
 * setImages({ name: picture }) gives the pictures that image lines can use. Until it is called,
 *   any name is accepted and drawn as an empty frame, so scripts can be checked without the files.
 * setModels({ name: model }) does the same for 3D models, which come from readModel().
 * render(film, time, { width, hold }) draws one moment.
 *   width sets the canvas width in pixels. hold keeps one caption on screen.
 */
export function createEngine(canvas, options = {}) {
  const g = canvas.getContext('2d');
  let F = FORMATS.wide,
    W = F.w,
    H = F.h,
    K = 1,
    captions = options.captions ?? true;

  function setFormat(name) {
    if (!Object.hasOwn(FORMATS, name)) throw new Error(`Unknown format "${name}". Use ${Object.keys(FORMATS).join(', ')}.`);
    F = FORMATS[name];
    W = F.w;
    H = F.h;
  }
  function setCaptions(on) {
    captions = !!on;
  }
  /* names are matched without case, because phones like to change it */
  let pictures = null;
  function setImages(images) {
    pictures = images && new Map(Object.entries(images).map(([name, picture]) => [name.toLowerCase(), picture]));
  }
  /* the colors of the film that is being read or drawn */
  let skin = LOOKS.dark;
  let data = null;
  /* the text of data files, by name */
  function setData(files) {
    data = files;
  }
  if (options.data) setData(options.data);
  let models = null;
  function setModels(files) {
    models = files && new Map(Object.entries(files).map(([name, model]) => [name.toLowerCase(), model]));
  }
  if (options.models) setModels(options.models);
  const makeCanvas =
    options.createCanvas ??
    ((w, h) =>
      globalThis.document ? Object.assign(document.createElement('canvas'), { width: w, height: h }) : new OffscreenCanvas(w, h));
  const Path = options.Path2D ?? globalThis.Path2D;
  const icons = new Map();
  if (options.images) setImages(options.images);
  if (options.format) setFormat(options.format);

  /* ---- small helpers ---- */
  const lerp = (a, b, p) => a + (b - a) * p;
  const dist = (a, b) => {
    let d = [...Array(b.length + 1).keys()];
    for (let i = 1; i <= a.length; i++) {
      let q = [i];
      for (let j = 1; j <= b.length; j++) q[j] = Math.min(d[j] + 1, q[j - 1] + 1, d[j - 1] + (a[i - 1] !== b[j - 1]));
      d = q;
    }
    return d[b.length];
  };
  const near = (w, list) => {
    const s = [...list].map(x => [dist(w, x), x]).sort((a, b) => a[0] - b[0])[0];
    return s && s[0] <= 2 ? ` Did you mean "${s[1]}"?` : '';
  };
  const pretty = s => s.replace(/\^(\d)/g, (_, d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]);
  const font = s => `600 ${s}px Archivo, Helvetica, Arial, "Liberation Sans", sans-serif`;

  const { equation, morph, has, spot } = typesetter(g);

  function sample(o, s) {
    const f = formula(s),
      ys = [];
    for (let i = 0; i <= 200; i++) {
      const y = f(lerp(o.x0, o.x1, i / 200));
      if (Number.isFinite(y)) ys.push(y);
    }
    if (!ys.length) throw new Error('no values');
    o.fn = f;
    if (o.fixed) return;
    /* a curve that shoots off to infinity must not squash the rest */
    ys.sort((a, b) => a - b);
    const low = ys[Math.floor(ys.length * 0.05)],
      high = ys[Math.floor(ys.length * 0.95)],
      room = (high - low) * 1.5 || 1;
    o.y0 = Math.min(0, Math.max(ys[0], low - room));
    o.y1 = Math.max(0, Math.min(ys.at(-1), high + room));
    if (o.y1 - o.y0 < 0.01) o.y1 = o.y0 + 1;
  }
  /* a graph of data: a line through its points, or only the points */
  function setPoints(o, points, labels, dotted) {
    if (points.length < 2) throw new Error('A graph needs at least two rows with numbers.');
    const xs = points.map(q => q[0]),
      [x0, x1] = [xs.reduce((a, b) => Math.min(a, b)), xs.reduce((a, b) => Math.max(a, b))];
    if (x0 === x1) throw new Error('These rows all have the same x, so there is no line to draw.');
    o.fn = through(points);
    o.spots = dotted ? points : null;
    o.labels = labels;
    if (o.type === 'curve') return;
    const ys = points.map(q => q[1]),
      [low, high] = [ys.reduce((a, b) => Math.min(a, b)), ys.reduce((a, b) => Math.max(a, b))],
      room = (high - low) * 0.08 || Math.abs(high) * 0.1 || 1;
    Object.assign(o, { x0, x1, numbers: true });
    if (o.fixed) return;
    /* starts at zero, unless that would press the line flat */
    o.y0 = low >= 0 && low < high * 0.6 ? 0 : low - room;
    o.y1 = high <= 0 && high > low * 0.6 ? 0 : high + room;
  }
  function setTable(o, text) {
    const rows = text.split(';').map(q => q.split(',').map(w => pretty(w.trim())));
    if (rows.at(-1).length === 1 && !rows.at(-1)[0]) rows.pop();
    if (!rows.length || rows.length > 9 || rows[0].length > 6) throw new Error('A table can have up to 9 rows and 6 columns.');
    if (rows.some(q => q.length !== rows[0].length)) throw new Error('Give every row of the table the same number of columns.');
    o.rows = rows;
  }
  /* a path is written as two or three formulas of t, one for each direction */
  function setPath(o, text, size) {
    const parts = text.split(',');
    if (parts.length !== size)
      throw new Error(
        `This path needs ${size} formulas of t, like: "${size === 3 ? 'cos(t), sin(t), t / 4' : '2cos(t), 2sin(t)'}"`,
      );
    let f;
    try {
      f = parts.map(q => formula(q, ['t']));
    } catch {
      throw new Error(
        `Can't read the path "${text}". Use t, like: "${size === 3 ? 'cos(t), sin(t), t / 4' : '2cos(t), 2sin(t)'}"`,
      );
    }
    o.src = text;
    o.pos = t => f.map(q => q(t));
  }
  function setSurface(o, text) {
    try {
      o.fn = formula(text, ['x', 'y']);
    } catch {
      throw new Error(`Can't read the formula "${text}". Use x and y, like: surface f "x^2 - y^2" on w`);
    }
    o.src = text;
  }
  function setNumber(o, text) {
    if (!/^-?\d+(\.\d+)?$/.test(text ?? '')) throw new Error('Expected a number, like: turn n into 100');
    o.num = +text;
    o.dec = places(text);
    o.text = num(o.num, o.dec) + (o.unit ?? '');
  }

  /* ---- bars, number lines and dots ---- */
  const places = v => (String(v).split('.')[1] || '').length,
    num = (v, d) => (Math.abs(v) < 1e-9 ? 0 : v).toFixed(d).replace('-', '−');
  function setBars(o, text) {
    const L = text.split(',').map(q => q.trim().match(/^(.*\S)\s+(-?\d+(?:\.\d+)?)(%?)$/));
    if (L.some(m => !m)) throw new Error('Write each bar as a name and a number, like: "Mon 3, Tue 5"');
    fillBars(o, L);
  }
  /* each bar is [anything, name, number, unit] */
  function fillBars(o, L) {
    if (L.length < 2 || L.length > 8) throw new Error('Use 2 to 8 bars.');
    if (L.some(m => +m[2] < 0)) throw new Error("Bars can't show numbers below zero.");
    if (o.vals && o.vals.length !== L.length) throw new Error(`Keep the same number of bars (${o.vals.length}).`);
    o.names = L.map(m => m[1]);
    o.vals = L.map(m => +m[2]);
    o.unit = L.map(m => m[3]);
    o.dec = Math.max(...L.map(m => places(m[2])));
  }
  function setDots(o, T, i) {
    const a = +T[i++];
    let rows, cols;
    if (T[i] === 'by') {
      rows = a;
      cols = +T[i + 1];
      i += 2;
    } else {
      cols = Math.min(a, Math.ceil(Math.sqrt(a * 1.6)));
      rows = Math.ceil(a / cols);
    }
    const n = T[i - 2] === 'by' ? rows * cols : a;
    if (!(
      Number.isInteger(rows) &&
      Number.isInteger(cols) &&
      Number.isInteger(n) &&
      n >= 1 &&
      n <= 100 &&
      rows <= 20 &&
      cols <= 20
    ))
      throw new Error('Use 1 to 100 dots, like: 12 or 3 by 4');
    o.rows = rows;
    o.cols = cols;
    o.count = n;
    return i;
  }
  function setMark(o, v) {
    if (!(v >= o.x0 && v <= o.x1)) throw new Error(`The mark must be a number from ${o.x0} to ${o.x1}.`);
    o.mark = v;
    o.dec = places(v);
  }
  function setPicture(o, name) {
    const picture = pictures?.get(name.toLowerCase());
    if (pictures && !picture)
      throw new Error(
        `There is no image called "${name}".${near(name.toLowerCase(), pictures.keys()) || ' Add the file first.'}`,
      );
    o.name = name;
    o.picture = picture;
    o.ratio = picture ? (picture.naturalWidth || picture.width) / (picture.naturalHeight || picture.height) || 1 : 4 / 3;
  }
  function setModel(o, name) {
    const key = name.toLowerCase(),
      ready = BUILT_IN_MODELS.includes(key);
    if (!ready && !/\.(glb|stl|obj)$/.test(key))
      throw new Error(
        `"${name}" isn't a 3D model. Use a GLB, STL or OBJ file, or one of: ${BUILT_IN_MODELS.join(', ')}.${near(key, BUILT_IN_MODELS)}`,
      );
    if (!ready && models && !models.has(key))
      throw new Error(`There is no 3D model called "${name}".${near(key, models.keys()) || ' Add the file first.'}`);
    o.name = name;
    o.model = ready ? key : models?.get(key);
  }
  function setIcon(o, name) {
    const key = name.trim().toLowerCase();
    if (!Object.hasOwn(ICONS, key))
      throw new Error(
        `There is no icon called "${name}".${near(key, Object.keys(ICONS)) || ` Use ${Object.keys(ICONS).join(', ')}.`}`,
      );
    o.name = key;
  }
  const base = o =>
    ({
      image: o.ratio >= 1 ? [520, 520 / o.ratio] : [440 * o.ratio, 440],
      icon: [260, 260],
      model: [420, 420],
      graph: o.numbers ? [700, 460] : [640, 420],
      plane: [560, 560],
      space: [640, 640],
      code: o.type === 'code' && codeSize(o),
      table: o.type === 'table' && [o.rows[0].length * 230, o.rows.length * 78],
      bars: [680, 440],
      numberline: [960, 170],
      rectangle: [576, 360],
      dots: [o.cols * 64, o.rows * 64],
    })[o.type] ||
    o.sim?.size || [360, 360];
  function setSize(o) {
    if (o.spot) return;
    const [w, h] = base(o),
      z = Math.min(o.size * K, (W - 100) / w, o.type === 'code' || o.sim ? (F.floor - F.top - 40) / h : Infinity);
    o.w = w * z;
    o.h = h * z;
  }
  const fitText = (t, x, y, size, max) => {
    g.font = font(size);
    const w = g.measureText(t).width;
    if (w > max) g.font = font((size * max) / w);
    g.fillText(t, x, y);
  };
  function drawIcon(name, size, al, col, part) {
    if (!icons.has(name))
      icons.set(name, { area: ICONS[name].area.map(d => new Path(d)), line: ICONS[name].line.map(d => new Path(d)) });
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
  /* a model is painted into its own small canvas, and painted again only when something about it changes */
  const paintings = new Map();
  function drawModel(q, size, yaw, tilt, rgb, al, part, scale, most, look) {
    if (!q.model) return drawPicture({ name: q.name }, size, size, al);
    const side = Math.max(16, Math.min(most, Math.round((size * 1.1 * scale * 2) / 8) * 8)),
      key = [q.name, side, yaw.toFixed(4), tilt.toFixed(4), rgb, look.finish, look.light.map(v => v.toFixed(3))].join();
    let kept = paintings.get(q.id);
    if (kept?.key !== key || kept.model !== q.model) {
      const mesh = typeof q.model === 'string' ? builtInModel(q.model) : q.model;
      if (kept?.canvas.width !== side) kept = { canvas: makeCanvas(side, side) };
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
  const within = v => Math.max(0, Math.min(1, v));
  /* the triangles of a shape or model that stands in a space. Null when its file isn't there */
  const bodyOf = o => (o.type === 'model' ? (typeof o.model === 'string' ? builtInModel(o.model) : o.model) : solidModel(o.type));
  /* where its middle is, in unit space. With two numbers it stands on the floor */
  const seatOf = (space, o) => {
    if (o.spot.length === 3) return toUnit(space, o.spot);
    const body = bodyOf(o),
      u = toUnit(space, [...o.spot, Math.max(space.z0, Math.min(space.z1, 0))]);
    if (body) u[1] += (extent(body).tall / extent(body).longest / 2) * o.big * unitOf(space);
    return u;
  };
  const seat = (space, { a, b }, p) => {
    const from = seatOf(space, a);
    if (b.track && b.track !== a.track) {
      /* rides along a path, after a short glide to where it begins */
      const { pos, start, end } = b.track,
        first = toUnit(space, pos(start)),
        glide = a.alpha ? Math.max(0, 1 - p * 5) ** 2 : 0;
      return toUnit(space, pos(lerp(start, end, p))).map((v, k) => v + (from[k] - first[k]) * glide);
    }
    return seatOf(space, b).map((v, k) => lerp(from[k], v, p));
  };
  const turnsNow = (a, b, p) => {
    const old = a.turns?.length ?? 0;
    return turning((b.turns ?? []).map(([axis, angle], i) => [axis, i < old ? angle : angle * p]));
  };
  /* everything in a space is built as one mesh, so that near things hide far ones */
  function drawSpace(o, space, things, s, scale, most) {
    const shapeOf = q => JSON.stringify([q.spot, q.big, q.turns, q.type, q.name, q.painted, q.track, q.finish]);
    const state = q => {
      const p = Math.max(0, Math.min(1, q.p));
      const pen = !q.a.alpha && q.b.alpha && q.b.pen === s.line,
        flash = q.pulse === null ? 0 : 0.7 * Math.sin(q.pulse * Math.PI * 2) ** 2;
      return {
        q,
        p,
        part: pen ? p : 1,
        al: pen ? 1 : Math.max(0, Math.min(1, lerp(q.a.alpha, q.b.alpha, p))),
        flash,
        rgb: mix(q.a.color, q.b.color, p)
          .match(/\d+/g)
          .map(v => lerp(+v, 255, flash)),
        moving:
          q.a.src !== q.b.src ||
          q.a.at !== q.b.at ||
          (q.b.spot && shapeOf(q.a) !== shapeOf(q.b)) ||
          String(q.a.pts) !== String(q.b.pts) ||
          String(q.a.xyz) !== String(q.b.xyz) ||
          [q.a.vx, q.a.vy, q.a.vz].join() !== [q.b.vx, q.b.vy, q.b.vz].join(),
      };
    };
    const own = state(o),
      inside = things.filter(q => q.b.of && (q.a.alpha || q.b.alpha) && hostOf(s.b, q.b).id === space.id).map(state);
    if (own.al <= 0) return;
    const key = [own, ...inside]
      .map(e =>
        [
          e.q.b.id,
          e.part,
          e === own ? '' : e.al,
          e.flash,
          e.rgb,
          e.q.b.src,
          e.q.b.at,
          e.q.b.xyz,
          e.q.b.vx,
          e.q.b.vy,
          e.q.b.vz,
          e.q.b.spot && shapeOf(e.q.b),
          String(e.q.b.pts),
          e.q.b.finish,
          e.moving || inside.some(f => f.moving && f.q.b.id === e.q.b.of) ? e.p : '',
        ].join(),
      )
      .join('|');
    let kept = paintings.get(space.id);
    if (!kept || kept.shape !== key || kept.film !== s.b) {
      const build = builder(),
        on = id => things.find(q => q.b.id === id);
      axes(build, space, own.part, skin.axes);
      for (const { q, p, part, al, rgb: tint, flash } of inside) {
        const { a, b } = q,
          at = v => toUnit(space, v),
          between = (A, B) => A.map((v, i) => lerp(v, B[i], p));
        build.cover(al);
        build.coat(FINISHES[b.finish] ?? 0);
        if (b.spot) {
          const middle = seat(space, q, p),
            m = turnsNow(a, b, p),
            put = (o, k, grow) => {
              const model = bodyOf(o);
              if (!model || k <= 0) return;
              build.cover(al * k);
              const scale = (lerp(a.big, b.big, p) * unitOf(space) * grow) / extent(model).longest;
              build.model(model, middle, scale, m, o.type !== 'model' || o.painted ? tint : null, flash);
            };
          if (a.type === b.type && a.name === b.name) put(b, 1, part);
          else {
            put(a, 1 - p, 1);
            put(b, p, 1);
          }
        } else if (b.type === 'line' || b.type === 'polygon') {
          const [A, B] = evenly(a.pts, b.pts),
            P = A.map((v, i) => at(between(v, B[i])));
          if (b.type === 'line') build.tube([P[0], P[1].map((v, k) => lerp(P[0][k], v, part))], 0.013, tint);
          else {
            const C = middleOf({ pts: P });
            const grown = P.map(v => v.map((q, k) => lerp(C[k], q, part)));
            build.cover(al * lerp(a.fill ?? 0.45, b.fill ?? 0.45, p));
            build.sheet(grown, tint);
            build.cover(al);
            grown.forEach((v, i) => build.tube([v, grown[(i + 1) % grown.length]], 0.009, tint, 6));
          }
        } else if (b.type === 'field') {
          const peak = lerp(a.peak, b.peak, p),
            r = space.x1 * 0.8;
          for (const x of [-1, -0.5, 0, 0.5, 1])
            for (const y of [-1, -0.5, 0, 0.5, 1])
              for (const k of [0.15, 0.5, 0.85]) {
                const q = [x * r, y * r, lerp(space.z0, space.z1, k)],
                  v = between(a.fn(...q), b.fn(...q)),
                  size = Math.hypot(...v),
                  long = space.x1 * 0.32 * Math.max(0.3, Math.sqrt(Math.min(1, size / peak))) * part;
                if (!Number.isFinite(size) || size < 1e-9) continue;
                const half = v.map(c => (c / size) * long * 0.5);
                build.arrow(at(q.map((c, i) => c - half[i])), at(q.map((c, i) => c + half[i])), 0.006, tint);
              }
        } else if (b.type === 'surface')
          build.surface(space, a.fn === b.fn ? b.fn : (x, y) => lerp(a.fn(x, y), b.fn(x, y), p), tint, part);
        else if (b.type === 'path') {
          const line = Array.from({ length: 181 }, (_, i) => {
            const t = lerp(b.from, lerp(b.from, b.till, part), i / 180);
            return at(between(a.pos(t), b.pos(t)));
          }).filter(v => v.every(Number.isFinite));
          build.tube(line, 0.011, tint);
        } else if (b.type === 'vector')
          build.arrow(at([0, 0, 0]), at(between([a.vx, a.vy, a.vz], [b.vx, b.vy, b.vz]).map(v => v * part)), 0.013, tint);
        else if (b.type === 'point') {
          const t = lerp(a.at, b.at, p),
            [A, B] = b.xyz ? [a.xyz, b.xyz] : [on(b.of).a.pos(t), on(b.of).b.pos(t)],
            v = at(A.map((v, i) => lerp(v, B[i], b.xyz ? p : within(on(b.of).p))));
          if (v.every(Number.isFinite)) build.ball(v, 0.036 * Math.min(1, part * 1.5), tint);
        }
      }
      kept = { canvas: kept?.canvas, shape: key, film: s.b, mesh: build.finish() };
      paintings.set(space.id, kept);
    }
    const yaw = space.yaw + CORNER.yaw,
      side = Math.max(16, Math.min(most, Math.round((space.h * 1.1 * scale * 2) / 8) * 8)),
      look = [side, yaw.toFixed(4), space.tilt.toFixed(4), o.lamp.map(v => v.toFixed(3))].join();
    if (kept.look !== look) {
      if (kept.canvas?.width !== side) kept.canvas = makeCanvas(side, side);
      const c = kept.canvas.getContext('2d'),
        image = c.createImageData(side, side);
      const pixels = paintModel(kept.mesh, side, yaw, space.tilt, null, { light: o.lamp });
      image.data.set(pixels);
      kept.depth = pixels.depth;
      c.putImageData(image, 0, 0);
      kept.look = look;
    }
    const size = space.h * 1.1;
    g.globalAlpha = own.al;
    g.imageSmoothingQuality = 'high';
    g.drawImage(kept.canvas, space.x - size / 2, space.y - size / 2, size, size);
    g.globalAlpha = own.al * Math.max(0, own.part * 2 - 1);
    /* a label with something solid in front of it isn't drawn */
    const covered = v => {
      const u = toUnit(space, v),
        [x, y] = project(u, yaw, space.tilt, side / 1.1),
        at = Math.round(side / 2 + y) * side + Math.round(side / 2 + x);
      return kept.depth[at] > DISTANCE / (DISTANCE - turner(yaw, space.tilt)(u)[2]) + 0.012;
    };
    g.fillStyle = skin.soft;
    const floor = Math.max(space.z0, Math.min(space.z1, 0)),
      r = space.x1 * 1.22;
    for (const [name, v] of [
      ['x', [r, 0, floor]],
      ['y', [0, r, floor]],
      ['z', [0, 0, space.z1 + (space.z1 - space.z0) * 0.12]],
    ]) {
      if (covered(v)) continue;
      const [x, y] = onStage(space, v);
      fitText(name, x, y, Math.max(26, space.h * 0.05), 80);
    }
    if (o.b.numbers) {
      g.fillStyle = skin.dim;
      const size = Math.max(20, space.h * 0.036),
        off = space.x1 * 0.09,
        write = (n, v) => {
          if (covered(v)) return;
          const [x, y] = onStage(space, v);
          fitText(num(n, places(n)), x, y, size, 90);
        },
        ticks = (from, to, most) => {
          const rough = (to - from) / most,
            ten = 10 ** Math.floor(Math.log10(rough)),
            step = [1, 2, 5, 10].map(k => k * ten).find(k => k >= rough - 1e-9);
          const out = [];
          for (let k = Math.ceil(from / step - 1e-9); k * step <= to + 1e-9; k++) if (k) out.push(+(k * step).toFixed(6));
          return out;
        };
      for (const n of ticks(space.x0, space.x1, 6)) {
        write(n, [n, -off, floor]);
        write(n, [-off, n, floor]);
      }
      for (const n of ticks(space.z0, space.z1, 6)) if (Math.abs(n - floor) > 1e-6) write(n, [-off, off, n]);
    }
  }
  function drawPicture(q, w, h, al) {
    g.save();
    g.globalAlpha = al;
    if (q.picture) g.drawImage(q.picture, -w / 2, -h / 2, w, h);
    else {
      g.strokeStyle = g.fillStyle = skin.line;
      g.lineWidth = 4;
      g.strokeRect(-w / 2, -h / 2, w, h);
      fitText(q.name, 0, 0, 36, w * 0.9);
    }
    g.restore();
  }
  function drawBars(o, a, b, p, part, al, col) {
    const v = b.vals.map((x, i) => lerp(a.vals[i], x, p)),
      max = lerp(Math.max(...a.vals), Math.max(...b.vals), p) || 1,
      n = v.length,
      slot = o.w / n,
      fs = Math.max(30, o.h * 0.085),
      foot = fs * 1.5,
      room = o.h - foot - fs * 1.4,
      y0 = o.h / 2 - foot;
    g.strokeStyle = skin.line;
    g.lineWidth = 3;
    stroke(
      [
        [-o.w / 2, y0],
        [o.w / 2, y0],
      ],
      1,
    );
    v.forEach((x, i) => {
      const grow = Math.max(0, Math.min(1, part * (1 + n * 0.15) - i * 0.15)),
        h = (x / max) * room * grow,
        cx = -o.w / 2 + slot * (i + 0.5);
      g.fillStyle = col;
      g.fillRect(cx - slot * 0.34, y0 - h, slot * 0.68, h);
      g.fillStyle = skin.colors.ink;
      fitText(num(x * grow, Math.max(a.dec, b.dec)) + b.unit[i], cx, y0 - h - fs * 0.65, fs, slot * 0.95);
      if (a.names[i] !== b.names[i]) {
        g.globalAlpha = al * Math.max(0, 1 - p * 2);
        fitText(a.names[i], cx, y0 + fs * 0.85, fs, slot * 0.92);
        g.globalAlpha = al * Math.max(0, p * 2 - 1);
      }
      fitText(b.names[i], cx, y0 + fs * 0.85, fs, slot * 0.92);
      g.globalAlpha = al;
    });
  }
  function drawNumbers(o, a, b, p, part, al, col) {
    const span = b.x1 - b.x0,
      mag = Math.pow(10, Math.floor(Math.log10(span / 10))),
      step = [1, 2, 5, 10].map(m => m * mag).find(m => span / m <= 12.01),
      fs = Math.max(36, o.h * 0.2),
      half = o.w / 2 - 30,
      X = v => -half + ((v - b.x0) / span) * half * 2,
      y = o.h * 0.08,
      d = Math.max(0, -Math.floor(Math.log10(step) + 1e-9)),
      end = lerp(-half, half, part);
    g.strokeStyle = g.fillStyle = skin.soft;
    g.lineWidth = 5;
    stroke(
      [
        [-half, y],
        [end, y],
      ],
      1,
    );
    for (let k = Math.ceil(b.x0 / step - 1e-9); k * step <= b.x1 + 1e-9; k++) {
      const x = X(k * step);
      if (x > end + 1) break;
      stroke(
        [
          [x, y - 12],
          [x, y + 12],
        ],
        1,
      );
      fitText(num(k * step, d), x, y + o.h * 0.3, fs, ((half * 2 * step) / span) * 0.9);
    }
    if (b.mark !== undefined && part > 0.98) {
      const v = lerp(a.mark ?? b.mark, b.mark, p),
        x = X(v);
      g.fillStyle = col;
      g.beginPath();
      g.arc(x, y, 17, 0, 7);
      g.fill();
      fitText(num(v, Math.max(a.dec || 0, b.dec || 0)), x, y - o.h * 0.33, fs * 1.2, 200);
    }
  }
  function drawDots(o, a, b, p, part, al, col) {
    const at = (q, i) => {
      const c = q.w / q.cols;
      return [((i % q.cols) - (q.cols - 1) / 2) * c, (Math.floor(i / q.cols) - (q.rows - 1) / 2) * c, c * 0.34];
    };
    g.fillStyle = col;
    for (let i = 0, n = Math.max(a.count, b.count); i < n; i++) {
      const A = at(i < a.count ? a : b, i),
        B = at(i < b.count ? b : a, i),
        k = i >= a.count ? p : i >= b.count ? 1 - p : 1;
      const pop = part < 1 ? Math.max(0, Math.min(1, (part * (n + 4)) / 4 - i / 4)) : 1;
      g.globalAlpha = al * k;
      g.beginPath();
      g.arc(lerp(A[0], B[0], p), lerp(A[1], B[1], p), lerp(A[2], B[2], p) * pop, 0, 7);
      g.fill();
    }
  }

  /* ---- layout: decides where everything goes ---- */
  let CAPS = false;
  const MID = () => (CAPS ? F.capMid : F.mid),
    FLOOR = () => (CAPS ? F.capFloor : F.floor),
    EDGE = () => (CAPS ? F.capFloor + 20 : H);
  const plots = plotter({ g, stroke, fitText, lerp, num, skin: () => skin });
  /* things that have no place of their own, because they belong to something else */
  const MARKS = ['brace', 'box'],
    CARRIED = ['point', 'vector', 'path', 'surface', 'line', 'polygon', 'angle', 'field', 'flow'];
  const isLine = o =>
    !!o.spot ||
    !!o.pts ||
    ['radius', 'arrow', 'vector', 'path', 'surface', 'field', 'flow', ...MARKS, ...ON_GRAPH].includes(o.type);
  /* the box, on the stage, around a thing or around one part of its words */
  const boxAround = (h, { part, nth }) => {
    let q = null;
    if (h.math) q = spot(h.text, h.fs, part, nth);
    else if (part && h.lines) {
      g.font = font(h.fs);
      const wide = t => g.measureText(t).width;
      let left = nth ?? 1;
      h.lines.forEach((t, i) => {
        for (let k = t.indexOf(part); k >= 0 && !q; k = t.indexOf(part, k + 1)) {
          if (--left) continue;
          const x = -wide(t) / 2 + wide(t.slice(0, k)),
            y = (i - (h.lines.length - 1) / 2) * h.fs * 1.15;
          q = [x, y - h.fs * 0.42, x + wide(part), y + h.fs * 0.42];
        }
      });
    }
    if (!q && part) return null;
    q ??= [-h.w / 2, -h.h / 2, h.w / 2, h.h / 2];
    return [h.x + q[0], h.y + q[1], h.x + q[2], h.y + q[3]];
  };
  /* where a brace or a box goes, given what it is around */
  const markPlace = (o, [x0, y0, x1, y1]) => {
    const x = (x0 + x1) / 2;
    if (o.type === 'box') return { x, y: (y0 + y1) / 2, w: x1 - x0 + 26, h: y1 - y0 + 24 };
    const w = Math.max(44, x1 - x0 + 6);
    return { x, y: o.side === 'over' ? y0 - 26 : y1 + 26, w, h: 28 };
  };
  /* the circle, graph or plane that something belongs to, through a curve if it is on one */
  const hostOf = (st, o) => {
    let host = st.get(o.of);
    while (host?.type === 'curve' || host?.type === 'path') host = st.get(host.of);
    return host;
  };
  /* the numbers that say where a point, vector, path or surface is, in its own graph, plane or space */
  const where = (o, owner) =>
    o.pts
      ? middleOf(o)
      : o.type === 'field' || o.type === 'flow'
        ? [0, 0, 0]
        : o.type === 'vector'
          ? [o.vx, o.vy, o.vz]
          : o.type === 'path'
            ? o.pos(o.till)
            : o.type === 'surface'
              ? [0, 0, o.fn(0, 0)]
              : owner.type === 'path'
                ? owner.pos(o.at)
                : owner.type === 'space'
                  ? o.xyz
                  : [o.at, owner.fn(o.at)];
  const fromUnit = (host, u) => {
    const [x, y] = project(u, (host.yaw || 0) + CORNER.yaw, host.tilt ?? CORNER.tilt, host.h);
    return [host.x + x, host.y + y];
  };
  /* and the same place on the stage */
  const onStage = (host, v) => {
    if (host.type === 'space') return fromUnit(host, toUnit(host, v));
    if (host.type === 'plane') {
      const unit = host.w / (host.x1 - host.x0);
      return [host.x + (host.m[0] * v[0] + host.m[1] * v[1]) * unit, host.y - (host.m[2] * v[0] + host.m[3] * v[1]) * unit];
    }
    const d = inner(host, host.numbers);
    return [
      d.x - d.w / 2 + ((v[0] - host.x0) / (host.x1 - host.x0)) * d.w,
      d.y + d.h / 2 - ((v[1] - host.y0) / (host.y1 - host.y0)) * d.h,
    ];
  };
  const box = o => [o.x - o.w / 2, o.y - o.h / 2, o.x + o.w / 2, o.y + o.h / 2];
  const inBox = (a, b) => a[0] >= b[0] - 1 && a[1] >= b[1] - 1 && a[2] <= b[2] + 1 && a[3] <= b[3] + 1;
  function clash(a, b) {
    if (isLine(a) || isLine(b)) return false;
    const p = box(a),
      q = box(b);
    if (p[0] >= q[2] - 4 || q[0] >= p[2] - 4 || p[1] >= q[3] - 4 || q[1] >= p[3] - 4) return false;
    if (a.type === 'text' && b.type === 'text') return true;
    /* things with an exact place may cover others on purpose */
    if ([a, b].some(o => o.rel?.xy || o.rel?.along)) return false;
    if ((a.rel?.k === 'inside' && a.rel.ref === b.id) || (b.rel?.k === 'inside' && b.rel.ref === a.id))
      return !(inBox(p, q) || inBox(q, p));
    const radial = (t, s) =>
      t.type === 'text' &&
      t.rel?.on === s.id &&
      (s.type === 'graph' || s.type === 'plane' || s.type === 'space' || (s.type === 'circle' && inBox(box(t), box(s))));
    return !(radial(a, b) || radial(b, a));
  }
  function layout(st) {
    const all = [...st.values()],
      vis = o => o.alpha > 0;
    for (const o of all) {
      if (o.type === 'text') {
        let s = 64 * o.size;
        const max = W - 120;
        if (o.math) {
          s = 84 * o.size;
          let e = equation(o.text, s);
          if (e.w > max) {
            s *= max / e.w;
            e = equation(o.text, s);
          }
          o.fs = s;
          o.w = e.w;
          o.h = e.up + e.dn + 8;
        } else {
          g.font = font(s);
          const wide = t => g.measureText(t).width;
          let L = [o.text];
          if (wide(o.text) > max) {
            const words = o.text.split(/\s+/),
              n = Math.min(3, words.length, Math.ceil(wide(o.text) / max)),
              aim = (wide(o.text) / n) * 1.08;
            L = [''];
            for (const q of words) {
              const t = (L.at(-1) + ' ' + q).trim();
              if (L.length < n && wide(t) > aim && L.at(-1)) L.push(q);
              else L[L.length - 1] = t;
            }
          }
          let w = Math.max(...L.map(wide));
          if (w > max) {
            s *= max / w;
            w = max;
          }
          o.lines = L;
          o.fs = s;
          o.w = w;
          o.h = s * 1.15 * L.length;
        }
      }
      const by = o.rel?.ref && st.get(o.rel.ref);
      if (by?.of) o.rel.on = hostOf(st, by).id;
    }
    /* free things share the middle: side by side, or stacked when the stage is tall */
    const tall = H > W,
      ax = tall ? ['above', 'below', 'h', 18] : ['left', 'right', 'w', 24],
      free = all.filter(o => !o.rel && !isLine(o) && vis(o));
    const reach = (o, side) => {
      let m = o[ax[2]] / 2;
      for (const c of all)
        if (vis(c) && c.rel?.ref === o.id && c.rel.k !== 'inside') {
          if (c.rel.k === side) m = Math.max(m, o[ax[2]] / 2 + ax[3] + c[ax[2]]);
          else if (!ax.includes(c.rel.k)) m = Math.max(m, c[ax[2]] / 2);
        }
      return m;
    };
    const ex = free.map(o => [reach(o, ax[0]), reach(o, ax[1])]),
      used = ex.reduce((s, e) => s + e[0] + e[1], 0),
      room = (tall ? FLOOR() - F.top - 120 : W - 120) - used;
    const gap = Math.max(
      all.some(o => o.type === 'arrow' && vis(o)) ? 110 : 50,
      Math.min(170, room / Math.max(1, free.length - 1)),
    );
    let at = (tall ? MID() : W / 2) - (used + gap * (free.length - 1)) / 2;
    if (free.length === 1) at = (tall ? MID() : W / 2) - ex[0][0];
    const done = new Set(),
      put = [];
    free.forEach((o, i) => {
      const c = at + ex[i][0];
      o.x = tall ? W / 2 : c;
      o.y = tall ? c : MID();
      at += ex[i][0] + ex[i][1] + gap;
      done.add(o.id);
      put.push(o);
    });
    const place = o => {
      if (done.has(o.id)) return;
      done.add(o.id);
      const r = o.rel;
      if (o.type === 'radius') {
        const c = st.get(o.of);
        place(c);
        Object.assign(o, { x: c.x + c.w / 4, y: c.y, w: c.w / 2, h: 8 });
        return;
      }
      if (o.spot) {
        const c = st.get(o.of);
        place(c);
        const [x, y] = fromUnit(c, seatOf(c, o)),
          size = o.big * unitOf(c) * c.h * 0.47;
        Object.assign(o, { x, y, w: size, h: size });
        return;
      }
      if (MARKS.includes(o.type)) {
        const c = st.get(o.of);
        place(c);
        Object.assign(o, markPlace(o, boxAround(c, o) ?? boxAround(c, {})));
        return;
      }
      if (
        o.pts ||
        ['vector', 'field', 'flow'].includes(o.type) ||
        o.type === 'path' ||
        o.type === 'surface' ||
        (o.type === 'point' && ['path', 'space'].includes(st.get(o.of).type))
      ) {
        const c = hostOf(st, o);
        place(c);
        const [x, y] = onStage(c, where(o, st.get(o.of)));
        Object.assign(o, { x: Number.isFinite(x) ? x : c.x, y: Number.isFinite(y) ? y : c.y, w: 30, h: 30 });
        if (o.type === 'polygon') {
          const P = o.pts.map(v => onStage(c, v));
          [o.w, o.h] = [0, 1].map(k => 2 * Math.max(15, ...P.map(v => Math.abs(v[k] - [x, y][k]))));
        }
        return;
      }
      if (ON_GRAPH.includes(o.type)) {
        const c = hostOf(st, o),
          f = o.type === 'curve' ? o.fn : st.get(o.of).fn;
        place(c);
        const d = inner(c, c.numbers);
        const x = o.type === 'curve' ? c.x1 : o.type === 'area' ? (o.from + o.till) / 2 : o.at,
          y = Math.max(c.y0, Math.min(c.y1, Number.isFinite(f(x)) ? f(x) : 0)),
          half = o.type === 'area' ? 0.5 : 1;
        Object.assign(o, {
          x: d.x - d.w / 2 + ((x - c.x0) / (c.x1 - c.x0)) * d.w,
          y: d.y + d.h / 2 - ((y * half - c.y0) / (c.y1 - c.y0)) * d.h,
          w: 34,
          h: 34,
        });
        return;
      }
      if (o.type === 'arrow') {
        const a = st.get(o.from),
          b = st.get(o.to);
        place(a);
        place(b);
        /* a steep arrow starts and stops outside the labels in its way */
        const label = (q, side) =>
          all.reduce(
            (m, c) => (vis(c) && c.rel?.ref === q.id && c.rel.k === side ? Math.max(m, c.h + (side === 'below' ? 24 : 18)) : m),
            0,
          );
        const down = b.y > a.y;
        o.pad = [label(a, down ? 'below' : 'above'), label(b, down ? 'above' : 'below')];
        const e = ends(a, b, o.pad);
        Object.assign(o, {
          x: (e[0] + e[2]) / 2,
          y: (e[1] + e[3]) / 2,
          w: Math.abs(e[2] - e[0]) + 8,
          h: Math.abs(e[3] - e[1]) + 8,
        });
        return;
      }
      let dx = 0,
        dy = 0;
      if (!r) {
        o.x = W / 2;
        o.y = MID();
      } else if (r.ref) {
        const b = st.get(r.ref);
        place(b);
        let k = r.k;
        if (b.type === 'arrow' && b.h > b.w && (k === 'above' || k === 'below')) k = 'right';
        const go = () => {
          o.x = b.x;
          o.y = b.y;
          dx = dy = 0;
          if (k === 'above') {
            o.y -= b.h / 2 + 18 + o.h / 2;
            dy = -1;
          }
          if (k === 'below') {
            o.y += b.h / 2 + 24 + o.h / 2;
            dy = 1;
          }
          if (k === 'left') {
            o.x -= b.w / 2 + 28 + o.w / 2;
            dx = -1;
          }
          if (k === 'right') {
            o.x += b.w / 2 + 28 + o.w / 2;
            dx = 1;
          }
        };
        go();
        if (dx && (o.x - o.w / 2 < 15 || o.x + o.w / 2 > W - 15)) {
          k = k === 'left' ? 'above' : 'below';
          go();
        }
        if (dy && o.w < W - 40) o.x = Math.max(20 + o.w / 2, Math.min(W - 20 - o.w / 2, o.x));
      } else if (r.xy) {
        o.x = r.xy[0] * W;
        o.y = r.xy[1] * H;
      } else if (r.along) {
        const h = st.get(r.along),
          c = hostOf(st, h);
        place(c);
        [o.x, o.y] = onStage(c, h.pos(r.back ? h.from : h.till));
      } else {
        const p = r.at;
        o.x = W / 2;
        o.y = MID();
        const corner = / /.test(p);
        if (p.includes('left')) o.x = corner ? 60 + o.w / 2 : Math.max(W / 4, 60 + o.w / 2);
        if (p.includes('right')) o.x = corner ? W - 60 - o.w / 2 : Math.min(W * 0.75, W - 60 - o.w / 2);
        if (p.includes('top')) {
          o.y = F.top + o.h / 2;
          dy = 1;
        }
        if (p.includes('bottom')) {
          o.y = FLOOR() - o.h / 2;
          dy = -1;
        }
      }
      if (vis(o)) {
        if (dx || dy) {
          const sx = o.x,
            sy = o.y;
          let k = 0;
          const far = r.at ? (/ /.test(r.at) ? 13 : 6) : st.get(r.ref).type === 'arrow' ? 3 : 30;
          while (k++ < far && put.some(q => clash(o, q))) {
            o.x += dx * 16;
            o.y += dy * 16;
          }
          if (k > 1) {
            o.x += dx * 12;
            o.y += dy * 12;
          }
          const b = box(o);
          if (put.some(q => clash(o, q)) || b[0] < 0 || b[1] < 0 || b[2] > W || b[3] > EDGE()) {
            o.x = sx;
            o.y = sy;
          }
        }
        put.push(o);
      }
    };
    all.forEach(place);
  }
  /* text goes in front, then points and vectors, then the rest; areas go behind their curve */
  const depth = o =>
    ({ area: 0, text: 4, point: 3, vector: 3, tangent: 2, path: 2, brace: 3, box: 3, line: 2, angle: 2 })[o.type] ?? 1;
  const is3D = o => SOLIDS.includes(o.type) || o.type === 'model' || o.type === 'space';
  /* where the camera is: the point in the middle of the picture, and how much larger things look */
  function view(st, cam) {
    const things = (cam?.ids ?? []).map(id => st.get(id)).filter(Boolean);
    if (!things.length) return { x: W / 2, y: MID(), z: 1 };
    const all = things.map(box),
      [x0, y0] = [0, 1].map(k => Math.min(...all.map(q => q[k]))),
      [x1, y1] = [2, 3].map(k => Math.max(...all.map(q => q[k]))),
      room = 2 * Math.min(MID() - 20, (CAPS ? F.capFloor : H - 20) - MID());
    const z = cam.z ?? Math.max(1.15, Math.min(8, (W * 0.78) / (x1 - x0), (room * 0.82) / (y1 - y0)));
    return { x: (x0 + x1) / 2, y: (y0 + y1) / 2, z };
  }
  /* zooms toward one fixed point, so the picture never drifts on the way */
  function between(a, b, p) {
    const z = a.z * Math.pow(b.z / a.z, p);
    if (Math.abs(b.z / a.z - 1) < 0.001) return { x: lerp(a.x, b.x, p), y: lerp(a.y, b.y, p), z };
    const at = k => {
      const still = (b[k] * b.z - a[k] * a.z) / (b.z - a.z);
      return still + ((a[k] - still) * a.z) / z;
    };
    return { x: at('x'), y: at('y'), z };
  }
  function ends(a, b, pad = [0, 0]) {
    const cut = (o, dx, dy, extra) => {
      const l = Math.hypot(dx, dy) || 1,
        u = dx / l,
        v = dy / l,
        r =
          (o.type === 'circle' || o.type === 'sphere') && !o.n
            ? o.w / 2
            : Math.min(o.w / 2 / Math.max(Math.abs(u), 1e-6), o.h / 2 / Math.max(Math.abs(v), 1e-6));
      const far = r + 16 + (Math.abs(dy) > Math.abs(dx) * 1.5 ? extra : 0);
      return [o.x + u * far, o.y + v * far];
    };
    return [...cut(a, b.x - a.x, b.y - a.y, pad[0]), ...cut(b, a.x - b.x, a.y - b.y, pad[1])];
  }

  const CAP = () => {
    g.font = '500 50px Archivo, Helvetica, Arial, "Liberation Sans", sans-serif';
  };
  function wrap(text) {
    CAP();
    const out = [''];
    for (const w of text.split(/\s+/)) {
      const q = (out.at(-1) + ' ' + w).trim();
      if (g.measureText(q).width <= W - 160) out[out.length - 1] = q;
      else out.push(w);
    }
    return out;
  }
  function caption(text) {
    const L = wrap(text);
    CAP();
    g.globalAlpha = 1;
    g.fillStyle = skin.colors.ink;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    L.forEach((q, i) => g.fillText(q, W / 2, F.capY + (i - (L.length - 1) / 2) * 56));
  }

  /* ---- read the script, build the timeline, check it ---- */
  /* try full size first, and shrink the shapes only if that solves layout problems */
  function compile(src) {
    skin = LOOKS[/^\s*look\s+(\w+)/im.exec(src)?.[1].toLowerCase()] ?? LOOKS.dark;
    let best = null;
    for (K of [1, 0.85, 0.7, 0.55, 0.42]) {
      const f = attempt(src);
      if (!best || f.probs.length < best.probs.length) best = f;
      if (!f.layout) break;
    }
    return best;
  }
  function attempt(src) {
    const probs = [],
      seen = new Set(),
      steps = [],
      cues = [];
    /* what the camera follows: null for everything, or { ids, z } */
    let cam = null;
    /* things without a color get the next one, so that a plain script isn't all white */
    let made = 0;
    const COLORED = [...SHAPES, ...SOLIDS, 'icon', 'graph', 'bars', 'dots', 'curve', 'table', 'custom', ...WORLDS],
      PALETTE = ['blue', 'orange', 'green', 'pink', 'yellow', 'purple', 'red'];
    CAPS = captions && /^\s*say\s/im.test(src);
    let st = new Map(),
      t = 0;
    const add = (line, msg) => {
      const key = line + msg.replace(/ at [\d.]+s/, '');
      if (!seen.has(key)) {
        seen.add(key);
        probs.push({ line, msg });
      }
    };
    let look = null,
      recent = null;
    const defs = new Map(),
      sheets = new Map();
    const say = o =>
      o.id === (o.kind ?? (o.math ? 'equation' : o.num !== undefined ? 'number' : o.type))
        ? `the ${o.id}`
        : o.kind
          ? `${o.kind} ${o.id}`
          : o.plain
            ? `line ${o.id}`
            : o.math
              ? `equation ${o.id}`
              : o.num !== undefined
                ? `number ${o.id}`
                : o.type === 'text'
                  ? `text ${o.id}`
                  : `${o.type} ${o.id}`;
    const clone = () => new Map([...st].map(([k, o]) => [k, { ...o, rel: o.rel && { ...o.rel } }]));
    const groups = new Map();
    const run = (line, L, fresh, extra = {}) => {
      if (!line || line[0] === '#') return;
      const die = m => {
        throw new Error(m);
      };
      try {
        if ((line.match(/"/g) || []).length % 2) die('A quote mark is missing.');
        /* what people write in their own way becomes a line, or a few, in the words of the language */
        if (!extra.plain && extra.body === undefined) {
          const instead = natural(line, {
            names: st,
            taken: w => st.has(w) || groups.has(w) || sheets.has(w),
            made: w => defs.has(w),
            it: recent,
          });
          if (instead) return instead.forEach((q, k) => run(q, L, fresh && !k, { ...extra, plain: true }));
        }
        const T = [...line.matchAll(/"([^"]*)"|[^\s,"]+/g)].map(m => (m[1] !== undefined ? { q: m[1] } : m[0].toLowerCase()));
        let i = 0;
        const word = what => {
          const w = T[i++];
          if (typeof w !== 'string') die(`Expected ${what}.`);
          return w;
        };
        const known = (w, s = st) =>
          (w?.q !== undefined && die(`Use the name of the thing here, not "${w.q}" in quotes.`)) ||
          s.get(w) ||
          die(`Nothing is named "${w}" yet.${near(w, s.keys()) || ' Make it on an earlier line.'}`);
        const position = () => {
          let w = T[i];
          if (w === 'to' || w === 'at') {
            i++;
            w = T[i];
          }
          if (['above', 'below', 'inside'].includes(w)) {
            i++;
            return { k: w, ref: known(word('a name')).id };
          }
          if ((w === 'left' || w === 'right') && T[i + 1] === 'of') {
            i += 2;
            return { k: w, ref: known(word('a name')).id };
          }
          if ((w === 'top' || w === 'bottom') && (T[i + 1] === 'left' || T[i + 1] === 'right')) {
            i += 2;
            return { at: w + ' ' + T[i - 1] };
          }
          if (['top', 'bottom', 'left', 'right', 'center'].includes(w)) {
            i++;
            return { at: w };
          }
          /* an exact place, measured from the top left corner of the picture */
          if (typeof w === 'string' && /^-?[\d.]+%$/.test(w)) {
            const xy = [w, T[i + 1]].map(q => (/^-?[\d.]+%$/.test(q) ? parseFloat(q) / 100 : NaN));
            if (xy.some(Number.isNaN)) die('An exact place needs two percentages, like: at 25% 60%');
            i += 2;
            return { xy };
          }
          if (st.has(w)) die(`Say which side of ${w}, like: right of ${w}, above ${w} or inside ${w}`);
          die('Position not understood. Try "at top", "above c" or "at 25% 60%".');
        };
        /* "d month sales rows 1 to 8": which columns and rows of some data. T[i] is the name of the data */
        const fromData = (kind, need) => {
          const name = T[i++],
            sheet = sheets.get(name),
            cols = [],
            has = `It has ${sheet.columns.join(', ')}.`;
          while (typeof T[i] === 'string' && sheet.columns.includes(T[i]) && cols.length < (need ?? 6))
            cols.push(sheet.columns.indexOf(T[i++]));
          if (need && cols.length < need) {
            const w = typeof T[i] === 'string' && !['rows', 'top'].includes(T[i]) ? T[i] : null;
            die(
              w
                ? `The data ${name} has no column "${w}".${near(w, sheet.columns) || ` ${has}`}`
                : `Say which ${need} columns to use, like: ${kind} x from ${name} ${sheet.columns.slice(0, 2).join(' ')}. ${has}`,
            );
          }
          if (!cols.length) cols.push(...sheet.columns.slice(0, 6).keys());
          let rows = sheet.rows;
          if (T[i] === 'rows' || T[i] === 'row') {
            const [a, b] = [+T[i + 1], T[i + 2] === 'to' ? +T[i + 3] : +T[i + 1]];
            i += T[i + 2] === 'to' ? 4 : 2;
            if (!(a >= 1 && b >= a && b <= rows.length)) die(`${name} has rows 1 to ${rows.length}.`);
            rows = rows.slice(a - 1, b);
          }
          if (T[i] === 'top') {
            const n = +T[i + 1],
              by = cols.at(-1);
            i += 2;
            if (!(n >= 1)) die('Say how many, like: top 5');
            rows = rows
              .filter(q => typeof q[by] === 'number')
              .sort((a, b) => b[by] - a[by])
              .slice(0, n);
          }
          return { name, sheet, cols, rows };
        };
        const show = v => (typeof v === 'number' ? String(+v.toFixed(2)) : v);
        const useData = o => {
          const kind = o.type;
          if (kind === 'table') {
            const { name, sheet, cols, rows } = fromData(kind);
            if (rows.length > 8)
              die(
                `A table has room for 8 rows, and this has ${rows.length}. Write it like: table ${o.id} from ${name} rows 1 to 8, or: top 5`,
              );
            o.rows = [cols.map(k => sheet.heads[k]), ...rows.map(q => cols.map(k => show(q[k])))];
          } else if (kind === 'bars') {
            const { name, sheet, cols, rows } = fromData(kind, 2);
            if (rows.length > 8)
              die(
                `Bars have room for 8 rows, and this has ${rows.length}. Write it like: bars ${o.id} from ${name} ${cols.map(k => sheet.columns[k]).join(' ')} top 8`,
              );
            if (rows.some(q => typeof q[cols[1]] !== 'number'))
              die(`The column "${sheet.columns[cols[1]]}" needs a number in every row.`);
            const was = o.vals;
            fillBars(
              o,
              rows.map(q => [null, show(q[cols[0]]), show(q[cols[1]]), '']),
            );
            return was;
          } else {
            const { sheet, cols, rows } = fromData(kind, 2),
              [x, y] = cols,
              /* names such as months go side by side */
              named = rows.some(q => typeof q[x] !== 'number'),
              points = rows.map((q, k) => [named ? k + 1 : q[x], q[y]]).filter(q => typeof q[1] === 'number');
            if (!points.length) die(`The column "${sheet.columns[y]}" has no numbers.`);
            const dotted = T[i] === 'points' || T[i] === 'dots';
            if (dotted) i++;
            setPoints(o, points, named ? rows.map(q => show(q[x])) : null, dotted);
          }
        };
        const isData = k => T[k] === 'from' && sheets.has(T[k + 1]);
        const checkPart = (o, c) => {
          if (c.type !== 'text')
            die(`Only text and equations have parts. For the whole thing, write: ${o.type} ${o.id} ${o.side} ${c.id}`);
          if (c.math) equation(o.part, 84);
          if (c.math ? !spot(c.text, 84, o.part, o.nth) : c.text.split(o.part).length <= (o.nth ?? 1))
            die(`"${o.part}" isn't in ${say(c)}${o.nth > 1 ? ` ${o.nth} times` : ''}.`);
        };
        const checkSize = (z, o) => {
          const [low, high] = o.spot ? [0.05, st.get(o.of).x1 * 2] : [0.1, 5];
          if (!(z >= low && z <= high)) die(`Size must be from ${low} to ${high}.`);
        };
        /* a place in a space: two numbers stand on the floor, three are exact */
        const spotIn = c => {
          if (T[i] === 'at' || T[i] === 'to') i++;
          const spot = [];
          while (typeof T[i] === 'string' && spot.length < 3 && /^\(?-?[\d.]+\)?$/.test(T[i]))
            spot.push(+T[i++].replace(/[()]/g, ''));
          if (spot.length < 2) die(`Say where it goes in the space, like: at 1 2 to stand on the floor, or at 1 2 3`);
          spot.forEach((n, k) => {
            const [low, high] = k < 2 ? [c.x0, c.x1] : [c.z0, c.z1];
            if (!(n >= low && n <= high)) die(`${'xyz'[k]} goes from ${low} to ${high} in this space.`);
          });
          return spot;
        };
        let v = word('a word');
        /* "with" plays a line together with the one before it */
        const together = v === 'with';
        if (together) v = word('an action after "with"');
        const eq = v === 'equation',
          counts = v === 'number';
        if (together && TYPES.includes(v)) die('"with" goes before an action, like: with draw c');
        if (eq || counts) v = 'text';
        /* the end of a line can say how long an action takes, when it starts and how it moves: "for 3", "after 0.5", "bounce" */
        let lasts = null,
          delay = 0,
          feel = 'smooth',
          ran = null;
        if (VERBS.includes(v) && v !== 'say' && v !== 'wait')
          for (let more = true; more;) {
            more = false;
            const end = /^(s|seconds?)$/.test(T.at(-1)) ? T.length - 1 : T.length,
              n = +T[end - 1];
            if (T[end - 2] === 'for' && !Number.isNaN(n)) {
              lasts = n;
              if (!(lasts >= 0.1 && lasts <= 60)) die('An action can last from 0.1 to 60 seconds.');
              T.length = end - 2;
              more = true;
            } else if (T[end - 2] === 'after' && !Number.isNaN(n)) {
              if (!together) die('"after" needs "with" at the start, like: with draw s after 0.5');
              if (!(n >= 0 && n <= 60)) die('An action can start from 0 to 60 seconds after the one before.');
              delay = n;
              T.length = end - 2;
              more = true;
            } else {
              const two = T.slice(-2).join(' '),
                one = T.at(-1);
              if (T.length > 2 && EASES[two]) {
                feel = two;
                T.length -= 2;
                more = true;
              } else if (T.length > 1 && typeof one === 'string' && Object.hasOwn(EASES, one) && !st.has(one)) {
                feel = one;
                T.length -= 1;
                more = true;
              }
            }
          }
        if (v === 'look') {
          const name = word('the name of a look');
          if (!Object.hasOwn(LOOKS, name))
            die(`No look "${name}".${near(name, Object.keys(LOOKS)) || ` Use ${Object.keys(LOOKS).join(', ')}.`}`);
          if (look && look !== name) die('A video has one look. Keep the first line that says look, and remove the others.');
          look = name;
          return;
        }
        if (v === 'define') {
          const [name, ...inputs] = T.slice(i);
          if (
            typeof name !== 'string' ||
            !/^[a-z]\w*$/.test(name) ||
            inputs.some(w => typeof w !== 'string' || !/^[a-z]+$/.test(w))
          )
            die('Write it like: define house wall. Then use {wall} in the lines below, up to end');
          if (TYPES.includes(name) || VERBS.includes(name) || name === 'end')
            die(`"${name}" is a word of the language. Pick another name.`);
          if (defs.has(name)) die(`"${name}" is already defined.`);
          defs.set(name, { inputs, body: extra.body, known: extra.known, line: L });
          return;
        }
        /* the parts of an object that the script defined, with its inputs filled in */
        const built = name => {
          const { inputs, body, known, line: from } = defs.get(name),
            given = inputs.map(q => {
              const w = T[i++];
              if (w === undefined)
                die(`${name} needs ${inputs.join(' and ')}, like: ${name} a ${inputs.map(() => '...').join(' ')}`);
              return w.q ?? w;
            }),
            numbers = inputs.map((q, k) => [q, Number(given[k])]).filter(([, n]) => !Number.isNaN(n)),
            text = body.map(q => inputs.reduce((t, w, k) => t.replaceAll(new RegExp(`\\{${w}\\}`, 'gi'), () => given[k]), q));
          const lines = unroll(text, (at, m) => add(from + at, m), {
            ...known,
            names: [...known.names, ...numbers.map(q => q[0])],
            values: [...known.values, ...numbers.map(q => q[1])],
          });
          try {
            return partsFrom(lines, { colors: COL, flat: SHAPES, solids: SOLIDS, icons: Object.keys(ICONS) });
          } catch (e) {
            if (!e.at) throw e;
            add(from + e.at, e.message);
            throw new Error(`${name} can't be made until line ${from + e.at} is fixed.`);
          }
        };
        if (v === 'group') {
          const name = word('a name after group'),
            ids = T.slice(i).filter(w => w !== 'and');
          if (st.has(name) || groups.has(name)) die(`The name "${name}" is already used.`);
          if (RESERVED.includes(name)) die(`"${name}" is a word of the language. Pick another name.`);
          if (!ids.length) die('Say what is in the group, like: group k c and s');
          groups.set(
            name,
            ids.flatMap(w => groups.get(w) ?? [known(w).id]),
          );
          return;
        }
        /* actions on a group are done to everything in it, at the same time */
        const team = VERBS.includes(v) && T.slice(i).find(w => typeof w === 'string' && groups.has(w));
        if (team) {
          const members = groups.get(team);
          if (['draw', 'show', 'fade', 'color', 'flash', 'zoom', 'pan', 'orbit', 'view'].includes(v))
            T.splice(T.indexOf(team, i), 1, ...members);
          else {
            if (v === 'move' && T[i + 1] !== 'by') die(`Move a group by a distance, like: move ${team} by 20% 0%`);
            if (!['move', 'resize', 'rotate', 'spin', 'dim'].includes(v))
              die(`"${v}" works on one thing at a time, not on a group.`);
            const swap = name =>
              line.replace(/^with\s+/i, '').replace(/"[^"]*"|[^\s,"]+/g, w => (w.toLowerCase() === team ? name : w));
            members.forEach((name, k) => run((k || together ? 'with ' : '') + swap(name), L, fresh && !k));
            return;
          }
        }
        if (TYPES.includes(v) || defs.has(v)) {
          const id = word('a name after ' + (counts ? 'number' : v));
          if (RESERVED.includes(id) && !(extra.plain && id === (eq ? 'equation' : v)))
            die(`"${id}" is a word of the language. Pick another name.`);
          if (st.has(id) || groups.has(id)) die(`The name "${id}" is already used.`);
          const o = {
            id,
            type: defs.has(v) ? 'custom' : v,
            line: L,
            size: 1,
            color:
              v === 'arrow' ? 'gray' : COLORED.includes(defs.has(v) ? 'custom' : v) ? PALETTE[made++ % PALETTE.length] : 'ink',
            alpha: 0,
            draw: 1,
            rel: null,
            n: 0,
            u: 0,
            math: eq,
          };
          let formulaText = null;
          if (v === 'radius') {
            if (word('"of"') !== 'of') die('Write it like: radius r of c');
            o.of = known(word('a circle name')).id;
            if (st.get(o.of).type !== 'circle') die('A radius needs a circle.');
          }
          if (defs.has(v)) {
            o.kind = v;
            o.parts = built(v);
          }
          const joins = v === 'line' && T[i] === 'from' && Number.isNaN(+String(T[i + 1]).replace('(', ''));
          if (joins) {
            /* a line between two things is an arrow without a head */
            o.type = 'arrow';
            o.plain = true;
            o.color = 'gray';
          }
          if (v === 'arrow' || joins) {
            if (word('"from"') !== 'from') die('Write it like: arrow a from c to s');
            o.from = known(word('a name')).id;
            if (word('"to"') !== 'to') die('Write it like: arrow a from c to s');
            o.to = known(word('a name')).id;
            for (const q of [o.from, o.to].map(w => st.get(w)))
              if (isLine(q) && !q.spot && !q.pts && !['point', ...MARKS].includes(q.type))
                die('An arrow must join shapes, text, points or graphs.');
          }
          if (v === 'space') Object.assign(o, { x0: -3, x1: 3, z0: null, z1: null });
          if (v === 'graph' || v === 'plane') {
            o.x0 = -5;
            o.x1 = 5;
          }
          if (v === 'plane') {
            o.m = [1, 0, 0, 1];
            if (!T.some(q => q === 'color' || COL[q])) o.color = 'blue';
          }
          if (counts) setNumber(o, T[i++]);
          /* the things that belong to a graph or a plane */
          const host = (kinds, ...links) => {
            if (!links.includes(word(`"${links[0]}"`))) die(`Write it like: ${kinds.like}`);
            const h = known(word('a name'));
            if (!kinds.of.includes(h.type)) die(`${say(h)} can't hold a ${v}. Write it like: ${kinds.like}`);
            o.of = h.id;
            return h.type === 'curve' ? st.get(h.of) : h;
          };
          /* a number that can be written like 2pi */
          const amount = () => {
            const w = word('a number');
            try {
              return formula(w, [])(0);
            } catch {
              return die(`Expected a number, not "${w}".`);
            }
          };
          const three = what => {
            const xyz = [T[i++], T[i++], T[i++]].map(w => (typeof w === 'string' ? +w.replace(/[()]/g, '') : NaN));
            if (xyz.some(Number.isNaN)) die(`In a space, a ${v} needs three numbers, like: ${what}`);
            return xyz;
          };
          const colored = T.some(q => q === 'color' || COL[q]);
          /* lines, corners and angles, by their numbers on a plane, a graph or a space */
          if (v === 'line' && !joins) {
            const like = 'line l from 0 0 to 3 4 on p';
            if (word('"from"') !== 'from') die(`Write it like: ${like}, or: line l from c to s`);
            const [from, j] = numbersFrom(T, i),
              [to, k] = numbersFrom(T, j + 1);
            if (T[j] !== 'to') die(`Write it like: ${like}`);
            i = k;
            const c = host({ of: ['plane', 'graph', 'space'], like }, 'on');
            const size = c.type === 'space' ? 3 : 2;
            if (from.length !== size || to.length !== size)
              die(`Both ends need ${size} numbers, like: line l from ${size === 3 ? '0 0 0 to 1 2 2 on w' : '0 0 to 3 4 on p'}`);
            o.pts = [from, to];
          }
          if (v === 'polygon') {
            if (T[i]?.q !== undefined) {
              const text = T[i++].q,
                c = host({ of: ['plane', 'graph', 'space'], like: 'polygon q "0 0, 3 0, 0 4" on p' }, 'on');
              o.pts = cornersFrom(text, c.type === 'space' ? 3 : 2);
            } else {
              o.sides = +T[i++];
              if (!(Number.isInteger(o.sides) && o.sides >= 3 && o.sides <= 24))
                die('Say how many sides, from 3 to 24, like: polygon q 6. Or give its corners: polygon q "0 0, 3 0, 0 4" on p');
            }
          }
          if (v === 'angle') {
            const like = 'angle a at 0 0 from 3 0 to 0 4 on p',
              pts = [];
            for (const w of ['at', 'from', 'to']) {
              if (word(`"${w}"`) !== w) die(`Write it like: ${like}`);
              const [n, k] = numbersFrom(T, i);
              if (n.length !== 2) die(`Write it like: ${like}`);
              pts.push(n);
              i = k;
            }
            host({ of: ['plane'], like }, 'on');
            o.pts = pts;
          }
          if (v === 'field' || v === 'flow') {
            const w = T[i++];
            if (!w?.q) die(`A ${v} needs its formulas in quotes, like: ${v} f "-y, x" on p`);
            const c = host({ of: v === 'field' ? ['plane', 'space'] : ['plane'], like: `${v} f "-y, x" on p` }, 'on');
            setField(o, w.q, c.type === 'space' ? 3 : 2, c.x1);
          }
          if (['line', 'angle', 'field', 'flow'].includes(v) && !joins && !colored) o.color = v === 'line' ? 'ink' : 'yellow';
          if (MARKS.includes(v)) {
            const like = v === 'box' ? 'box b around e "x^2"' : 'brace b under e "x^2"',
              side = word(`"${v === 'box' ? 'around' : 'under'}"`);
            if (v === 'box' ? side !== 'around' : !['under', 'over', 'below', 'above'].includes(side))
              die(`Write it like: ${like}`);
            o.side = side === 'above' ? 'over' : side === 'below' ? 'under' : side;
            const c = known(word('a name'));
            if (MARKS.includes(c.type)) die(`Put it on what ${c.id} points at instead.`);
            o.of = c.id;
            if (T[i]?.q !== undefined) {
              o.part = T[i++].q;
              if (/^\d+$/.test(T[i])) o.nth = +T[i++];
              checkPart(o, c);
            }
            if (!colored) o.color = 'yellow';
          }
          if (WORLDS.includes(v)) {
            o.how = {};
            if (v === 'balls' || v === 'planets') {
              const most = v === 'balls' ? 40 : 8;
              if (/^\d+$/.test(T[i])) o.how.count = +T[i++];
              if (o.how.count !== undefined && !(o.how.count >= 1 && o.how.count <= most))
                die(`Use 1 to ${most} ${v}, like: ${v} ${o.id} 5`);
            }
            if (!colored) o.color = v === 'planets' ? 'yellow' : 'blue';
          }
          if (v === 'code') {
            const lang =
              typeof T[i] === 'string' && !COL[T[i]] && !['at', 'size', 'above', 'below', 'left', 'right'].includes(T[i])
                ? T[i++]
                : '';
            const text = extra.body ?? (T[i]?.q !== undefined ? T[i++].q.replace(/\\n/g, '\n') : null);
            if (text === null) die('Put the code on the lines below, and finish with a line that says end');
            setCode(o, text, lang);
          }
          if (v === 'surface') {
            const w = T[i++];
            if (!w?.q) die('A surface needs a formula in quotes, like: surface f "x^2 - y^2" on w');
            host({ of: ['space'], like: 'surface f "x^2 - y^2" on w' }, 'on');
            setSurface(o, w.q);
            if (!T.some(q => q === 'color' || COL[q])) o.color = 'blue';
          }
          if (v === 'path') {
            const w = T[i++];
            if (!w?.q) die('A path needs formulas in quotes, like: path h "2cos(t), 2sin(t)" on p');
            const c = host({ of: ['space', 'plane', 'graph'], like: 'path h "2cos(t), 2sin(t)" on p' }, 'on');
            setPath(o, w.q, c.type === 'space' ? 3 : 2);
            Object.assign(o, { from: 0, till: Math.PI * 2 });
            if (T[i] === 'from') {
              i++;
              o.from = amount();
              if (word('"to"') !== 'to') die('Write it like: from 0 to 2pi');
              o.till = amount();
              if (!(o.till > o.from)) die('A path must go from a smaller to a larger number.');
            }
            if (!T.some(q => q === 'color' || COL[q])) o.color = 'yellow';
          }
          const spot = c => {
            const x = +word('a number');
            if (!(x >= c.x0 && x <= c.x1)) die(`Use a number from ${c.x0} to ${c.x1}, because that is what the graph shows.`);
            return x;
          };
          if (v === 'curve') {
            const data = isData(i);
            if (data) {
              i++;
              useData(o);
            }
            const w = data ? null : T[i++];
            if (!data && !w?.q) die('A curve needs a formula in quotes, like: curve k "x + 1" on g');
            const c = host({ of: ['graph'], like: data ? 'curve k from d year cost on g' : 'curve k "x + 1" on g' }, 'on');
            Object.assign(o, { x0: c.x0, x1: c.x1, fixed: true });
            try {
              if (!data) sample(o, w.q);
            } catch {
              die(`Can't read the formula "${w.q}".`);
            }
          }
          if (v === 'point' || v === 'tangent') {
            const c = host(
              { of: v === 'point' ? ['graph', 'curve', 'plane', 'space', 'path'] : ['graph', 'curve'], like: `${v} p on g at 1` },
              'on',
              'to',
              'of',
            );
            if (word('"at"') !== 'at') die(`Write it like: ${v} p on g at 1`);
            if (c.type === 'plane') {
              const [n, k] = numbersFrom(T, i);
              if (n.length !== 2) die(`On a plane, a point needs two numbers, like: point ${o.id} on ${c.id} at 2 1`);
              i = k;
              o.pts = [n];
            } else if (c.type === 'space') o.xyz = three('point p on w at 1 2 0');
            else if (c.type === 'path') {
              o.at = amount();
              if (!(o.at >= c.from - 1e-9 && o.at <= c.till + 1e-9))
                die(`Use a number from ${+c.from.toFixed(2)} to ${+c.till.toFixed(2)}, because that is where the path goes.`);
            } else o.at = spot(c);
            if (!T.some(q => q === 'color' || COL[q])) o.color = c.type === 'path' ? 'red' : 'yellow';
          }
          if (v === 'area') {
            const c = host({ of: ['graph', 'curve'], like: 'area a under g from 0 to 2' }, 'under', 'of');
            if (word('"from"') !== 'from') die('Write it like: area a under g from 0 to 2');
            o.from = spot(c);
            if (word('"to"') !== 'to') die('Write it like: area a under g from 0 to 2');
            o.till = spot(c);
            if (!(o.till > o.from)) die('The area must go from a smaller to a larger number.');
            o.bars = 0;
            if (T[i] === 'in') {
              i++;
              o.bars = +word('a number');
              if (T[i] === 'bars') i++;
              if (!(Number.isInteger(o.bars) && o.bars >= 1 && o.bars <= 200))
                die('Use 1 to 200 bars, like: area a under g from 0 to 2 in 8 bars');
            }
            if (!T.some(q => q === 'color' || COL[q])) o.color = 'green';
          }
          if (v === 'vector') {
            const xy = [];
            while (typeof T[i] === 'string' && T[i] !== 'on' && xy.length < 3) xy.push(+T[i++].replace(/[()]/g, ''));
            if (xy.length < 2 || xy.some(Number.isNaN)) die('A vector needs its numbers first, like: vector v 2 1 on p');
            [o.vx, o.vy, o.vz] = xy;
            const c = host({ of: ['plane', 'space'], like: 'vector v 2 1 on p' }, 'on');
            if (xy.length !== (c.type === 'space' ? 3 : 2))
              die(
                c.type === 'space'
                  ? 'In a space, a vector needs three numbers, like: vector v 1 2 2 on w'
                  : 'On a plane, a vector needs two numbers, like: vector v 2 1 on p',
              );
            if (!T.some(q => q === 'color' || COL[q])) o.color = 'yellow';
          }
          if (v === 'numberline') {
            o.x0 = 0;
            o.x1 = 10;
          }
          if (v === 'dots') i = setDots(o, T, i);
          if (v === 'model') {
            const w = T[i++];
            if (!w?.q?.trim()) die('A model needs a name in quotes, like: model m "car.glb"');
            setModel(o, w.q.trim());
          }
          if (v === 'icon' || v === 'image') {
            const w = T[i++];
            if (!w?.q?.trim())
              die(
                v === 'icon'
                  ? 'An icon needs a name in quotes, like: icon i "sun"'
                  : 'An image needs a file name in quotes, like: image p "photo.png"',
              );
            v === 'icon' ? setIcon(o, w.q) : setPicture(o, w.q.trim());
            if (v === 'icon' && ICON_COLORS[o.name]) o.color = ICON_COLORS[o.name];
          }
          let mark,
            fromFile = 0;
          while (i < T.length) {
            const w = T[i];
            if (typeof w === 'string' && COL[w]) {
              /* "square s red" means the same as "square s, color red" */
              i++;
              o.color = w;
              o.painted = true;
            } else if (o.how && ['double', 'slowing', 'falling'].includes(w)) {
              if (!{ pendulum: ['double', 'slowing'], spring: ['slowing'], balls: ['falling'] }[v]?.includes(w))
                die(`"${w}" doesn't fit ${v}.`);
              i++;
              o.how[w] = true;
            } else if (v === 'pendulum' && (w === 'length' || w === 'angle')) {
              i++;
              const n = +String(word('a number')).replace(/°|deg(rees)?$/, '');
              if (w === 'length' && !(n >= 0.2 && n <= 2.5)) die('The length must be from 0.2 to 2.5 metres.');
              if (w === 'angle' && !(Math.abs(n) >= 1 && Math.abs(n) <= 179)) die('The angle must be from 1 to 179 degrees.');
              if (/^(degrees?|deg|m|metres?|meters?)$/.test(T[i])) i++;
              o.how[w] = n;
            } else if (w === 'filled' && (SHAPES.includes(v) || o.pts)) {
              i++;
              o.fill = 1;
            } else if (Object.hasOwn(FINISHES, w) && (SOLIDS.includes(v) || v === 'model' || v === 'surface' || o.parts)) {
              i++;
              o.finish = w;
            } else if ((w === 'length' && v === 'line' && !joins) || (w === 'degrees' && v === 'angle')) {
              i++;
              o.measure = true;
            } else if (w === 'numbers' && (v === 'graph' || v === 'space')) {
              i++;
              o.numbers = true;
            } else if (
              (w === 'on' || w === 'in') &&
              (SOLIDS.includes(v) || v === 'model' || SOLIDS.includes(o.parts?.[0].type))
            ) {
              i++;
              const c = known(word('the name of a space'));
              if (c.type !== 'space') die(`${say(c)} is flat. 3D things go on a space, like: ${v} k on w at 1 2`);
              o.of = c.id;
              o.spot = T[i] === 'at' ? spotIn(c) : [0, 0];
            } else if (w === 'z' && v === 'space') {
              i++;
              if (T[i] === 'from') i++;
              o.z0 = +word('a number');
              if (word('"to"') !== 'to') die('Write it like: z -1 to 5');
              o.z1 = +word('a number');
              if (!(o.z1 > o.z0)) die('The z range must go from a smaller to a larger number.');
            } else if (w === 'y' && v === 'graph') {
              i++;
              if (T[i] === 'from') i++;
              const low = +word('a number');
              if (word('"to"') !== 'to') die('Write it like: y -2 to 6');
              const high = +word('a number');
              if (!(high > low)) die('The y range must go from a smaller to a larger number.');
              Object.assign(o, { y0: low, y1: high, fixed: true });
            } else if (w.q !== undefined && v === 'table') {
              i++;
              setTable(o, w.q);
            } else if (w.q !== undefined && counts) {
              i++;
              o.unit = w.q;
              o.text += w.q;
            } else if (w.q !== undefined && v === 'bars') {
              i++;
              setBars(o, w.q);
            } else if (w === 'mark' && v === 'numberline') {
              i++;
              mark = +word('a number');
            } else if (w.q !== undefined && (v === 'text' || v === 'graph')) {
              i++;
              if (v === 'text') o.text = eq ? w.q : pretty(w.q);
              else formulaText = w.q;
            } else if (isData(i) && ['table', 'bars', 'graph'].includes(v)) {
              i++;
              fromFile = i;
              useData(o);
            } else if (w === 'color') {
              i++;
              const c = word('a color');
              if (!COL[c]) die(`No color "${c}".${near(c, Object.keys(COL)) || ' Use ' + Object.keys(COL).join(', ') + '.'}`);
              o.color = c;
              o.painted = true;
            } else if (w === 'size') {
              i++;
              const s = +word('a number');
              o.size = s;
            } else if (w === 'from' && (v === 'graph' || v === 'numberline' || v === 'plane' || v === 'space')) {
              i++;
              const a = amount();
              if (word('"to"') !== 'to') die('Write it like: from -3 to 3');
              const b = amount();
              if (!(b > a)) die('The range must go from a smaller to a larger number.');
              o.x0 = a;
              o.x1 = b;
            } else if (['at', 'above', 'below', 'left', 'right', 'inside'].includes(w)) {
              if (isLine(o))
                die(`${/^[aeiou]/.test(v) ? 'An' : 'A'} ${v} has no place of its own. It goes with what it belongs to.`);
              o.rel = position();
            } else
              die(
                `"${w.q ?? w}" doesn't fit here.${typeof w === 'string' ? near(w, ['color', 'size', 'mark', 'from', 'above', 'below', 'left', 'right', 'inside', 'at']) : ''}`,
              );
          }
          if (v === 'text' && !o.text) die(eq ? 'An equation needs a formula in quotes.' : 'Text needs words in quotes.');
          if (eq) equation(o.text, 84);
          if (v === 'graph') {
            if (!formulaText && !fromFile) die('A graph needs a formula in quotes, like "x^2".');
            try {
              if (!fromFile) sample(o, formulaText);
            } catch {
              die(`Can't read the formula "${formulaText}".`);
            }
          }
          if (v === 'space') {
            if (!(o.x0 < 0 && o.x1 === -o.x0 && o.x1 <= 50))
              die('A space goes the same way in both directions, like: from -3 to 3. Set the height with: z -1 to 5');
            if (o.z0 === null) Object.assign(o, { z0: o.x0, z1: o.x1 });
          }
          if (v === 'plane' && !(o.x0 < 0 && o.x1 === -o.x0 && o.x1 <= 20))
            die('A plane goes the same way in both directions, up to 20, like: from -4 to 4');
          if (v === 'table' && !o.rows) die('A table needs its contents in quotes, like: table t "Name, Age; Ana, 30"');
          if (v === 'bars' && !o.vals) die('Bars need names and numbers in quotes, like: bars b "Mon 3, Tue 5"');
          if (SOLIDS.includes(o.parts?.[0].type)) {
            /* an object with 3D parts becomes a model of its own */
            o.model = assembled(o.parts, c => rgb(skin.colors[c ?? o.color]));
            Object.assign(o, { type: 'model', name: `${line} ${L}`, painted: false });
            delete o.parts;
          }
          if (o.how) Object.assign(o, { sim: simulate(v, o.how), clock: 0 });
          if (o.spot) Object.assign(o, { big: o.size, size: 1 });
          checkSize(o.big ?? o.size, o);
          if (mark !== undefined) setMark(o, mark);
          setSize(o);
          st.set(id, o);
          recent = id;
          return;
        }
        if (!VERBS.includes(v)) die(`Unknown word "${v}".${near(v, [...TYPES, ...VERBS])}`);
        if (v === 'say') {
          const w = T[i++],
            words = w?.q?.trim();
          if (!words) die('Narration needs words in quotes, like: say "Hello"');
          if (wrap(words).length > F.capLines) die('This narration is too long for the captions. Split it into two say lines.');
          const c = cues.at(-1);
          if (c && c.end > t) t = c.end;
          cues.push({ t0: t, end: t + Math.max(1.4, words.length / 14 + 0.5), text: words, line: L });
          if (T[i]) add(L, 'Extra words after the narration are ignored.');
          return;
        }
        const about = T.slice(i).filter(w => st.has(w));
        if (about.length) recent = ['draw', 'show', 'fade'].includes(v) ? about.at(-1) : about[0];
        layout(st);
        const last =
          together && !fresh && steps.length && steps.at(-1).v !== 'wait' && (cues.at(-1)?.t0 ?? 0) <= steps.at(-1).t0
            ? steps.pop()
            : null;
        if (last) t = last.t0;
        const a = last ? last.a : st,
          b = clone(),
          pen = last ? last.line : L;
        let dur = 1,
          hold = 0.35,
          flash = null,
          orbit = null;
        const camA = last ? last.camA : view(st, cam);
        /* the named 3D things, or all that are on screen */
        const solidsIn = ids => {
          const list =
            ids.length && !(ids.length === 1 && ids[0] === 'all')
              ? ids.map(w => seenObj(w))
              : [...b.values()].filter(o => o.alpha && is3D(o) && !o.spot);
          if (!list.length) die('There is nothing 3D on screen yet.');
          const held = list.find(o => o.spot);
          if (held) die(`The camera turns the whole space. Use its name instead: ${held.of}`);
          const flat = list.find(o => !is3D(o));
          if (flat) die(`${say(flat)} is flat. This works on 3D shapes and models.`);
          return list;
        };
        /* a thing that changes before it was shown simply appears, along with what it belongs to */
        const seenObj = id => {
          const o = known(id, b);
          for (let q = o; q; q = b.get(q.of)) if (!q.alpha) Object.assign(q, { alpha: 1, sudden: pen });
          for (const end of o.type === 'arrow' ? [o.from, o.to] : []) b.get(end).alpha = 1;
          return o;
        };
        if (v === 'wait') {
          dur = T[i] === undefined ? 1 : +T[i++];
          if (!(dur > 0 && dur <= 60)) die('Wait needs seconds, like: wait 2');
          hold = 0;
        } else if (['draw', 'show', 'fade'].includes(v)) {
          /* "draw c below t" gives a place while drawing */
          const at =
              v === 'fade'
                ? -1
                : T.findIndex(
                    (w, k) => k > i && !b.has(w) && ['at', 'above', 'below', 'left', 'right', 'inside', 'to'].includes(w),
                  ),
            ids = T.slice(i, at < 0 ? T.length : at).filter(w => w !== 'and');
          i = T.length;
          if (!ids.length) die(`Say what to ${v}.`);
          if (at > 0) {
            const o = known(ids.at(-1), b);
            i = at;
            if (isLine(o)) die(`${say(o)} has no place of its own. It goes with what it belongs to.`);
            o.rel = position();
            if (o.rel.ref === o.id) die('That would place it next to itself.');
          }
          let chars = 0;
          for (const w of ids) {
            if (w.q !== undefined) die('Use the name of the text, not its words.');
            if (v === 'fade') {
              const o = known(w, b);
              o.alpha = 0;
              /* what belongs to a graph or a plane leaves with it */
              for (let k = 0; k < 3; k++)
                for (const q of b.values())
                  if (
                    (q.of && !b.get(q.of).alpha && q.type !== 'radius') ||
                    (q.type === 'text' &&
                      q.alpha &&
                      b.get(q.rel?.ref)?.of &&
                      !b.get(q.rel.ref).alpha &&
                      b.get(q.rel.ref).type !== 'radius')
                  )
                    q.alpha = 0;
            } else {
              const o = known(w, b);
              if (o.alpha === 1) add(L, `${say(o)} is already on screen.`);
              for (const d of o.type === 'arrow' ? [o.from, o.to] : [o.of])
                if (d && !b.get(d).alpha && !ids.includes(d)) add(L, `${say(o)} needs ${say(b.get(d))} on screen first.`);
              o.alpha = 1;
              if (v === 'draw' && o.type !== 'text') o.pen = pen;
              chars += o.type === 'text' ? o.text.length : 0;
            }
          }
          dur = v === 'draw' ? 1.2 : 0.7;
          hold = v === 'fade' ? 0.1 : 0.35 + chars * 0.035;
        } else if (typeof T[i] === 'string' && b.get(T[i].split('.')[0])?.parts && T[i].includes('.')) {
          /* one part of an object that the script defined */
          const [name, piece] = T[i++].split('.'),
            o = seenObj(name),
            k = o.parts.findIndex(q => q.name === piece),
            names = o.parts.map(q => q.name).filter(Boolean);
          if (k < 0)
            die(
              `${say(o)} has no part called "${piece}".${near(piece, names) || (names.length ? ` It has ${names.join(', ')}.` : '')}`,
            );
          const q = { ...o.parts[k] },
            portion = () => {
              const w = word('a share, like 30%');
              return /^-?[\d.]+%?$/.test(w)
                ? parseFloat(w) / (w.endsWith('%') ? 100 : 1)
                : die('Use a share of the object, like 30%');
            };
          if (T[i] === 'to' && v !== 'move') i++;
          if (v === 'color') {
            q.color = word('a color');
            if (!COL[q.color]) die(`No color "${q.color}".${near(q.color, Object.keys(COL))}`);
          } else if (v === 'rotate') {
            const turn = parseFloat(word('a number of degrees'));
            if (!(Math.abs(turn) <= 7200)) die(`Say how many degrees, like: rotate ${name}.${piece} 90`);
            q.turn += (turn * Math.PI) / 180;
            if (/^(degrees?|deg|°)$/.test(T[i])) i++;
          } else if (v === 'move') {
            const by = word('"to" or "by"');
            if (by !== 'to' && by !== 'by') die(`Write it like: move ${name}.${piece} to 50% 20%`);
            const [x, y] = [portion(), portion()];
            Object.assign(q, by === 'to' ? { x, y } : { x: q.x + x, y: q.y + y });
          } else if (v === 'resize') {
            const w = portion(),
              h = T[i] === 'by' ? (i++, portion()) : (q.h / q.w) * w;
            Object.assign(q, { w, h });
          } else if (v === 'dim') q.k = portion();
          else if (v === 'fade') q.k = 0;
          else if (v === 'show' || v === 'draw') q.k = 1;
          else die(`"${v}" works on the whole object, not on one part. Use ${name}.`);
          o.parts = o.parts.map((r, n) => (n === k ? q : r));
        } else if (v === 'run') {
          const ids = [];
          while (typeof T[i] === 'string') ids.push(T[i++]);
          const list = ids.filter(w => w !== 'and').map(w => seenObj(w));
          if (!list.length) die('Say what to run, like: run s for 6');
          const still = list.find(o => !o.sim);
          if (still) die(`${say(still)} doesn't move by itself. Only ${WORLDS.join(', ')} can run.`);
          dur = 5;
          if (feel === 'smooth') feel = 'linear';
          ran = list;
        } else if (v === 'highlight') {
          const o = seenObj(word('a name'));
          if (o.type !== 'code') die('Only code has lines to highlight, like: highlight c 2 to 3');
          if (T[i] === 'line' || T[i] === 'lines') i++;
          if (T[i] === 'all') {
            i++;
            o.focus = null;
          } else {
            const from = +word('a line number'),
              to = T[i] === 'to' ? (i++, +word('a line number')) : from;
            if (!(from >= 1 && to >= from && to <= o.code.length)) die(`This code has lines 1 to ${o.code.length}.`);
            o.focus = [from - 1, to - 1];
          }
          dur = 0.6;
          hold = 0.6;
        } else if (v === 'light') {
          const at = T.indexOf('from', i),
            ids = T.slice(i, at < 0 ? T.length : at).filter(w => w !== 'and'),
            side = T[at + 1];
          i = T.length;
          if (at < 0 || !Object.hasOwn(LAMPS, side ?? ''))
            die(`Say where the light comes from, like: light k from left. Use ${Object.keys(LAMPS).join(', ')}.`);
          for (const o of solidsIn(ids)) o.lamp = LAMPS[side];
          dur = 1.2;
        } else if (v === 'move') {
          const o = seenObj(word('a name'));
          const free = o.spot || o.xyz || (o.type === 'point' && o.pts);
          if (o.type === 'point' && o.pts) {
            const [n, k] = numbersFrom(T, T[i] === 'to' ? i + 1 : i);
            if (n.length !== 2) die(`Write it like: move ${o.id} to 3 1`);
            i = k;
            o.pts = [n];
            dur = 1.4;
          } else if (o.spot || o.xyz) {
            const c = b.get(o.of);
            if (T[i] === 'along' || (T[i] === 'back' && T[i + 1] === 'along')) {
              const back = T[i++] === 'back';
              if (back) i++;
              const h = known(word('the name of a path'), b);
              if (h.type !== 'path' || h.of !== o.of)
                die(`It can only follow a path in the same space, like: move ${o.id} along h`);
              if (!o.spot) die(`To move a point along a path, put it on the path: point p on ${h.id} at 0`);
              const [start, end] = back ? [h.till, h.from] : [h.from, h.till];
              Object.assign(o, { track: { pos: h.pos, start, end, line: steps.length + t }, spot: h.pos(end) });
              dur = 2.4;
            } else {
              if (T[i] === 'by') die(`In a space, say where it goes, like: move ${o.id} to 1 2 0`);
              const spot = spotIn(c);
              if (o.xyz && spot.length < 3) die(`A point needs three numbers, like: move ${o.id} to 1 2 0`);
              Object.assign(o, o.xyz ? { xyz: spot } : { spot });
              dur = 1.4;
            }
          } else if (isLine(o))
            die(
              o.of
                ? 'It moves with what it belongs to. To slide it along, use: turn p into 3'
                : 'Move the shapes it joins instead.',
            );
          if (free);
          else if (T[i] === 'by') {
            /* a distance from where it is now */
            i++;
            const by = [T[i++], T[i++]].map(q => (/^-?[\d.]+%$/.test(q) ? parseFloat(q) / 100 : NaN));
            if (by.some(Number.isNaN)) die('A distance needs two percentages, right and down, like: move c by 20% -10%');
            if (!st.get(o.id).alpha) layout(b);
            o.rel = { xy: [o.x / W + by[0], o.y / H + by[1]] };
          } else if (T[i] === 'along' || (T[i] === 'back' && T[i + 1] === 'along')) {
            const back = T[i++] === 'back';
            if (back) i++;
            const h = known(word('the name of a path'), b);
            if (h.type !== 'path') die('Things move along a path, like: move c along h');
            o.rel = { along: h.id, back };
          } else o.rel = position();
          for (let r = o.rel?.ref, k = 0; r && k < 50; k++) {
            if (r === o.id) die('That would place it next to itself.');
            const q = b.get(r);
            r = q.rel?.ref || q.of || (q.from === o.id || q.to === o.id ? o.id : null);
          }
          if (!free) dur = 1.2;
        } else if (v === 'turn') {
          const o = seenObj(word('a name'));
          if (word('"into"') !== 'into') die('Write it like: turn c into square');
          const w = T[i++];
          dur = 1.4;
          const range = () => {
            const c = hostOf(b, o);
            return x =>
              x >= c.x0 && x <= c.x1 ? x : die(`Use a number from ${c.x0} to ${c.x1}, because that is what the graph shows.`);
          };
          if (MARKS.includes(o.type)) {
            if (w?.q === undefined) die(`Say which part it goes to, like: turn ${o.id} into "2x"`);
            o.part = w.q;
            o.nth = /^\d+$/.test(T[i]) ? +T[i++] : undefined;
            checkPart(o, b.get(o.of));
            dur = 1;
          } else if (o.type === 'field' || o.type === 'flow') {
            const c = b.get(o.of);
            if (!w?.q) die(`Write it like: turn ${o.id} into "x, -y"`);
            setField(o, w.q, c.type === 'space' ? 3 : 2, c.x1);
            dur = 1.8;
          } else if (o.type === 'point' && o.pts) {
            const [n, k] = numbersFrom(T, i - 1);
            if (n.length !== 2) die(`Write it like: turn ${o.id} into 3 1`);
            i = k;
            o.pts = [n];
          } else if (o.type === 'polygon' && o.pts) {
            if (!w?.q) die(`Give the new corners, like: turn ${o.id} into "0 0, 2 0, 2 2"`);
            o.pts = cornersFrom(w.q, o.pts[0].length);
          } else if (o.pts) {
            const size = o.pts[0].length,
              [from, j] = numbersFrom(T, i - 1),
              [to, k] = numbersFrom(T, j + 1);
            if (from.length !== size || to.length !== size || T[j] !== 'to')
              die(`Write it like: turn ${o.id} into ${size === 3 ? '0 0 0 to 1 1 2' : '0 0 to 4 1'}`);
            i = k;
            o.pts = o.type === 'angle' ? [o.pts[0], from, to] : [from, to];
          } else if (o.type === 'code') {
            const text = extra.body ?? w?.q?.replace(/\\n/g, '\n');
            if (text === undefined) die(`Put the new code on the lines below, like: turn ${o.id} into code`);
            const lang = extra.body !== undefined && typeof T[i] === 'string' ? T[i++] : o.lang;
            setCode(o, text, lang);
            setSize(o);
            hold = 0.6;
          } else if (o.parts) {
            if (!defs.has(w)) die(`${say(o)} can turn into another object that you defined, like: turn ${o.id} into ${o.kind}`);
            o.parts = built(w);
            o.kind = w;
            if (SOLIDS.includes(o.parts[0].type)) die('A flat object can only turn into another flat one.');
          } else if (o.num !== undefined) {
            setNumber(o, w);
            dur = 1.6;
          } else if (o.type === 'point' && o.xyz) {
            o.xyz = [w, T[i++], T[i++]].map(q => (typeof q === 'string' ? +q.replace(/[()]/g, '') : NaN));
            if (o.xyz.some(Number.isNaN)) die('Write it like: turn p into 1 2 0');
            dur = 1.6;
          } else if (o.type === 'point' && b.get(o.of).type === 'path') {
            const c = b.get(o.of);
            try {
              o.at = formula(String(w), [])(0);
            } catch {
              die('Write it like: turn p into 3');
            }
            if (!(o.at >= c.from - 1e-9 && o.at <= c.till + 1e-9))
              die(`Use a number from ${+c.from.toFixed(2)} to ${+c.till.toFixed(2)}, because that is where the path goes.`);
            dur = 2.4;
          } else if (o.type === 'point' || o.type === 'tangent') {
            o.at = range()(+w);
            dur = 2;
          } else if (o.type === 'area') {
            const ok = range(),
              from = ok(+w);
            if (T[i++] !== 'to') die('Write it like: turn a into 0 to 3');
            const till = ok(+T[i++]);
            if (!(till > from)) die('The area must go from a smaller to a larger number.');
            Object.assign(o, { from, till });
          } else if (o.type === 'vector') {
            const xy = [w, T[i++], ...(o.vz === undefined ? [] : [T[i++]])].map(q =>
              typeof q === 'string' ? +q.replace(/[()]/g, '') : NaN,
            );
            if (xy.some(Number.isNaN)) die(`Write it like: turn v into ${o.vz === undefined ? '3 1' : '3 1 2'}`);
            [o.vx, o.vy, o.vz] = xy;
          } else if (
            ['bars', 'table', 'graph', 'curve'].includes(o.type) &&
            (sheets.has(w) || (w === 'from' && sheets.has(T[i])))
          ) {
            if (w !== 'from') i--;
            const { x0, x1 } = o;
            useData(o);
            if (o.type === 'graph') Object.assign(o, { x0: Math.min(x0, o.x0), x1: Math.max(x1, o.x1) });
            if (o.type === 'table') setSize(o);
          } else if (w?.q !== undefined) {
            if (o.type === 'graph' || o.type === 'curve') Object.assign(o, { spots: null, labels: null });
            if (o.type === 'text') {
              if (!w.q.trim()) die('Put the new words in quotes.');
              if (o.math) equation(w.q, 84);
              o.text = o.math ? w.q : pretty(w.q);
              for (const q of b.values())
                if (q.alpha && MARKS.includes(q.type) && q.of === o.id && q.part) {
                  if (o.math ? spot(o.text, 84, q.part, q.nth) : o.text.split(q.part).length > (q.nth ?? 1)) continue;
                  q.alpha = 0;
                  for (const t of b.values()) if (t.type === 'text' && t.rel?.ref === q.id) t.alpha = 0;
                }
              dur = 0.8;
              hold = 0.35 + w.q.length * 0.035;
            } else if (o.type === 'icon') setIcon(o, w.q);
            else if (o.type === 'model') setModel(o, w.q.trim());
            else if (o.type === 'image') {
              setPicture(o, w.q.trim());
              setSize(o);
            } else if (o.type === 'bars') setBars(o, w.q);
            else if (o.type === 'table') {
              setTable(o, w.q);
              setSize(o);
            } else if (o.type === 'surface') setSurface(o, w.q);
            else if (o.type === 'path') setPath(o, w.q, hostOf(b, o).type === 'space' ? 3 : 2);
            else if (o.type === 'graph' || o.type === 'curve') {
              try {
                sample(o, w.q);
              } catch {
                die(`Can't read the formula "${w.q}".`);
              }
            } else die('Only text, equations, graphs, bars, icons, images and models can turn into something in quotes.');
          } else if (o.type === 'numberline') setMark(o, w === undefined ? NaN : +w);
          else if (o.type === 'dots') {
            i = setDots(o, T, i - 1);
            setSize(o);
          } else {
            const forms = [...SHAPES, ...SOLIDS];
            if (o.spot) {
              if (!SOLIDS.includes(o.type)) die('Only shapes can turn into shapes.');
              if (!SOLIDS.includes(w)) die(`In a space, turn it into ${SOLIDS.join(', ')}.${near(String(w), SOLIDS)}`);
            }
            if (!forms.includes(o.type)) die('Only shapes can turn into shapes.');
            const to = forms.includes(w) ? w : null;
            if (!to) die(`Turn it into ${forms.join(', ')}.${near(w || '', forms)}`);
            if ([...b.values()].some(q => q.of === o.id && q.type === 'radius' && q.alpha) && to !== 'circle')
              die('Fade its radius first.');
            const s = 360 * Math.min(o.size * K, (W - 100) / (to === 'rectangle' ? 576 : 360));
            if (o.u && to === 'rectangle') {
              o.w = Math.PI * o.R;
              o.h = o.R;
            } else {
              o.w = to === 'rectangle' ? s * 1.6 : s;
              o.h = s;
            }
            if (to === 'polygon') {
              o.sides = +T[i++];
              if (!(Number.isInteger(o.sides) && o.sides >= 3 && o.sides <= 24))
                die(`Say how many sides, like: turn ${o.id} into polygon 6`);
            }
            o.type = to;
            o.n = 0;
            o.u = 0;
          }
        } else if (v === 'cut') {
          const o = seenObj(word('a name'));
          if (T[i] === 'into') i++;
          if (o.type === 'area') {
            o.bars = +word('a number');
            if (T[i] === 'bars') i++;
            if (!(Number.isInteger(o.bars) && o.bars >= 1 && o.bars <= 200)) die('Use 1 to 200 bars, like: cut a into 30 bars');
          } else {
            if (o.type !== 'circle') die('Only a circle can be cut into slices, and only an area into bars.');
            const n = +word('a number');
            if (T[i] === 'slices') i++;
            if (!(n >= 6 && n <= 60 && n % 2 === 0)) die('Use an even number of slices from 6 to 60.');
            o.n = n;
            o.R = o.w / 2;
          }
          dur = 0.9;
        } else if (v === 'rearrange') {
          const o = seenObj(word('a name'));
          if (!o.n) die(`Cut ${say(o)} into slices first.`);
          if ([...b.values()].some(q => q.of === o.id && q.alpha)) die('Fade its radius first.');
          o.u = 1;
          o.w = (o.n + 1) * o.R * Math.sin(Math.PI / o.n);
          o.h = o.R;
          dur = 2.4;
        } else if (v === 'color') {
          const all = T.slice(i).filter(w => w !== 'and' && w !== 'to'),
            ids = all.filter(w => w.q === undefined),
            part = all.find(w => w.q !== undefined)?.q;
          i = T.length;
          const c = ids.pop();
          if (!COL[c]) die(`End with a color, like: color c red.${typeof c === 'string' ? near(c, Object.keys(COL)) : ''}`);
          if (!ids.length) die('Say what to color.');
          for (const w of ids) {
            const o = known(w, b);
            if (part === undefined) Object.assign(o, { color: c, painted: true });
            else {
              if (!o.math) die('Only an equation can have a part colored, like: color e "x^2" red');
              equation(part, 84);
              if (!has(o.text, part)) die(`"${part}" isn't in equation ${o.id}.`);
              o.tints = [...(o.tints ?? []), { part, color: skin.colors[c] }];
            }
          }
          dur = 0.8;
        } else if (v === 'resize') {
          const o = seenObj(word('a name'));
          if (T[i] === 'to') i++;
          const z = +word('a number');
          checkSize(z, o);
          if (isLine(o) && !o.spot) die('Resize what it belongs to instead.');
          if (o.n) die('Resize the circle before cutting it.');
          if (o.spot) o.big = z;
          else o.size = z;
          if (o.type !== 'text') setSize(o);
        } else if (v === 'rotate') {
          const o = seenObj(word('a name')),
            turn = parseFloat(word('a number of degrees'));
          if (/^(degrees?|deg|°)$/.test(T[i])) i++;
          if (!(Math.abs(turn) <= 3600)) die('Say how many degrees, like: rotate c 45. Use -45 to go the other way.');
          if (![...SHAPES, ...SOLIDS, 'icon', 'image', 'model', 'space', 'text', 'custom'].includes(o.type))
            die('Only shapes, icons, images, models and text can rotate.');
          if (o.n) die('Rotate the circle before cutting it.');
          let axis = 'z';
          if (T[i] === 'around') {
            i++;
            axis = word('x, y or z');
            if (!o.spot) die('Only things in a space can rotate around x, y or z.');
            if (!['x', 'y', 'z'].includes(axis)) die(`Say x, y or z, like: rotate ${o.id} 90 around x`);
          }
          if (o.spot) o.turns = [...(o.turns ?? []), [axis, (turn * Math.PI) / 180]];
          else o.yaw = (o.yaw || 0) + (turn * Math.PI) / 180;
        } else if (v === 'dim') {
          const w = T.at(-1),
            k = /^[\d.]+%$/.test(w) ? parseFloat(w) / 100 : +w,
            ids = T.slice(i, -1).filter(q => q !== 'and' && q !== 'to');
          i = T.length;
          if (!(k > 0 && k <= 1) || !ids.length) die('Say how visible it should be, like: dim c to 30%');
          for (const id of ids) seenObj(id).alpha = k;
          dur = 0.7;
        } else if (v === 'apply') {
          const w = T[i++],
            rows = w?.q?.split(';').map(q => q.trim().split(/[\s,]+/));
          if (rows?.length !== 2 || rows.some(q => q.length !== 2)) die('A matrix has two rows, like: apply "1 1; 0 1" to p');
          let m;
          try {
            m = rows.flat().map(q => formula(q)(0));
          } catch {
            die('A matrix holds four numbers, like: apply "1 1; 0 1" to p');
          }
          if (m.some(q => !Number.isFinite(q))) die('A matrix holds four numbers, like: apply "1 1; 0 1" to p');
          if (T[i] === 'to') i++;
          const o = seenObj(word('a name'));
          if (o.type !== 'plane') die('A matrix is applied to a plane, like: apply "1 1; 0 1" to p');
          o.m = times(m, o.m);
          dur = 2.4;
        } else if (v === 'zoom') {
          const way = word('"in" or "out"');
          if (way === 'out') cam = null;
          else if (way !== 'in') die('Write it like: zoom in on c, or: zoom out');
          else {
            if (T[i] === 'on' || T[i] === 'to') i++;
            const ids = T.slice(i).filter(w => w !== 'and' && w !== 'to');
            i = T.length;
            let z = null;
            if (ids.length > 1 && !Number.isNaN(+ids.at(-1)) && !b.has(ids.at(-1))) z = +ids.pop();
            if (!ids.length) die('Say what to zoom in on, like: zoom in on c');
            if (z !== null && !(z >= 1.1 && z <= 20)) die('Zoom from 1.1 to 20 times, like: zoom in on c 3');
            for (const w of ids) seenObj(w);
            cam = { ids, z };
          }
          dur = 1.6;
        } else if (v === 'pan') {
          if (T[i] === 'to') i++;
          const ids = T.slice(i).filter(w => w !== 'and');
          i = T.length;
          if (!ids.length) die('Say what to move the camera to, like: pan to s');
          if (!cam) die('Zoom in first. Then pan moves the camera to something else.');
          for (const w of ids) seenObj(w);
          /* stays as close as it was, but backs off if the new target wouldn't fit */
          cam = { ids, z: Math.min(camA.z, view(b, { ids }).z) };
          dur = 1.4;
        } else if (v === 'view') {
          const ids = T.slice(i).filter(w => w !== 'and' && w !== 'from');
          i = T.length;
          const name = ids.pop();
          if (!Object.hasOwn(VIEWS, name ?? ''))
            die(`End with a view, like: view k from top. Use ${Object.keys(VIEWS).join(', ')}.`);
          for (const o of solidsIn(ids)) {
            const to = VIEWS[name].yaw - CORNER.yaw,
              now = o.yaw || 0,
              whole = Math.PI * 2;
            o.yaw = to + Math.round((now - to) / whole) * whole;
            o.tilt = VIEWS[name].tilt;
          }
          dur = 1.4;
        } else if (v === 'orbit') {
          const ids = T.slice(i).filter(w => w !== 'and');
          i = T.length;
          const n = ids.length && !Number.isNaN(+ids.at(-1)) && !b.has(ids.at(-1)) ? +ids.pop() : 1;
          if (!(n > 0 && n <= 10)) die('Say how many times around, from 0.25 to 10, like: orbit k 2');
          const all = solidsIn(ids);
          for (const o of all) o.yaw = (o.yaw || 0) - n * Math.PI * 2;
          orbit = new Set(all.map(o => o.id));
          dur = Math.max(1.5, 4 * n);
        } else if (v === 'spin') {
          const o = seenObj(word('a name'));
          if (![...SHAPES, ...SOLIDS, 'icon', 'image', 'model', 'space', 'custom'].includes(o.type))
            die('Only shapes, icons, images and models can spin.');
          if (o.n) die('Spin the circle before cutting it.');
          const n = T[i] === undefined ? 1 : +T[i++];
          if (T[i] === 'times' || T[i] === 'time') i++;
          if (!(n > 0 && n <= 10)) die('Say how many turns, from 0.25 to 10, like: spin c 2');
          if (!is3D(o) && n % 0.5) die('Flat things need whole or half turns, like: spin c 2');
          if (o.spot) o.turns = [...(o.turns ?? []), ['z', n * Math.PI * 2]];
          else o.yaw = (o.yaw || 0) + n * Math.PI * 2;
          dur = Math.max(0.8, 2.4 * n);
        } else if (v === 'flash') {
          const ids = T.slice(i).filter(w => w !== 'and');
          i = T.length;
          if (!ids.length) die('Say what to flash.');
          for (const w of ids) seenObj(w);
          flash = new Set(ids);
          dur = 1;
        }
        if (i < T.length) {
          const x = T[i];
          add(L, `Extra words ignored from "${x.q ?? x}".`);
        }
        if (lasts) dur = lasts;
        /* a simulation goes on for as long as the line takes */
        for (const o of ran ?? []) o.clock += dur;
        /* each line keeps its own clock, so that things can start, last and move differently */
        const differs = (p, q, k) =>
            p[k] !== q[k] && !(typeof p[k] !== 'function' && JSON.stringify(p[k]) === JSON.stringify(q[k])),
          changed = skip => {
            const ids = new Set();
            for (const [id, o] of b) {
              const was = st.get(id);
              if (Object.keys(o).some(k => !skip.includes(k) && differs(o, was, k))) ids.add(id);
            }
            return ids;
          },
          touched = new Set([...changed([]), ...(flash ?? []), ...(orbit ?? [])]),
          mine = { at: delay, dur, feel, flash, orbit };
        dur = Math.max(delay + dur, last?.dur ?? 0);
        if (last) hold = Math.max(hold, last.hold);
        layout(b);
        const at = (t + dur).toFixed(1),
          V = [...b.values()].filter(o => o.alpha);
        for (const o of V) {
          if (isLine(o)) continue;
          const q = box(o),
            s = q[0] < -1 ? 'left' : q[2] > W + 1 ? 'right' : q[1] < -1 ? 'top' : q[3] > EDGE() + 1 ? 'bottom' : '';
          if (s)
            add(
              o.line,
              `${say(o)} ${s === 'bottom' && CAPS ? 'runs into the captions' : `runs off the ${s} edge`} at ${at}s. Make it smaller or move it.`,
            );
        }
        V.forEach((p, j) =>
          V.slice(j + 1).forEach(q => {
            if (clash(p, q)) add(q.line, `${say(q)} overlaps ${say(p)} at ${at}s. Move one, or fade the first.`);
          }),
        );
        const camB = view(b, cam),
          part = {
            ...mine,
            a: st,
            b,
            touched,
            /* what changed besides its place and angle */
            main: changed(['x', 'y', 'w', 'h', 'size', 'rel', 'yaw', 'tilt', 'pen']),
            camera: v === 'zoom' || v === 'pan',
            camA: last ? last.camB : camA,
            camB,
          },
          lines = [...(last?.lines ?? []), line];
        if (camB.z > 1.01 && (v === 'draw' || v === 'show'))
          for (const o of V)
            if (!a.get(o.id)?.alpha && (Math.abs(o.x - camB.x) * camB.z > W / 2 || Math.abs(o.y - camB.y) * camB.z > H / 2))
              add(L, `${say(o)} is outside what the camera shows. Zoom out first.`);
        steps.push({
          t0: t,
          dur,
          hold,
          a,
          b,
          parts: [...(last?.parts ?? []), part],
          line: pen,
          lines,
          text: lines.slice(0, 2).join(', ') + (lines.length > 2 ? `, and ${lines.length - 2} more` : ''),
          v,
          camA,
          camB,
        });
        t += dur + hold;
        st = b;
      } catch (e) {
        add(L, e.message);
      }
    };
    const script = unroll(src.replace(/[“”„]/g, '"').split('\n'), add, { sheets, files: data });
    /* showing a thing one line before it is made works too: the two lines change places */
    script.forEach((q, i) => {
      const [type, name] = q.line.toLowerCase().split(/\s+/),
        early = script[i - 1];
      if (!early || !(TYPES.includes(type) || defs.has(type)) || !/^(with\s+)?(draw|show)\s/i.test(early.line)) return;
      const words = early.line.toLowerCase().split(/[\s,]+/);
      if (
        words.includes(name) &&
        !script
          .slice(0, i - 1)
          .some(o => o.line.toLowerCase().split(/\s+/)[1] === name && TYPES.includes(o.line.toLowerCase().split(/\s+/)[0]))
      )
        [script[i - 1], script[i]] = [q, early];
    });
    for (const { line, at, fresh, ...extra } of script) run(line, at, fresh, extra);
    const hidden = new Set();
    for (const s of steps)
      for (const o of s.b.values())
        if (o.alpha && o.color === skin.hides && ['text', 'arrow', 'line'].includes(o.type) && !hidden.has(o.id)) {
          hidden.add(o.id);
          add(
            o.line,
            `${say(o)} can't be seen, because it is ${o.color} on a ${o.color === 'white' ? 'light' : 'dark'} background. Leave the color out.`,
          );
        }
    const shown = new Set(steps.flatMap(s => [...s.b.values()].filter(o => o.alpha).map(o => o.id)));
    for (const o of st.values()) if (!shown.has(o.id)) add(o.line, `${say(o)} is made but never shown.`);
    if (cues.length) t = Math.max(t, cues.at(-1).end + 0.3);
    return {
      layout: probs.some(p => / at [\d.]+s\./.test(p.msg)),
      steps,
      cues,
      look,
      total: t,
      probs: probs.sort((a, b) => a.line - b.line),
    };
  }

  /* ---- drawing ---- */
  const radial = {
    circle: () => 0.5,
    square: (c, s) => 0.5 / Math.max(Math.abs(c), Math.abs(s)),
    triangle: (c, s) => Math.min(...[0.5 / s, 0.25 / (c - 0.5 * s), 0.25 / (-c - 0.5 * s)].filter(r => r > 0)),
  };
  radial.rectangle = radial.square;
  radial.polygon = (c, s, a, n) => {
    const one = (Math.PI * 2) / n,
      from = (((a + Math.PI / 2) % one) + one) % one;
    return (0.5 * Math.cos(one / 2)) / Math.cos(Math.min(from, one) - one / 2);
  };
  const outline = ({ type, sides }, w, h) =>
    Array.from({ length: 97 }, (_, i) => {
      /* the nearest points move onto the corners, so that they stay sharp */
      const corner = type === 'polygon' && Math.round((Math.round((i * sides) / 96) * 96) / sides) === i,
        a = (corner ? Math.round((i * sides) / 96) / sides : i / 96) * Math.PI * 2 - Math.PI / 2,
        c = Math.cos(a),
        s = Math.sin(a),
        r = radial[type](c, s, a, sides);
      return [c * r * w, s * r * h];
    });
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  /* colors as "#rrggbb" or "rgb(r, g, b)" */
  const blend = (a, b, p) => {
    const [x, y] = [a, b].map(c => (c[0] === '#' ? rgb(c) : c.match(/\d+/g).map(Number)));
    return `rgb(${x.map((v, i) => Math.round(lerp(v, y[i], p)))})`;
  };
  const mix = (a, b, p) => {
    const x = rgb(skin.colors[a]),
      y = rgb(skin.colors[b]);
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
  function slices(o, u, col) {
    const n = o.n,
      R = o.R,
      d = (Math.PI * 2) / n,
      half = n / 2;
    for (let i = 0; i < n; i++) {
      const low = i < half,
        th = (i + 0.5) * d,
        slot = low ? n - 2 - 2 * i : 2 * (i - half) + 1,
        q = low ? Math.PI / 2 : Math.PI * 1.5;
      const x = lerp(0, (slot - (n - 1) / 2) * R * Math.sin(d / 2), u),
        y = lerp(0, low ? -R / 2 : R / 2, u),
        a = lerp(th, q, u);
      g.beginPath();
      g.moveTo(x, y);
      g.arc(x, y, R, a - d / 2, a + d / 2);
      g.closePath();
      const base = g.globalAlpha;
      g.globalAlpha = base * (low ? 0.85 : 0.45);
      g.fillStyle = col;
      g.fill();
      g.globalAlpha = base;
      g.strokeStyle = skin.back.at(-1);
      g.lineWidth = 2;
      g.stroke();
    }
  }
  const drawWorld = worlds({ g, stroke, lerp, colors: () => skin.colors });
  function background(y = 0, h = H) {
    const [middle, edge] = skin.back;
    if (edge) {
      const fill = g.createRadialGradient(W / 2, H * 0.42, 0, W / 2, H * 0.42, Math.hypot(W, H) * 0.6);
      fill.addColorStop(0, middle);
      fill.addColorStop(1, edge);
      g.fillStyle = fill;
    } else g.fillStyle = middle;
    g.fillRect(0, y, W, h);
    if (!skin.squares) return;
    g.strokeStyle = skin.squares;
    g.lineWidth = 2;
    g.beginPath();
    for (let x = 50; x < W; x += 50) (g.moveTo(x, y), g.lineTo(x, y + h));
    for (let q = Math.ceil((y + 1) / 50) * 50; q < y + h; q += 50) (g.moveTo(0, q), g.lineTo(W, q));
    g.stroke();
  }
  const more = extras({ g, stroke, fitText, lerp, drawIcon, blend, colorOf: c => skin.colors[c] });
  function render(film, time, { width, hold } = {}) {
    const cv = g.canvas,
      pw = Math.round(width || (cv.clientWidth || W) * Math.min(globalThis.devicePixelRatio || 1, 2)),
      ph = Math.round((pw * H) / W);
    if (cv.width !== pw || cv.height !== ph) {
      cv.width = pw;
      cv.height = ph;
    }
    g.setTransform(cv.width / W, 0, 0, cv.width / W, 0, 0);
    g.globalAlpha = 1;
    skin = LOOKS[film.look] ?? LOOKS.dark;
    background();
    let s = film.steps[0];
    for (const x of film.steps) if (x.t0 <= time) s = x;
    const cue = film.cues?.findLast(c => c.t0 <= time);
    const words = captions && cue && (time < cue.end || hold === cue) ? cue.text : null;
    if (!s) {
      if (words) caption(words);
      return null;
    }
    const now = new Map();
    /* how far along something is that starts at "at" and lasts "dur" seconds */
    const progress = ({ at, dur, feel }) => {
      const raw = within((time - s.t0 - at) / dur);
      return { raw, p: EASES[feel](raw), dur };
    };
    /* what a thing is placed by moves on the same clock, so labels stay with their shape */
    const clockIn = (part, id) => {
      for (let q = id, k = 0; q && k < 20; k++) {
        if (part.touched.has(q)) return part;
        const o = part.b.get(q);
        q = o?.rel?.ref ?? (MARKS.includes(o?.type) ? o.of : null);
      }
      return { ...part, feel: 'smooth' };
    };
    /* changes that can't be added up, such as a new shape, play one after another. Those that overlap in time become one */
    const current = changes => {
      const runs = [];
      for (const c of changes) {
        const r = runs.at(-1);
        if (r && c.at < r.at + r.dur - 1e-6) {
          const from = Math.min(r.at, c.at);
          Object.assign(r, {
            b: c.b,
            dur: Math.max(r.at + r.dur, c.at + c.dur) - from,
            at: from,
            feel: c.feel === 'smooth' ? r.feel : c.feel,
          });
        } else runs.push({ ...c });
      }
      return runs.findLast(r => time - s.t0 >= r.at) ?? runs[0];
    };
    const PLACE = ['x', 'y', 'w', 'h'];
    for (const [id, end] of s.b) {
      const first = s.a.get(id) || end;
      let m = null,
        yaw = first.yaw || 0,
        tilt = first.tilt ?? CORNER.tilt,
        pulse = null,
        way = null;
      const changes = [];
      for (const part of s.parts) {
        const B = part.b.get(id);
        if (!B) continue;
        const A = part.a.get(id) ?? B,
          clock = clockIn(part, id),
          { raw, p } = progress(clock);
        /* every line adds its own movement, so a thing can grow while it moves and turn at another speed */
        if (A.alpha && !m) m = PLACE.map(k => A[k]);
        if (B.alpha && !A.alpha) {
          if (!m || raw > 0) m = PLACE.map(k => B[k]);
        } else if (A.alpha && B.alpha) PLACE.forEach((k, i) => (m[i] += (B[k] - A[k]) * p));
        const turn = (B.yaw || 0) - (A.yaw || 0);
        yaw += turn * (Math.abs(turn) > 7 ? lerp(raw, p, 0.4) : p);
        tilt += ((B.tilt ?? CORNER.tilt) - (A.tilt ?? CORNER.tilt)) * p;
        if (part.orbit?.has(id)) tilt += 0.45 * Math.sin(raw * Math.PI) ** 2;
        if (part.flash?.has(id) && raw > 0 && raw < 1) pulse = raw;
        if ((!way || raw > 0) && JSON.stringify(A.rel) !== JSON.stringify(B.rel)) way = { a: A, b: B, raw, p };
        if (part.main.has(id)) changes.push({ a: A, b: B, at: clock.at, dur: clock.dur, feel: clock.feel });
      }
      const spot = m ?? PLACE.map(k => end[k]);
      now.set(id, { ...Object.fromEntries(PLACE.map((k, i) => [k, spot[i]])), yaw, tilt, pulse, way, change: current(changes) });
    }
    /* a thing that doesn't change itself follows what it belongs to */
    for (const [id, o] of now) {
      const b = s.b.get(id),
        lead = o.change ?? now.get(b.of)?.change ?? clockIn(s.parts.at(-1), id),
        change = o.change ?? { a: s.a.get(id) || b, b };
      const [from, to] = [change.a, change.b].map(q => q.lamp ?? LIGHT);
      const way = from.map((v, k) => lerp(v, to[k], progress(lead).p)),
        long = from === to ? 1 : Math.hypot(...way) || 1;
      Object.assign(o, {
        lamp: way.map(v => v / long),
        a: change.a,
        b: change.b,
        type: change.b.type,
        n: change.b.n,
        ...progress(lead),
      });
    }
    const poseOf = ({ yaw, tilt }) => ({ yaw, tilt });
    /* a graph, plane or space part of the way through a change, and where something on it is right now */
    const hostNow = o => {
      const h = hostOf(s.b, o.b),
        q = now.get(h.id),
        p = within(q.p),
        half = { ...q.b, x: q.x, y: q.y, w: q.w, h: q.h, ...poseOf(q) };
      if (q.b.m) half.m = q.a.m.map((v, i) => lerp(v, q.b.m[i], p));
      if (q.b.y0 !== undefined) Object.assign(half, { y0: lerp(q.a.y0, q.b.y0, p), y1: lerp(q.a.y1, q.b.y1, p) });
      return half;
    };
    const numbersNow = o => {
      const p = within(o.p),
        host = now.get(o.b.of),
        q = within(host.p),
        /* where it is on the old host and on the new one */
        on = owner => {
          if (o.b.type === 'point' && !o.b.xyz && !o.b.pts) return where({ type: 'point', at: lerp(o.a.at, o.b.at, p) }, owner);
          const to = where(o.b, owner);
          return where(o.a, owner).map((v, i) => lerp(v, to[i], p));
        },
        to = on(host.b);
      return on(host.a).map((v, i) => lerp(v, to[i], q));
    };
    /* things on a curve or in a turning space don't move in straight lines, so their places are worked out again */
    if (s.v !== 'wait')
      for (const o of now.values())
        if (
          (o.b.spot || (CARRIED.includes(o.type) && o.b.of) || MARKS.includes(o.type) || o.way?.b.rel?.along) &&
          (o.a.alpha || o.b.alpha)
        ) {
          let x, y;
          if (MARKS.includes(o.type)) {
            const h = now.get(o.b.of),
              fs = lerp(h.a.fs, h.b.fs, within(h.p)),
              /* on the old and the new words, for the old and the new part */
              on = (words, q) => boxAround({ ...words, fs, x: h.x, y: h.y, w: h.w, h: h.h }, q),
              half = q => {
                const [A, B] = [on(h.a, q), on(h.b, q)];
                return A && B ? A.map((v, k) => lerp(v, B[k], within(h.p))) : (A ?? B);
              },
              [A, B] = [half(o.a), half(o.b)],
              box = A && B ? A.map((v, k) => lerp(v, B[k], within(o.p))) : (A ?? B);
            if (!box) continue;
            const spot = markPlace(o.b, box);
            [x, y] = [spot.x, spot.y];
            Object.assign(o, { w: spot.w, h: spot.h });
          } else if (o.b.spot) {
            const host = hostNow(o);
            [x, y] = fromUnit(host, seat(host, o, within(o.p)));
          } else if (o.way?.b.rel?.along) {
            /* travels the whole path, after a short glide to where it begins */
            const { a, b, raw, p } = o.way,
              way = s.b.get(b.rel.along),
              [from, to] = b.rel.back ? [way.till, way.from] : [way.from, way.till],
              host = hostNow({ b: way }),
              start = onStage(host, way.pos(from)),
              glide = a.alpha ? Math.max(0, 1 - raw * 5) ** 2 : 0;
            if (a.alpha && !raw) continue;
            [x, y] = onStage(host, way.pos(lerp(from, to, within(p)))).map((v, k) => v + ([a.x, a.y][k] - start[k]) * glide);
          } else if (!CARRIED.includes(o.type) || !o.b.of) continue;
          else [x, y] = onStage(hostNow(o), numbersNow(o));
          if (!Number.isFinite(x + y)) continue;
          const [dx, dy] = [x - o.x, y - o.y];
          Object.assign(o, { x, y });
          for (const q of now.values())
            if (q.b.rel?.ref === o.b.id && q.a.rel?.ref === o.b.id) Object.assign(q, { x: q.x + dx, y: q.y + dy });
        }
    const shots = s.parts.filter(q => q.camera).map(q => ({ a: q.camA, b: q.camB, at: q.at, dur: q.dur, feel: q.feel })),
      shot = current(shots) ?? { a: s.camA, b: s.camB, at: 0, dur: s.dur, feel: 'smooth' },
      lens = between(shot.a, shot.b, within(progress(shot).p));
    g.save();
    g.translate(W / 2, MID());
    g.scale(lens.z, lens.z);
    g.translate(-lens.x, -lens.y);
    g.lineCap = g.lineJoin = 'round';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    const order = [...now.values()].sort((x, y) => depth(x) - depth(y));
    for (const o of order) {
      const { a, b, raw } = o,
        p = within(o.p);
      if (!a.alpha && !b.alpha) continue;
      /* a space draws everything that is in it */
      if (b.of && hostOf(s.b, b).type === 'space') continue;
      const pen = !a.alpha && b.alpha && b.pen === s.line,
        part = pen ? p : 1,
        /* something that appears during a long movement fades in quickly at its start */
        fast = !a.alpha && b.sudden === s.line,
        al = pen ? 1 : within(lerp(a.alpha, b.alpha, fast ? Math.min(1, (raw * o.dur) / 0.5) : p)),
        col = mix(a.color, b.color, within(p));
      g.globalAlpha = al;
      g.strokeStyle = col;
      g.fillStyle = col;
      g.lineWidth = 7;
      g.save();
      if (skin.glow && !['text', 'space', 'plane', 'field', 'flow', 'code', 'table', 'image', 'model'].includes(b.type)) {
        /* shadows are measured in real pixels, so they have to grow with the picture */
        g.shadowColor = col;
        g.shadowBlur = (26 * cv.width) / W;
      }
      if (o.pulse !== null) {
        const z = 1 + Math.max(0.03, Math.min(0.14, (W - 20) / o.w - 1)) * Math.sin(o.pulse * Math.PI * 2) ** 2;
        g.translate(o.x, o.y);
        g.scale(z, z);
        g.translate(-o.x, -o.y);
      }
      if (b.type === 'text') {
        const lean = poseOf(o).yaw;
        if (lean) {
          g.translate(o.x, o.y);
          g.rotate(lean);
          g.translate(-o.x, -o.y);
        }
        const same = a.text === b.text && a.alpha && b.alpha,
          put = (q, k) => {
            if (k <= 0) return;
            g.globalAlpha = al * k;
            const fs = same ? lerp(a.fs, b.fs, p) : q.fs;
            if (q.math) {
              const e = equation(q.text, fs);
              g.textAlign = 'left';
              g.textBaseline = 'alphabetic';
              e.d(o.x - e.w / 2, o.y + (e.up - e.dn) / 2);
              g.textAlign = 'center';
              g.textBaseline = 'middle';
              return;
            }
            g.font = font(fs);
            q.lines.forEach((t, i) => g.fillText(t, o.x, o.y + fs * 0.04 + (i - (q.lines.length - 1) / 2) * fs * 1.15));
          };
        if (b.num !== undefined && a.alpha && a.num !== b.num) {
          const text = num(lerp(a.num, b.num, p), Math.max(a.dec, b.dec)) + (b.unit ?? '');
          put({ ...b, fs: lerp(a.fs, b.fs, p), lines: [p === 1 ? b.text : text] }, 1);
        } else if (a.math && b.math && ((a.text !== b.text && a.alpha && b.alpha) || a.tints || b.tints)) {
          const from = a.alpha ? a : b,
            to = b.alpha ? b : a;
          g.save();
          g.translate(o.x, o.y);
          g.textAlign = 'left';
          g.textBaseline = 'alphabetic';
          morph(from.text, from.fs, to.text, to.fs, p, al, { tints: [from.tints, to.tints], base: col, blend });
          g.restore();
        } else if (a.text !== b.text && a.alpha) {
          put(a, Math.max(0, 1 - p * 2));
          put(b, Math.max(0, p * 2 - 1));
        } else put(b, 1);
      } else if (b.type === 'radius' || b.type === 'arrow') {
        let e;
        if (b.type === 'radius') {
          const c = now.get(b.of);
          e = [c.x, c.y, c.x + c.w / 2, c.y];
        } else {
          const from = (a.alpha ? a : b).pad ?? [0, 0],
            to = (b.alpha ? b : a).pad ?? [0, 0];
          e = ends(now.get(b.from), now.get(b.to), [lerp(from[0], to[0], p), lerp(from[1], to[1], p)]);
        }
        const x = lerp(e[0], e[2], part),
          y = lerp(e[1], e[3], part);
        if (part > 0.01) {
          stroke(
            [
              [e[0], e[1]],
              [x, y],
            ],
            1,
          );
          if (b.type === 'arrow' && !b.plain) {
            const t = Math.atan2(e[3] - e[1], e[2] - e[0]),
              k = 26 * Math.min(1, part * 1.5);
            stroke(
              [
                [x - k * Math.cos(t - 0.5), y - k * Math.sin(t - 0.5)],
                [x, y],
                [x - k * Math.cos(t + 0.5), y - k * Math.sin(t + 0.5)],
              ],
              1,
            );
          } else if (b.type === 'radius') {
            g.beginPath();
            g.arc(e[0], e[1], 9, 0, 7);
            g.fill();
          }
        }
      } else if (b.type === 'graph') plots.graph(o, part, al, col, p);
      else if (MARKS.includes(b.type)) {
        g.translate(o.x, o.y);
        more.mark(o, part, al);
      } else if (b.sim) {
        g.translate(o.x, o.y);
        drawWorld(o, lerp(a.clock, b.clock, p), part, al, col);
      } else if (b.type === 'code') {
        g.translate(o.x, o.y);
        more.code(o, part, al, p);
      } else if (b.pts || b.type === 'field' || b.type === 'flow') {
        const h = hostNow(o),
          d = h.type === 'graph' ? inner(h, h.numbers) : h,
          at = v => onStage(h, v);
        if (!b.pts) {
          g.beginPath();
          g.rect(d.x - d.w / 2, d.y - d.h / 2, d.w, d.h);
          g.clip();
        }
        if (b.type === 'field') more.field(o, h, at, part, al, p);
        else if (b.type === 'flow') more.flow(o, at, time, part, al, p);
        else more.figure(o, at, part, al, p, h.m);
      } else if (b.type === 'plane') plots.plane(o, part, al, col, p);
      else if (b.type === 'table') {
        const old = a.alpha && b.alpha && a.rows !== b.rows;
        if (old && p < 0.5) plots.table({ ...o, b: a }, 1, al * (1 - p * 2), col, p);
        else plots.table(o, part, old ? al * (p * 2 - 1) : al, col, p);
      } else if (b.type === 'space')
        drawSpace(
          o,
          { ...hostNow({ b: { of: b.id } }), id: b.id },
          [...now.values()],
          s,
          (cv.width / W) * lens.z,
          width ? 1800 : 900,
        );
      else if (b.type === 'path' || (b.type === 'point' && s.b.get(b.of).type === 'path')) {
        const h = hostNow(o),
          d = h.type === 'graph' ? inner(h, h.numbers) : h;
        g.beginPath();
        g.rect(d.x - d.w / 2 - 20, d.y - d.h / 2 - 20, d.w + 40, d.h + 40);
        g.clip();
        g.globalAlpha = al;
        if (b.type === 'path') {
          const till = lerp(b.from, b.till, part),
            line = Array.from({ length: 241 }, (_, i) => {
              const t = lerp(b.from, till, i / 240),
                [A, B] = [a.pos(t), b.pos(t)];
              return onStage(
                h,
                A.map((v, k) => lerp(v, B[k], p)),
              );
            }).filter(q => q.every(Number.isFinite));
          if (line.length > 1) stroke(line, 1);
        } else {
          g.beginPath();
          g.arc(o.x, o.y, 15 * Math.min(1, part * 2), 0, 7);
          g.fill();
        }
      } else if (b.type === 'vector') plots.vector(o, now.get(b.of), part, al, p);
      else if (ON_GRAPH.includes(b.type)) {
        const on = now.get(b.of),
          host = on.type === 'curve' ? now.get(on.b.of) : on;
        if (b.type === 'curve') plots.curve(o, host, part, al, col, p);
        else plots[b.type](o, host, on.a.fn, on.b.fn, part, al, p);
      } else if (b.type === 'bars' || b.type === 'numberline' || b.type === 'dots') {
        g.translate(o.x, o.y);
        ({ bars: drawBars, numberline: drawNumbers, dots: drawDots })[b.type](o, a.alpha ? a : b, b, p, part, al, col);
      } else {
        g.translate(o.x, o.y);
        const flat = q => !is3D(q),
          { yaw, tilt } = poseOf(o);
        /* shapes that can't be blended point by point fade across instead */
        if (['icon', 'image', 'custom'].includes(b.type) || !flat(a) || !flat(b)) {
          const one = (q, k) => {
            if (k <= 0) return;
            g.save();
            if (flat(q)) g.rotate(yaw);
            if (q.type === 'custom')
              more.custom(
                a.kind === b.kind && a.parts.length === b.parts.length ? o : { ...o, a: q, b: q },
                outline,
                part,
                al * k,
                p,
              );
            else if (q.type === 'icon') drawIcon(q.name, o.w, al * k, col, part);
            else if (q.type === 'image') drawPicture(q, o.w, o.h, al * k * part);
            else if (q.type === 'model')
              drawModel(
                q,
                o.h,
                yaw + CORNER.yaw,
                tilt,
                q.painted ? col.match(/\d+/g).map(Number) : null,
                al * k,
                part,
                (cv.width / W) * lens.z,
                width ? 2000 : 1000,
                { light: o.lamp, finish: FINISHES[q.finish] ?? 0 },
              );
            else if (!flat(q) && q.finish && q.finish !== 'matte')
              drawModel(
                { id: q.id, name: q.type, model: solidModel(q.type) },
                o.h,
                yaw + CORNER.yaw,
                tilt,
                col.match(/\d+/g).map(Number),
                al * k,
                part,
                (cv.width / W) * lens.z,
                width ? 2000 : 1000,
                { light: o.lamp, finish: FINISHES[q.finish] },
              );
            else if (!flat(q))
              drawSolid(g, q.type, o.h, yaw + CORNER.yaw, tilt, col.match(/\d+/g).map(Number), al * k, part, o.lamp);
            else {
              const P = outline(q, o.w, o.h);
              g.globalAlpha = al * k * (q.fill ?? 0.22);
              g.beginPath();
              P.forEach((s, i) => (i ? g.lineTo(...s) : g.moveTo(...s)));
              g.fill();
              g.globalAlpha = al * k;
              stroke(P, 1);
            }
            g.restore();
          };
          if (a.type === b.type && a.name === b.name && a.kind === b.kind && a.parts?.length === b.parts?.length) one(b, 1);
          else {
            one(a, 1 - p);
            one(b, p);
          }
          g.restore();
          continue;
        }
        g.rotate(yaw);
        const solid = k => {
          const A = outline(a, o.w, o.h),
            B = outline(b, o.w, o.h),
            P = A.map((q, i) => [lerp(q[0], B[i][0], p), lerp(q[1], B[i][1], p)]);
          g.globalAlpha = al * k * lerp(a.fill ?? 0.22, b.fill ?? 0.22, p) * (pen ? Math.max(0, p * 2 - 1) : 1);
          g.beginPath();
          P.forEach((q, i) => (i ? g.lineTo(...q) : g.moveTo(...q)));
          g.fill();
          g.globalAlpha = al * k;
          if (part > 0.005) stroke(P, part);
        };
        if (a.n && b.n) slices(b, lerp(a.u, b.u, p), col);
        else if (b.n) {
          solid(1 - p);
          g.globalAlpha = al * p;
          slices(b, 0, col);
        } else if (a.n) {
          g.globalAlpha = al * (1 - p);
          slices(a, a.u, col);
          g.fillStyle = g.strokeStyle = col;
          g.lineWidth = 7;
          solid(p);
        } else solid(1);
      }
      g.restore();
    }
    g.restore();
    if (words) {
      /* the camera never moves the captions, and close-ups must not hide them */
      if (lens.z > 1.01) {
        const top = F.capFloor + 15;
        g.globalAlpha = Math.min(0.8, (lens.z - 1) * 2);
        background(top, (F.capY - top) * 2);
      }
      caption(words);
    }
    return s;
  }

  return { compile, render, setFormat, setCaptions, setImages, setModels, setData };
}
