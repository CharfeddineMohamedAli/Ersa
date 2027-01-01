/** Plays a script on a canvas. See the README for the options and methods. */
import { createEngine } from '../engine.js';
import { readModel } from './models.js';

export function createPlayer(
  canvas,
  { script = '', format = 'wide', captions = true, autoplay = false, images = {}, models = {}, data = {}, onUpdate } = {},
) {
  const engine = createEngine(canvas, { format, captions });
  let film,
    time = 0,
    playing = false,
    last = 0,
    frame = 0;

  const paint = () => {
    engine.render(film, time);
    onUpdate?.({ time, duration: film.total, playing });
  };
  const tick = now => {
    if (!playing) return;
    time = Math.min(film.total, time + Math.min(0.1, (now - last) / 1000));
    last = now;
    if (time >= film.total) playing = false;
    paint();
    if (playing) frame = requestAnimationFrame(tick);
  };

  /* images can be URLs or pictures that are already loaded */
  const pictures = {},
    meshes = {},
    tables = {};
  const ready = Promise.all(
    Object.entries(images).map(async ([name, source]) => {
      if (typeof source !== 'string') return void (pictures[name] = source);
      const picture = new Image();
      picture.crossOrigin = 'anonymous';
      picture.src = source;
      try {
        await picture.decode();
        pictures[name] = picture;
      } catch {
        console.warn(`Ersa couldn't load the image "${name}".`);
      }
    }),
  )
    /* models can be URLs or the bytes of a file */
    .then(() =>
      Promise.all(
        Object.entries(models).map(async ([name, source]) => {
          try {
            const data =
              typeof source === 'string' ? await fetch(source).then(r => (r.ok ? r.arrayBuffer() : Promise.reject())) : source;
            meshes[name] = readModel(name, data);
          } catch (e) {
            console.warn(e?.message ?? `Ersa couldn't load the model "${name}".`);
          }
        }),
      ),
    )
    /* data can be URLs or the text itself, which has more than one line */
    .then(() =>
      Promise.all(
        Object.entries(data).map(async ([name, source]) => {
          try {
            tables[name] = source.includes('\n') ? source : await fetch(source).then(r => (r.ok ? r.text() : Promise.reject()));
          } catch {
            console.warn(`Ersa couldn't load the data "${name}".`);
          }
        }),
      ),
    )
    .then(() => {
      engine.setData(tables);
      engine.setImages(pictures);
      engine.setModels(meshes);
      film = engine.compile(script);
      paint();
    });

  const player = {
    /** Resolves once the images, models and data are loaded. */
    ready,
    get time() {
      return time;
    },
    get duration() {
      return film.total;
    },
    get playing() {
      return playing;
    },
    get problems() {
      return film.probs.map(p => ({ line: p.line, message: p.msg }));
    },
    /** What the script says, and when: [{ text, start, end }]. */
    get captions() {
      return film.cues.map(q => ({ text: q.text, start: q.t0, end: q.end }));
    },
    get look() {
      return film.look ?? 'dark';
    },
    play() {
      if (playing || !film.total) return;
      if (time >= film.total) time = 0;
      playing = true;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    },
    pause() {
      playing = false;
      cancelAnimationFrame(frame);
      paint();
    },
    seek(seconds) {
      time = Math.max(0, Math.min(film.total, Number(seconds) || 0));
      paint();
    },
    load(text) {
      playing = false;
      cancelAnimationFrame(frame);
      script = String(text);
      film = engine.compile(script);
      time = 0;
      paint();
    },
    setFormat(name) {
      engine.setFormat(name);
      canvas.style.aspectRatio = { wide: '16 / 9', tall: '9 / 16', square: '1' }[name];
      film = engine.compile(script);
      time = Math.min(time, film.total);
      paint();
    },
  };

  film = engine.compile(script);
  player.setFormat(format);
  if (autoplay) ready.then(() => player.play());
  return player;
}
