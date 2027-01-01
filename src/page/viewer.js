/* Runs inside a saved web page: plays the animation that the page carries. */
import { LOOKS } from '../data/looks.js';
import { createPlayer } from '../engine/player.js';
import { languageOf } from './language.js';

const $ = id => document.getElementById(id),
  { audio, voice, language, ...options } = JSON.parse($('film').textContent),
  canvas = $('stage'),
  /* the page can want to play while the picture waits for the voice */
  state = { begun: false, playing: false, aloud: false, next: 0, talk: null };

const sound = audio ? new Audio() : null;
if (sound)
  fetch(audio)
    .then(r => r.blob())
    .then(file => void (sound.src = URL.createObjectURL(file)));

const show = () => {
  const { duration } = player,
    time = state.begun ? player.time : 0,
    does = state.playing ? 'Pause' : 'Play';
  document.body.classList.toggle('playing', state.playing);
  $('play').setAttribute('aria-label', does);
  $('seek').value = duration ? (time / duration) * 1000 : 0;
  $('seek').setAttribute('aria-valuetext', `${time.toFixed(0)} of ${duration.toFixed(0)} seconds`);
  $('time').textContent = `${time.toFixed(1)} s`;
};
const hush = () => {
  state.talk = null;
  self.speechSynthesis?.cancel();
};
function speak(text) {
  const words = new SpeechSynthesisUtterance(text),
    /* some phones never say that they are done */
    me = (state.talk = { until: performance.now() + 2000 + text.length * 150, words });
  words.lang = language || languageOf(text);
  words.onend = words.onerror = () => {
    if (state.talk !== me) return;
    state.talk = null;
    go();
  };
  speechSynthesis.speak(words);
}
/* the animation waits for the voice, so they stay together */
function follow({ time, duration, playing }) {
  if (!state.playing) return show();
  const line = player.captions[state.next];
  if (playing && state.aloud && line && time >= line.start) {
    if (!state.talk || performance.now() > state.talk.until) {
      state.next++;
      speak(line.text);
    } else {
      player.pause();
      sound?.pause();
    }
  } else if (!playing && time >= duration) {
    state.playing = false;
    sound?.pause();
  }
  show();
}
/* until someone presses Play, the page shows a moment from the middle, because the first one is often empty */
function begin() {
  if (state.begun) return;
  state.begun = true;
  document.body.classList.add('begun');
  player.seek(0);
}
/* goes on from where the picture is */
function go() {
  if (!state.playing || player.playing) return;
  player.play();
  if (sound && player.time < (sound.duration || Infinity)) {
    sound.currentTime = player.time;
    sound.play().catch(() => {});
  }
}
function play() {
  begin();
  if (player.time >= player.duration) player.seek(0);
  /* a sentence that was cut off is read again from its start */
  const at = player.captions.findIndex(q => q.end > player.time);
  state.next = at < 0 ? player.captions.length : at;
  if (state.aloud && at >= 0 && player.captions[at].start < player.time) player.seek(player.captions[at].start);
  state.playing = true;
  go();
  show();
}
function pause() {
  state.playing = false;
  hush();
  player.pause();
  sound?.pause();
  show();
}
const toggle = () => (state.playing ? pause() : play());
const seek = time => {
  begin();
  pause();
  player.seek(time);
};

/* it draws once while it is being made, and there is nothing to follow yet */
let ready = false;
const player = createPlayer(canvas, { ...options, onUpdate: now => ready && follow(now) });
await player.ready;
ready = true;
const { back } = LOOKS[player.look];
document.documentElement.style.setProperty('--back', back.at(-1));
document.documentElement.style.setProperty('--ratio', { wide: 16 / 9, tall: 9 / 16, square: 1 }[options.format]);
new ResizeObserver(() => player.playing || player.seek(player.time)).observe(canvas);

$('words').textContent = player.captions.map(q => q.text).join(' ');
$('start').onclick = canvas.onclick = $('play').onclick = toggle;
$('seek').oninput = e => seek((e.target.value / 1000) * player.duration);
if (self.speechSynthesis && player.captions.length) {
  const say = on => {
    state.aloud = on;
    $('voice').textContent = on ? 'Voice on' : 'Voice off';
    $('voice').setAttribute('aria-pressed', on);
  };
  say(voice);
  $('voice').hidden = false;
  $('voice').onclick = () => {
    const was = state.playing;
    pause();
    say(!state.aloud);
    if (was) play();
  };
}
const full = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen());
if (document.fullscreenEnabled) {
  $('full').hidden = false;
  $('full').onclick = full;
  document.onfullscreenchange = () => ($('full').textContent = document.fullscreenElement ? 'Small screen' : 'Full screen');
}
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('button, a')) return;
  if (e.key === ' ') toggle();
  else if (e.key === 'f' && document.fullscreenEnabled) full();
  else if (e.key === 'ArrowLeft') seek((state.begun ? player.time : 0) - 2);
  else if (e.key === 'ArrowRight') seek((state.begun ? player.time : 0) + 2);
  else return;
  e.preventDefault();
});
player.seek(player.duration * 0.6);
