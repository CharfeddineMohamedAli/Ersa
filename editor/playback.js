/* Play, pause and the picture on screen. */
import { live, render, $ } from './page.js';
import { hush, advance, findCue } from './voice.js';
import { cutAudio, startAudio } from './sound.js';
import { follow } from './colors.js';

export const halt = () => {
  live.playing = false;
  hush();
  cutAudio();
};
let last = 0;
const ICONS = {
  Play: 'M5 2.5v15a1 1 0 0 0 1.5.9l12-7.5a1 1 0 0 0 0-1.8L6.5 1.6A1 1 0 0 0 5 2.5z',
  Pause:
    'M3 3.5A1.5 1.5 0 0 1 4.5 2h2A1.5 1.5 0 0 1 8 3.5v13A1.5 1.5 0 0 1 6.5 18h-2A1.5 1.5 0 0 1 3 16.5zM12 3.5A1.5 1.5 0 0 1 13.5 2h2A1.5 1.5 0 0 1 17 3.5v13a1.5 1.5 0 0 1-1.5 1.5h-2a1.5 1.5 0 0 1-1.5-1.5z',
};
export const paint = () => {
  const s = render(live.film, live.time),
    part = live.film.total ? live.time / live.film.total : 0,
    does = live.playing ? 'Pause' : 'Play';
  $('seek').value = part * 1000;
  $('seek').style.setProperty('--done', `${part * 100}%`);
  $('time').textContent = `${live.time.toFixed(1)} s`;
  if ($('play').ariaLabel !== does || !$('play').firstChild) {
    $('play').setAttribute('aria-label', does);
    $('play').innerHTML = `<svg viewBox="0 0 20 20" aria-hidden="true"><path d="${ICONS[does]}"/></svg>`;
  }
  follow(s?.line);
};
const tick = n => {
  if (!live.playing) return;
  live.time = advance(Math.min(0.1, (n - last) / 1000));
  last = n;
  if (live.time >= live.film.total && !(live.aloud && live.talk && !live.talk.over)) live.playing = false;
  paint();
  if (live.playing) requestAnimationFrame(tick);
};
export const play = () => {
  if (!live.film.total) return;
  if (live.time >= live.film.total) live.time = 0;
  if (!live.playing) {
    if (live.aloud) findCue();
    startAudio(live.time);
    live.playing = true;
    last = performance.now();
    requestAnimationFrame(tick);
  }
};
