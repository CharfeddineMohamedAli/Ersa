/* The menu: format, quality, look, captions and voice. */
import { FORMATS } from '../src/index.js';
import { $, engine, cv, SHOW, still, live, hear } from './page.js';
import { build } from './script.js';
import { paint, halt, play } from './playback.js';
import { dropVideo } from './video.js';
import { hush, voiced, canSpeak, quiet } from './voice.js';

/* the menu writes the first line of the script */
$('look').onchange = () => {
  const look = $('look').value,
    rest = $('src').value.replace(/^[ \t]*look\b.*\n?/im, '');
  $('src').value = look === 'dark' ? rest : `look ${look}\n${rest}`;
  build();
  paint();
};
export const shape = () => {
  const k = $('fmt').value,
    { w, h } = FORMATS[k];
  engine.setFormat(k);
  cv.style.aspectRatio = w + '/' + h;
  cv.style.maxWidth = SHOW[k];
};
$('fmt').onchange = () => {
  halt();
  dropVideo();
  shape();
  try {
    localStorage.setItem('format', $('fmt').value);
  } catch {}
  build();
  if (!still && !live.aloud) {
    live.time = 0;
    play();
  }
};
$('hd').onchange = () => dropVideo();
$('caps').onchange = () => {
  engine.setCaptions($('caps').checked);
  build();
};
$('aloud').onchange = () => {
  live.aloud = $('aloud').checked;
  hush();
  voiced();
  if (live.aloud && !canSpeak()) {
    quiet("Reading aloud isn't available here. The captions still show the words.");
    return;
  }
  if (live.aloud && !live.film.cues.length) {
    hear('This script has no say lines yet, so there is nothing to read.');
    return;
  }
  if (live.aloud && live.track) hear('Both the voice and your audio file will play.');
  else
    hear(
      live.aloud
        ? "You'll hear the voice when you press Play. It can't be saved in the video, but captions and your own audio file can."
        : '',
    );
  if (live.aloud) {
    halt();
    play();
    paint();
  }
};
$('voice').onclick = () => {
  $('aloud').checked = !$('aloud').checked;
  $('aloud').onchange();
};
