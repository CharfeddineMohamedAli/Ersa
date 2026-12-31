/* The person's own audio file: heard on Play and recorded into the video. */
import { live } from './page.js';

let actx = null,
  playingSrc = null;
export const cutAudio = () => {
  try {
    playingSrc?.stop();
  } catch {}
  playingSrc = null;
};
export function startAudio(at, out) {
  cutAudio();
  if (!live.track) return;
  actx.resume();
  if (at >= live.track.duration) return;
  const s = actx.createBufferSource(),
    v = actx.createGain(),
    end = actx.currentTime + live.film.total - at;
  s.buffer = live.track;
  s.connect(v);
  v.connect(actx.destination);
  if (out) v.connect(out);
  v.gain.setValueAtTime(1, Math.max(actx.currentTime, end - 1));
  v.gain.linearRampToValueAtTime(0, end);
  s.start(0, at);
  s.stop(end + 0.05);
  playingSrc = s;
}
export const readAudio = async file => {
  actx ??= new (self.AudioContext || self.webkitAudioContext)();
  actx.resume();
  live.track = await actx.decodeAudioData(await file.arrayBuffer());
};
/* where a recording can listen */
export const audioOut = () => {
  actx.resume();
  return actx.createMediaStreamDestination();
};
