/* What the parts of the editor share: the page, the engine and what is playing right now. */
import { createEngine, FORMATS } from '../src/index.js';

export const $ = i => document.getElementById(i);
export const cv = $('cv'),
  engine = createEngine(cv),
  compile = engine.compile,
  SHOW = { wide: '100%', tall: '340px', square: '520px' };
export const floats = film => film.look === 'night';
export const render = (film, time) =>
  engine.render(film, time, {
    width: live.rec ? FORMATS[$('fmt').value].px * ($('hd').value === '1' ? 1.5 : 1) : undefined,
    hold: live.talk && !live.talk.over ? live.talk.cue : null,
    /* the night look floats on the page, which is a night sky too. A video keeps its own */
    clear: floats(film) && !live.rec,
  });
export const hear = m => {
  $('snote').textContent = m;
};
export const note = m => {
  $('note').textContent = m;
};
export const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
/* the film on screen and what is happening to it: being played, recorded or read aloud */
export const live = {
  film: { steps: [], cues: [], total: 0, probs: [] },
  time: 0,
  playing: false,
  rec: null,
  talk: null,
  aloud: false,
  track: null,
};
/* what the person added. It stays in this page only, so it has to be added again after a reload */
export const pictures = {},
  models = {},
  tables = {};
/* the same files as they came, for a web page that carries them */
export const files = { images: {}, models: {}, audio: null };
engine.setImages(pictures);
engine.setModels(models);
engine.setData(tables);
