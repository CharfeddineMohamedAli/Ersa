/* The voice reads the captions aloud. It plays live only, since the page never receives this sound. */
import { live, $, hear } from './page.js';

let tts = null,
  ci = 0;
export const hush = () => {
  const had = live.talk && !live.talk.over;
  live.talk = null;
  if (tts) {
    if (had) tts.stop().catch(() => {});
  } else self.speechSynthesis?.cancel();
};
const guess = t => (/[ãõ]|\b(não|uma|são|os|é)\b/i.test(t) ? 'pt-PT' : /[ñ¿¡]|\b(los|una|el|es)\b/i.test(t) ? 'es-ES' : 'en-US');
/* the button next to Play, when the script has something to say */
export const voiced = () => {
  $('voice').hidden = !live.film?.cues.length;
  $('voice').textContent = live.aloud ? 'Voice on' : 'Voice off';
  $('voice').setAttribute('aria-pressed', live.aloud);
};
export const quiet = m => {
  live.aloud = false;
  $('aloud').checked = false;
  hear(m);
  $('note').textContent = m;
  voiced();
};
function speak(cue) {
  const me = (live.talk = { cue, started: false, over: false, at: performance.now() }),
    lang = $('lang').value;
  if (tts)
    tts.speak(cue.text, lang ? { language: lang } : {}).then(
      () => {
        me.over = true;
      },
      e => {
        me.over = true;
        if (live.talk !== me) return;
        if (e?.code === 'stopped') {
          if (e.reason === 'viewer_stopped') quiet('Reading aloud is off.');
        } else
          quiet(
            e?.code === 'rate_limited'
              ? 'Reading aloud has reached its limit for now. The captions still show the words.'
              : "Reading aloud isn't available right now. The captions still show the words.",
          );
      },
    );
  else {
    const u = new SpeechSynthesisUtterance(cue.text);
    u.lang = lang || guess(cue.text);
    u.onstart = () => {
      me.started = true;
    };
    u.onend = () => {
      me.over = true;
    };
    u.onerror = () => {
      me.over = true;
      if (live.talk === me) quiet("This device couldn't read the words aloud. The captions still show them.");
    };
    me.u = u;
    speechSynthesis.speak(u);
  }
}
/* the animation waits for the voice, so they stay together */
export function advance(dt) {
  if (!live.aloud) return Math.min(live.film.total, live.time + dt);
  if (live.talk && !live.talk.over && !live.talk.started && performance.now() - live.talk.at < 12000) return live.time;
  const c = live.film.cues[ci],
    to = live.time + dt;
  if (c && to >= c.t0) {
    if (live.talk && !live.talk.over && performance.now() - live.talk.at < 40000) return Math.max(live.time, c.t0);
    ci++;
    speak(c);
    return Math.max(live.time, c.t0);
  }
  return Math.min(live.film.total, to);
}
(async () => {
  try {
    tts = await window.claude?.use?.('tts');
  } catch {}
  if (tts)
    tts.onState(e => {
      if (e.state === 'speaking' && live.talk) live.talk.started = true;
    });
})();
export const canSpeak = () => !!(tts || self.speechSynthesis);
/* goes back to the start of the sentence that was cut off */
export const findCue = () => {
  const { cues } = live.film,
    c = cues.find(c => c.t0 <= live.time && live.time < c.end);
  if (c) live.time = c.t0;
  ci = cues.findIndex(c => c.t0 >= live.time - 0.001);
  if (ci < 0) ci = cues.length;
};
