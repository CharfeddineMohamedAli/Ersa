/* Makes the video by recording the stage in real time, and saves it. */
import { createEngine, drawStoryboard } from '../src/index.js';
import { cv, live, $, note, pictures, models, tables } from './page.js';
import { cutAudio, audioOut, startAudio } from './sound.js';
import { paint, halt } from './playback.js';

let video = null,
  saver = null;
const pick = a => (self.MediaRecorder && cv.captureStream ? a.find(m => MediaRecorder.isTypeSupported(m)) : null);
const mute = pick(['video/mp4;codecs=avc1.42E01F', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm']),
  loud = pick([
    'video/mp4;codecs=avc1.42E01F,mp4a.40.2',
    'video/mp4;codecs=avc1.42E01F,opus',
    'video/webm;codecs=vp9,opus',
    'video/mp4',
    'video/webm',
  ]);
let kind = mute;
export const stopRec = m => {
  if (!live.rec) return;
  const r = live.rec;
  live.rec = null;
  r.cancelled = true;
  cutAudio();
  if (r.mr.state !== 'inactive') r.mr.stop();
  r.stream.getTracks().forEach(t => t.stop());
  $('make').textContent = 'Make video';
  note(m);
};
export const dropVideo = () => {
  stopRec('Video cancelled because something changed.');
  video = null;
  $('save').hidden = true;
};
function makeVideo() {
  if (live.rec) {
    stopRec('Video cancelled.');
    paint();
    return;
  }
  if (!live.film.total) return note('Write a script first.');
  halt();
  video = null;
  $('save').hidden = true;
  live.time = 0;
  kind = live.track ? loud : mute;
  const r = (live.rec = { cancelled: false }),
    parts = [];
  paint();
  try {
    r.stream = cv.captureStream(30);
    let out = null;
    if (live.track) {
      out = audioOut();
      r.stream.addTrack(out.stream.getAudioTracks()[0]);
    }
    r.out = out;
    r.mr = new MediaRecorder(r.stream, { mimeType: kind, videoBitsPerSecond: $('hd').value === '1' ? 12e6 : 6e6 });
  } catch {
    live.rec = null;
    return note("This browser couldn't record the video.");
  }
  r.mr.ondataavailable = e => {
    if (e.data.size) parts.push(e.data);
  };
  r.mr.onerror = () => stopRec('Recording failed. Try again.');
  r.mr.onstop = () => {
    if (r.cancelled) return;
    live.rec = null;
    cutAudio();
    r.stream.getTracks().forEach(t => t.stop());
    $('make').textContent = 'Make again';
    paint();
    const blob = new Blob(parts, { type: kind.split(';')[0] });
    if (!blob.size) return note('The recording came out empty. Try again.');
    video = blob;
    $('save').hidden = false;
    note(`Your video is ready (${(blob.size / 1048576).toFixed(1)} MB).`);
  };
  $('make').textContent = 'Cancel';
  r.mr.start(1000);
  startAudio(0, r.out);
  const from = performance.now();
  const step = () => {
    if (live.rec !== r) return;
    const el = (performance.now() - from) / 1000;
    live.time = Math.min(live.film.total, el);
    paint();
    note(`Recording. Keep this page open for ${Math.max(0, Math.ceil(live.film.total - el))} more seconds.`);
    if (el >= live.film.total + 0.3) r.mr.stop();
    else requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
$('make').onclick = makeVideo;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) stopRec('Video cancelled because the page was hidden. Keep it open while it records.');
});
$('save').onclick = async () => {
  if (!video) return;
  try {
    await saver.save({ filename: 'animation.' + (kind.includes('mp4') ? 'mp4' : 'webm'), data: video });
    note('Video saved. If you like Ersa, ');
    $('note').append(
      Object.assign(document.createElement('a'), {
        href: 'https://github.com/drosofray/Ersa',
        target: '_blank',
        rel: 'noopener',
        textContent: 'give it a star on GitHub',
      }),
      '. It helps other people find it.',
    );
  } catch (e) {
    note(
      {
        declined: 'Not saved. Tap Save video to try again.',
        rate_limited: 'A save is already open. Wait a moment, then try again.',
        host_unavailable: "This app can't save files. Open this page in a browser to save the video.",
      }[e?.code] || "The video couldn't be saved here. Try opening this page in a browser.",
    );
  }
};
$('board').onclick = async () => {
  if (!live.film?.steps.length) return note('There is nothing to show yet.');
  halt();
  const small = document.createElement('canvas'),
    pen = createEngine(small, {
      format: $('fmt').value,
      captions: $('caps').checked,
      images: pictures,
      models: models,
      data: tables,
    }),
    own = pen.compile($('src').value),
    page = drawStoryboard({
      film: own,
      canvas: small,
      draw: time => pen.render(own, time, { width: 640 }),
      make: (width, height) => Object.assign(document.createElement('canvas'), { width, height }),
    });
  const data = await new Promise(done => page.toBlob(done, 'image/png'));
  try {
    await saver.save({ filename: 'storyboard.png', data });
    note('Storyboard saved.');
  } catch {
    note("The storyboard wasn't saved. Try again, or open this page in a browser.");
  }
};
/* outside a Claude artifact, save with an ordinary download link */
const download = {
  save: async ({ filename, data }) => {
    const a = document.createElement('a'),
      url = URL.createObjectURL(data);
    a.href = url;
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  },
};
(async () => {
  try {
    saver = window.claude ? await window.claude.use('downloads') : download;
  } catch {}
  $('out').hidden = !saver;
  $('make').hidden = !kind;
  if (saver && !kind) note("This browser can't record video. Try a recent version of Chrome or Safari.");
})();
