/* Draws one moment of a film. */
import { LOOKS } from '../data/looks.js';
import { momentOf } from './moment.js';
import { between, depth, hostOf } from './places.js';
import { lerp, within } from './tools.js';

export function rendererOf(stage, { boxAround }, draw, glows) {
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
      if (stage.skin.glow && glows(b.type)) {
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
      draw(o, {
        /* what it looked like before, or what it will be when it is new */
        from: a.alpha ? a : b,
        p,
        part,
        al,
        col,
        drawing: pen,
        time,
        step: s,
        /* everything as it is right now, and the graph, plane or space that a thing belongs to */
        things: now,
        host: hostNow,
        /* pixels for each unit on the stage. Videos and pictures are sharper than the preview */
        scale: (cv.width / stage.W) * lens.z,
        sharp: width ? 1 : 0.5,
      });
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
