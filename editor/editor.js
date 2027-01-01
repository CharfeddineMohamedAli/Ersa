/* Starts the editor and connects its parts. */
import { GUIDE, FORMATS, EXAMPLES as EX, TOPICS } from '../src/index.js';
import { $, live, cv, compile } from './page.js';
import { stopRec } from './video.js';
import { halt, paint, play } from './playback.js';
import { copy, load, build } from './script.js';
import { shape } from './settings.js';
import { scriptFromLink } from './share.js';
import { known, keep, scriptOf, open, subjects } from './topics.js';
import './files.js';
import './ask.js';
import './web-page.js';

$('guide').textContent = GUIDE;
$('play').onclick = () => {
  if (live.rec) stopRec('Video cancelled.');
  if (live.playing) halt();
  else play();
  paint();
};
$('seek').oninput = e => {
  if (live.rec) stopRec('Video cancelled.');
  halt();
  live.time = (e.target.value / 1000) * live.film.total;
  paint();
};
$('cguide').onclick = $('cguide2').onclick = e => copy(e.currentTarget, GUIDE);
const sizer = new ResizeObserver(() => paint());
sizer.observe(cv);
try {
  const f = localStorage.getItem('format');
  if (FORMATS[f]) $('fmt').value = f;
} catch {}
shape();
let saved;
try {
  saved = localStorage.getItem('scene-script');
} catch {}
const linked = await scriptFromLink();
if (linked && saved && saved !== linked && !known.has(saved)) keep(saved, 'This script came from a link.');
addEventListener('hashchange', () => {
  if (/^#(f|s|script|example)=/.test(location.hash)) location.reload();
});
shape();
if (linked) history.replaceState(null, '', location.pathname + location.search);
load(linked || saved || scriptOf(TOPICS[0].topics[0]));
open(subjects.find(q => q.topics.some(t => scriptOf(t) === $('src').value)) ?? subjects[0]);
Promise.all(['600 64px Archivo', '84px "STIX Two Text"', 'italic 84px "STIX Two Text"'].map(f => document.fonts.load(f)))
  .then(() => {
    if (!live.rec) build();
  })
  .catch(() => {});
window.studio = {
  EX,
  TOPICS,
  compile,
  seek: x => {
    live.playing = false;
    live.time = x;
    paint();
  },
  get film() {
    return live.film;
  },
};
