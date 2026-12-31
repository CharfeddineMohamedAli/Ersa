/* Draws one moment of a film. */
import { LOOKS } from '../data/looks.js';
import { ON_GRAPH, inner } from '../things/plots.js';
import { outline } from '../things/shapes.js';
import { MARKS, between, depth, ends, hostOf, is3D, onStage } from './layout.js';
import { solidModel } from './models.js';
import { momentOf } from './moment.js';
import { drawSolid } from './solids.js';
import { CORNER, FINISHES } from './space.js';
import { font } from './stage.js';
import { blend, lerp, num, within } from './tools.js';

export function rendererOf(
  stage,
  {
    boxAround,
    equation,
    morph,
    plots,
    more,
    drawWorld,
    drawSpace,
    drawBars,
    drawNumbers,
    drawDots,
    drawIcon,
    drawMolecule,
    drawGlobe,
    drawPicture,
    drawModel,
    slices,
  },
) {
  const moment = momentOf(stage, { boxAround });
  const { g, background, caption, MID, mix, stroke } = stage;
  function render(film, time, { width, hold, clear } = {}) {
    const cv = g.canvas,
      pw = Math.round(width || (cv.clientWidth || stage.W) * Math.min(globalThis.devicePixelRatio || 1, 2)),
      ph = Math.round((pw * stage.H) / stage.W);
    if (cv.width !== pw || cv.height !== ph) {
      cv.width = pw;
      cv.height = ph;
    }
    g.setTransform(cv.width / stage.W, 0, 0, cv.width / stage.W, 0, 0);
    g.globalAlpha = 1;
    stage.skin = LOOKS[film.look] ?? LOOKS.dark;
    /* without a background, the page behind the canvas shows through */
    if (clear) g.clearRect(0, 0, stage.W, stage.H);
    else background();
    let s = film.steps[0];
    for (const x of film.steps) if (x.t0 <= time) s = x;
    const cue = film.cues?.findLast(c => c.t0 <= time);
    const words = stage.captions && cue && (time < cue.end || hold === cue) ? cue.text : null;
    if (!s) {
      if (words) caption(words);
      return null;
    }
    const { now, progress, current, hostNow } = moment(s, time);
    const shots = s.parts.filter(q => q.camera).map(q => ({ a: q.camA, b: q.camB, at: q.at, dur: q.dur, feel: q.feel })),
      shot = current(shots) ?? { a: s.camA, b: s.camB, at: 0, dur: s.dur, feel: 'smooth' },
      lens = between(shot.a, shot.b, within(progress(shot).p));
    g.save();
    g.translate(stage.W / 2, MID());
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
      if (
        stage.skin.glow &&
        !['text', 'space', 'plane', 'field', 'flow', 'code', 'table', 'image', 'model', 'molecule', 'globe'].includes(b.type)
      ) {
        /* shadows are measured in real pixels, so they have to grow with the picture */
        g.shadowColor = stage.fadeGlow && al < 1 ? col.replace(')', `, ${al})`) : col;
        g.shadowBlur = (26 * cv.width) / stage.W;
      }
      if (o.pulse !== null) {
        const z = 1 + Math.max(0.03, Math.min(0.14, (stage.W - 20) / o.w - 1)) * Math.sin(o.pulse * Math.PI * 2) ** 2;
        g.translate(o.x, o.y);
        g.scale(z, z);
        g.translate(-o.x, -o.y);
      }
      if (b.type === 'text') {
        const lean = o.yaw;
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
      } else if (b.type === 'molecule') {
        g.translate(o.x, o.y);
        drawMolecule(o, a.alpha ? a : b, b, p, part, al, b.painted ? col : null);
      } else if (b.type === 'globe') {
        g.translate(o.x, o.y);
        drawGlobe(o, a.alpha ? a : b, b, p, part, al);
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
          (cv.width / stage.W) * lens.z,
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
          { yaw, tilt } = o;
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
                (cv.width / stage.W) * lens.z,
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
                (cv.width / stage.W) * lens.z,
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
        const top = stage.F.capFloor + 15;
        g.globalAlpha = Math.min(0.8, (lens.z - 1) * 2);
        if (clear) {
          g.globalCompositeOperation = 'destination-out';
          g.fillRect(0, top, stage.W, (stage.F.capY - top) * 2);
          g.globalCompositeOperation = 'source-over';
        } else background(top, (stage.F.capY - top) * 2);
      }
      caption(words);
    }
    return s;
  }
  return { render };
}
