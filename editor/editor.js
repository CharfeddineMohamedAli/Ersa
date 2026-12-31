import {
  createEngine,
  drawStoryboard,
  EXAMPLES as EX,
  FORMATS,
  GUIDE,
  highlight,
  LOOKS,
  TOPICS,
  readModel,
  readTable,
  writeScript,
} from '../src/index.js';

const $ = i => document.getElementById(i);
const cv = $('cv'),
  engine = createEngine(cv),
  compile = engine.compile,
  SHOW = { wide: '100%', tall: '340px', square: '520px' };
$('guide').textContent = GUIDE;
let rec = null,
  talk = null;
const floats = film => film.look === 'night';
const render = (film, time) =>
  engine.render(film, time, {
    width: rec ? FORMATS[$('fmt').value].px * ($('hd').value === '1' ? 1.5 : 1) : undefined,
    hold: talk && !talk.over ? talk.cue : null,
    /* the night look floats on the page, which is a night sky too. A video keeps its own */
    clear: floats(film) && !rec,
  });

/* ---- voice: live playback only, since the page never receives this sound ---- */
let tts = null,
  aloud = false,
  ci = 0;
const hear = m => {
  $('snote').textContent = m;
};
const hush = () => {
  const had = talk && !talk.over;
  talk = null;
  if (tts) {
    if (had) tts.stop().catch(() => {});
  } else self.speechSynthesis?.cancel();
};
const guess = t => (/[ãõ]|\b(não|uma|são|os|é)\b/i.test(t) ? 'pt-PT' : /[ñ¿¡]|\b(los|una|el|es)\b/i.test(t) ? 'es-ES' : 'en-US');
/* the button next to Play, when the script has something to say */
const voiced = () => {
  $('voice').hidden = !film?.cues.length;
  $('voice').textContent = aloud ? 'Voice on' : 'Voice off';
  $('voice').setAttribute('aria-pressed', aloud);
};
const quiet = m => {
  aloud = false;
  $('aloud').checked = false;
  hear(m);
  $('note').textContent = m;
  voiced();
};
function speak(cue) {
  const me = (talk = { cue, started: false, over: false, at: performance.now() }),
    lang = $('lang').value;
  if (tts)
    tts.speak(cue.text, lang ? { language: lang } : {}).then(
      () => {
        me.over = true;
      },
      e => {
        me.over = true;
        if (talk !== me) return;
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
      if (talk === me) quiet("This device couldn't read the words aloud. The captions still show them.");
    };
    me.u = u;
    speechSynthesis.speak(u);
  }
}
/* the animation waits for the voice, so they stay together */
function advance(dt) {
  if (!aloud) return Math.min(film.total, time + dt);
  if (talk && !talk.over && !talk.started && performance.now() - talk.at < 12000) return time;
  const c = film.cues[ci],
    to = time + dt;
  if (c && to >= c.t0) {
    if (talk && !talk.over && performance.now() - talk.at < 40000) return Math.max(time, c.t0);
    ci++;
    speak(c);
    return Math.max(time, c.t0);
  }
  return Math.min(film.total, to);
}
(async () => {
  try {
    tts = await window.claude?.use?.('tts');
  } catch {}
  if (tts)
    tts.onState(e => {
      if (e.state === 'speaking' && talk) talk.started = true;
    });
})();

/* ---- the person's own audio file: heard on Play and recorded into the video ---- */
let actx = null,
  track = null,
  playingSrc = null;
const cutAudio = () => {
  try {
    playingSrc?.stop();
  } catch {}
  playingSrc = null;
};
function startAudio(at, out) {
  cutAudio();
  if (!track || at >= track.duration) return;
  const s = actx.createBufferSource(),
    v = actx.createGain(),
    end = actx.currentTime + film.total - at;
  s.buffer = track;
  s.connect(v);
  v.connect(actx.destination);
  if (out) v.connect(out);
  v.gain.setValueAtTime(1, Math.max(actx.currentTime, end - 1));
  v.gain.linearRampToValueAtTime(0, end);
  s.start(0, at);
  s.stop(end + 0.05);
  playingSrc = s;
}
$('afile').onchange = async e => {
  const f = e.target.files[0];
  e.target.value = '';
  if (!f) return;
  halt();
  dropVideo();
  try {
    actx ??= new (self.AudioContext || self.webkitAudioContext)();
    actx.resume();
    track = await actx.decodeAudioData(await f.arrayBuffer());
    $('noaudio').hidden = false;
    const d = track.duration;
    hear(
      `Added ${f.name} (${d.toFixed(1)} s). It will be in your video.${d > film.total + 0.5 ? ` The animation is ${film.total.toFixed(1)} s, so the end of the audio will be cut.` : ''}`,
    );
  } catch {
    hear("That file couldn't be read as audio. Try an MP3, M4A or WAV.");
  }
  paint();
};
/* images stay in this page only, so they have to be added again after a reload */
const pictures = {};
engine.setImages(pictures);
$('ifile').onchange = async e => {
  const files = [...e.target.files],
    bad = [];
  for (const f of files) {
    const picture = new Image(),
      url = URL.createObjectURL(f);
    picture.src = url;
    try {
      await picture.decode();
      pictures[f.name.replace(/"/g, '')] = picture;
    } catch {
      bad.push(f.name);
      URL.revokeObjectURL(url);
    }
  }
  e.target.value = '';
  engine.setImages(pictures);
  build();
  const names = Object.keys(pictures);
  hear(
    (names.length ? `Images ready: ${names.join(', ')}. Use one like this: image p "${names.at(-1)}"` : '') +
      (bad.length ? ` Couldn't read ${bad.join(', ')}.` : ''),
  );
};
/* the file picker accepts anything, because phones don't recognize 3D file types */
const models = {};
engine.setModels(models);
$('mfile').onchange = async e => {
  const files = [...e.target.files],
    bad = [];
  e.target.value = '';
  for (const f of files) {
    try {
      if (f.size > 60e6) throw new Error(`"${f.name}" is too large. The limit is 60 MB.`);
      models[f.name.replace(/"/g, '')] = readModel(f.name, await f.arrayBuffer());
    } catch (x) {
      bad.push(x.message);
    }
  }
  engine.setModels(models);
  build();
  const names = Object.keys(models);
  hear(
    [names.length ? `3D models ready: ${names.join(', ')}. Use one like this: model m "${names.at(-1)}".` : '', ...bad]
      .join(' ')
      .trim(),
  );
};
/* the menu writes the first line of the script */
$('look').onchange = () => {
  const look = $('look').value,
    rest = $('src').value.replace(/^[ \t]*look\b.*\n?/im, '');
  $('src').value = look === 'dark' ? rest : `look ${look}\n${rest}`;
  build();
  paint();
};
const tables = {};
engine.setData(tables);
$('dfile').onchange = async e => {
  const files = [...e.target.files],
    bad = [];
  e.target.value = '';
  let use = '';
  for (const f of files) {
    try {
      if (/\.(xlsx?|ods|numbers)$/i.test(f.name))
        throw new Error(`"${f.name}" is a spreadsheet. Save it as CSV first, then add that file.`);
      if (f.size > 5e6) throw new Error(`"${f.name}" is too large. The limit is 5 MB.`);
      const text = await f.text(),
        name = f.name.replace(/"/g, ''),
        { columns, rows } = readTable(text);
      tables[name] = text;
      use = `${name} is ready, with ${rows.length} rows. Its columns are ${columns.join(', ')}. Use it like this: data d "${name}", then: graph g from d ${columns.slice(0, 2).join(' ')}`;
    } catch (x) {
      bad.push(x.message);
    }
  }
  build();
  hear([use, ...bad].join(' ').trim());
};
$('noaudio').onclick = () => {
  halt();
  dropVideo();
  track = null;
  $('noaudio').hidden = true;
  hear('Audio removed.');
  paint();
};
const shape = () => {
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
  if (!still && !aloud) {
    time = 0;
    play();
  }
};
$('hd').onchange = () => dropVideo();
$('caps').onchange = () => {
  engine.setCaptions($('caps').checked);
  build();
};
$('aloud').onchange = () => {
  aloud = $('aloud').checked;
  hush();
  voiced();
  if (aloud && !tts && !self.speechSynthesis) {
    quiet("Reading aloud isn't available here. The captions still show the words.");
    return;
  }
  if (aloud && !film.cues.length) {
    hear('This script has no say lines yet, so there is nothing to read.');
    return;
  }
  if (aloud && track) hear('Both the voice and your audio file will play.');
  else
    hear(
      aloud
        ? "You'll hear the voice when you press Play. It can't be saved in the video, but captions and your own audio file can."
        : '',
    );
  if (aloud) {
    halt();
    play();
    paint();
  }
};
$('voice').onclick = () => {
  $('aloud').checked = !$('aloud').checked;
  $('aloud').onchange();
};
const halt = () => {
  playing = false;
  hush();
  cutAudio();
};

/* ---- video: records the stage in real time ---- */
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
const note = m => {
  $('note').textContent = m;
};
const stopRec = m => {
  if (!rec) return;
  const r = rec;
  rec = null;
  r.cancelled = true;
  cutAudio();
  if (r.mr.state !== 'inactive') r.mr.stop();
  r.stream.getTracks().forEach(t => t.stop());
  $('make').textContent = 'Make video';
  note(m);
};
const dropVideo = () => {
  stopRec('Video cancelled because something changed.');
  video = null;
  $('save').hidden = true;
};
function makeVideo() {
  if (rec) {
    stopRec('Video cancelled.');
    paint();
    return;
  }
  if (!film.total) return note('Write a script first.');
  halt();
  video = null;
  $('save').hidden = true;
  time = 0;
  kind = track ? loud : mute;
  const r = (rec = { cancelled: false }),
    parts = [];
  paint();
  try {
    r.stream = cv.captureStream(30);
    let out = null;
    if (track) {
      actx.resume();
      out = actx.createMediaStreamDestination();
      r.stream.addTrack(out.stream.getAudioTracks()[0]);
    }
    r.out = out;
    r.mr = new MediaRecorder(r.stream, { mimeType: kind, videoBitsPerSecond: $('hd').value === '1' ? 12e6 : 6e6 });
  } catch {
    rec = null;
    return note("This browser couldn't record the video.");
  }
  r.mr.ondataavailable = e => {
    if (e.data.size) parts.push(e.data);
  };
  r.mr.onerror = () => stopRec('Recording failed. Try again.');
  r.mr.onstop = () => {
    if (r.cancelled) return;
    rec = null;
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
  if (track) startAudio(0, r.out);
  const from = performance.now();
  const step = () => {
    if (rec !== r) return;
    const el = (performance.now() - from) / 1000;
    time = Math.min(film.total, el);
    paint();
    note(`Recording. Keep this page open for ${Math.max(0, Math.ceil(film.total - el))} more seconds.`);
    if (el >= film.total + 0.3) r.mr.stop();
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
  if (!film?.steps.length) return note('There is nothing to show yet.');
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

/* ---- an AI writes the script ---- */
let askAI = null, // (prompt, signal) => text
  who = 'Claude',
  ctl = null,
  before = null;
const tell = m => {
  $('asknote').textContent = m;
};
const KEEP = ['narr', 'mode', 'len', 'level', 'topic'];
const WHY = {
  not_granted: "Claude wasn't allowed to help here. You can still type or paste a script below.",
  sampling_disabled: "Claude isn't available for this account. You can still type or paste a script below.",
  rate_limited: 'Claude is busy or your usage limit is reached. Try again later.',
  session_expired: 'Sign in to Claude again, then retry.',
  refused: "Claude can't write about that. Try another topic.",
  cancelled: 'Stopped. Your script is unchanged.',
};
const test = script => {
  const film = compile(script);
  return {
    problems: film.probs.map(p => ({ line: p.line, message: p.msg })),
    duration: film.steps.length ? film.total : 0,
  };
};
$('askform').onsubmit = async e => {
  e.preventDefault();
  if (ctl) {
    ctl.abort();
    return;
  }
  const words = $('topic').value.trim(),
    edit = $('mode').value === 'edit';
  if (!words) {
    tell(edit ? 'Say what to change first.' : 'Type a topic first.');
    $('topic').focus();
    return;
  }
  if (!window.claude && !$('model').value) {
    tell('Choose a model first.');
    $('model').focus();
    return;
  }
  const { signal } = (ctl = new AbortController());
  $('write').textContent = 'Stop';
  tell(`${who} is writing. This can take a minute or more.`);
  try {
    const made = await writeScript({
      ask: prompt => askAI(prompt, signal),
      test,
      data: tables,
      ...(edit ? { change: words, script: $('src').value } : { topic: words }),
      length: $('len').value,
      audience: $('level').value,
      narration: $('narr').value === 'yes',
      onFix: n => tell(`The first try had ${n} problem${n > 1 ? 's' : ''}. ${who} is fixing ${n > 1 ? 'them' : 'it'}.`),
    });
    if (!made.plays) tell(`${who} didn't send a script that can play. Try wording the topic another way.`);
    else {
      before = $('src').value;
      $('undo').hidden = false;
      load(made.script);
      $('undo').textContent = 'Bring back my last script';
      const n = made.problems.length;
      tell(
        (n
          ? `Ready, with ${n} problem${n > 1 ? 's' : ''} left. They're listed under the script.`
          : made.firstProblems
            ? `Ready. The checker found problems in the first try, and ${who} fixed them.`
            : 'Ready. No layout problems on the first try.') + ' Check the facts before you share it.',
      );
    }
  } catch (x) {
    tell(
      WHY[x?.code] ||
        (x?.shown ? `${x.message} Your script is unchanged.` : 'Something went wrong. Your script is unchanged, so try again.'),
    );
  }
  ctl = null;
  $('write').textContent = 'Write it';
};
$('undo').onclick = () => {
  const now = $('src').value;
  load(before);
  before = now;
  $('undo').textContent = $('undo').textContent.startsWith('Bring') ? "Go back to the AI's script" : 'Bring back my last script';
};
$('mode').onchange = () => {
  const ed = $('mode').value === 'edit';
  $('topic').placeholder = ed ? 'Make the circle red and add an ending' : 'Why the sky is blue';
  $('len').disabled = $('level').disabled = $('narr').disabled = ed;
};
for (const k of KEEP) {
  try {
    const v = localStorage.getItem('ask-' + k);
    if (v) $(k).value = v;
  } catch {}
  $(k).addEventListener('input', () => {
    try {
      localStorage.setItem('ask-' + k, $(k).value);
    } catch {}
  });
}
$('mode').onchange();
/* Inside Claude, Claude writes. On the local server, people pick a free local AI or one they have a key for. */
async function connect() {
  if (window.claude) {
    const sample = await window.claude.use?.('sample').catch(() => null);
    if (!sample) return;
    askAI = async (prompt, signal) => (await sample(prompt, { signal, cache: false })).text;
    $('ask').hidden = false;
    return;
  }
  const offer = await fetch('./api/ai')
    .then(r => (r.ok ? r.json() : null))
    .catch(() => null);
  if (!offer?.services) {
    /* an ordinary website or a plain file has no server to keep keys safe, so people bring the script from their own AI */
    $('ask').hidden = $('online').hidden = false;
    /* visitors see the animation first */
    document.querySelector('main').after($('ask'));
    $('askform').hidden = $('asknote').hidden = true;
    return;
  }
  const ready = offer.services.filter(s => s.ready);
  $('ask').hidden = false;
  $('setup').hidden = ready.length > 0;
  $('askform').hidden = $('asknote').hidden = !ready.length;
  $('setupnote').textContent = offer.services
    .filter(s => s.problem && !s.free)
    .map(s => s.problem)
    .join(' ');
  if (!ready.length) return;
  for (const label of document.querySelectorAll('#ask .pick')) label.hidden = false;
  const kept = key => {
    try {
      return localStorage.getItem(key);
    } catch {}
  };
  const keep = (key, value) => {
    try {
      localStorage.setItem(key, value);
    } catch {}
  };
  const pick = () => {
    const s = ready.find(s => s.id === $('service').value);
    who = s.name.split(',')[0];
    const last = kept('ai-model-' + s.id);
    /* a paid model is never chosen for anyone */
    $('model').replaceChildren(
      ...(s.free || s.models.includes(last) ? [] : [new Option('Choose a model', '')]),
      ...s.models.map(m => new Option(m, m)),
    );
    if (s.models.includes(last)) $('model').value = last;
    tell(
      s.free
        ? 'This runs on your computer, for free. A small model makes more mistakes than a large one.'
        : s.id === 'other'
          ? 'This uses the server you set up.'
          : `This uses your own key, and ${who} bills you for it.`,
    );
  };
  $('service').replaceChildren(...ready.map(s => new Option(s.name, s.id)));
  const last = kept('ai-service');
  if (ready.some(s => s.id === last)) $('service').value = last;
  $('service').onchange = () => {
    keep('ai-service', $('service').value);
    pick();
  };
  $('model').onchange = () => keep('ai-model-' + $('service').value, $('model').value);
  pick();
  askAI = async (prompt, signal) => {
    let data;
    try {
      const r = await fetch('./api/ai', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ service: $('service').value, model: $('model').value, prompt }),
        signal,
      });
      data = await r.json();
    } catch {
      throw signal.aborted
        ? { code: 'cancelled' }
        : { shown: true, message: "The editor's server stopped answering. Is it still running?" };
    }
    if (data.error) throw { shown: true, message: data.error };
    return data.text;
  };
}
connect();

/* ---- the page ---- */
let film = { steps: [], cues: [], total: 0, probs: [] },
  time = 0,
  playing = false,
  last = 0,
  timer;
const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
const ICONS = {
  Play: 'M5 2.5v15a1 1 0 0 0 1.5.9l12-7.5a1 1 0 0 0 0-1.8L6.5 1.6A1 1 0 0 0 5 2.5z',
  Pause:
    'M3 3.5A1.5 1.5 0 0 1 4.5 2h2A1.5 1.5 0 0 1 8 3.5v13A1.5 1.5 0 0 1 6.5 18h-2A1.5 1.5 0 0 1 3 16.5zM12 3.5A1.5 1.5 0 0 1 13.5 2h2A1.5 1.5 0 0 1 17 3.5v13a1.5 1.5 0 0 1-1.5 1.5h-2a1.5 1.5 0 0 1-1.5-1.5z',
};
const paint = () => {
  const s = render(film, time),
    part = film.total ? time / film.total : 0,
    does = playing ? 'Pause' : 'Play';
  $('seek').value = part * 1000;
  $('seek').style.setProperty('--done', `${part * 100}%`);
  $('time').textContent = `${time.toFixed(1)} s`;
  if ($('play').ariaLabel !== does || !$('play').firstChild) {
    $('play').setAttribute('aria-label', does);
    $('play').innerHTML = `<svg viewBox="0 0 20 20" aria-hidden="true"><path d="${ICONS[does]}"/></svg>`;
  }
  follow(s?.line);
};
/* ---- the colored words behind the script ---- */
let shown = 0;
const follow = line => {
  if (line === shown) return;
  shown = line;
  for (const row of $('colors').querySelectorAll('.now')) row.classList.remove('now');
  if (film.steps.length) $('colors').children[line - 1]?.classList.add('now');
};
const color = () => {
  const wrong = new Set(film.probs.map(q => q.line));
  $('colors').replaceChildren(
    ...highlight($('src').value).map((words, i) => {
      const row = document.createElement('div');
      for (const { text, kind } of words) {
        const word = document.createElement('span');
        word.textContent = text;
        if (kind === 'color') word.style.color = LOOKS.night.colors[text.toLowerCase()].replace('#000000', '#93a0d6');
        else if (kind !== 'plain') word.className = `k-${kind}`;
        row.append(word);
      }
      if (wrong.has(i + 1)) row.classList.add('wrong');
      return row;
    }),
  );
  shown = 0;
};
const lineUp = () => ($('colors').style.transform = `translate(${-$('src').scrollLeft}px, ${-$('src').scrollTop}px)`);
$('src').addEventListener('scroll', lineUp, { passive: true });
const tick = n => {
  if (!playing) return;
  time = advance(Math.min(0.1, (n - last) / 1000));
  last = n;
  if (time >= film.total && !(aloud && talk && !talk.over)) playing = false;
  paint();
  if (playing) requestAnimationFrame(tick);
};
const play = () => {
  if (!film.total) return;
  if (time >= film.total) time = 0;
  if (!playing) {
    if (aloud) {
      const c = film.cues.find(c => c.t0 <= time && time < c.end);
      if (c) time = c.t0;
      ci = film.cues.findIndex(c => c.t0 >= time - 0.001);
      if (ci < 0) ci = film.cues.length;
    }
    if (track) {
      actx.resume();
      startAudio(time);
    }
    playing = true;
    last = performance.now();
    requestAnimationFrame(tick);
  }
};
const build = () => {
  if (aloud || track) halt();
  dropVideo();
  film = compile($('src').value);
  $('look').value = film.look ?? 'dark';
  time = Math.min(time, film.total);
  voiced();
  const n = film.probs.length;
  $('ptitle').textContent = n ? `${n} to fix` : film.steps.length ? 'No mistakes' : 'Nothing to play yet';
  $('ptitle').className = n ? 'bad' : film.steps.length ? '' : 'idle';
  cv.classList.toggle('framed', !floats(film));
  color();
  $('cprob').hidden = !n;
  $('probs').replaceChildren(
    ...film.probs.map(p => {
      const li = document.createElement('li'),
        b = document.createElement('button'),
        k = document.createElement('b');
      k.textContent = `Line ${p.line} `;
      b.append(k, p.msg);
      b.onclick = () => {
        const t = $('src'),
          r = t.value.split('\n'),
          s = r.slice(0, p.line - 1).join('\n').length + (p.line > 1 ? 1 : 0);
        t.focus();
        t.setSelectionRange(s, s + r[p.line - 1].length);
        t.scrollTop = Math.max(0, (p.line - 4) * 28);
      };
      li.append(b);
      return li;
    }),
  );
  try {
    localStorage.setItem('scene-script', $('src').value);
  } catch {}
  paint();
};
const load = s => {
  dropVideo();
  halt();
  $('src').value = s;
  time = 0;
  build();
  if (still) {
    time = film.total;
    paint();
  } else play();
};
/* ---- something to start from ---- */
const scriptOf = t => t.script ?? EX[t.example],
  used = new Set(TOPICS.flatMap(q => q.topics.map(t => t.example))),
  subjects = [
    ...TOPICS,
    {
      subject: 'More examples',
      plain: true,
      topics: Object.keys(EX)
        .filter(k => !used.has(k))
        .map(k => ({ title: k, example: k })),
    },
  ],
  known = new Set([...Object.values(EX), ...TOPICS.flatMap(q => q.topics.map(scriptOf))]);
/* the script that was here goes nowhere: one tap brings it back */
const keep = (before, why) => {
  $('why').textContent = why;
  $('linked').hidden = false;
  $('mine').onclick = () => {
    $('linked').hidden = true;
    load(before);
    mark();
  };
  try {
    localStorage.setItem('scene-script-before', before);
  } catch {}
};
const mark = () => {
  for (const b of $('ex').children) b.setAttribute('aria-pressed', b.script === $('src').value);
};
const open = subject => {
  for (const b of $('subjects').children) b.setAttribute('aria-pressed', b.textContent === subject.subject);
  $('ex').className = subject.plain ? 'plain' : '';
  const later = [];
  $('ex').replaceChildren(
    ...subject.topics.map(t => {
      const b = document.createElement('button'),
        script = scriptOf(t);
      b.script = script;
      if (!subject.plain) {
        const c = document.createElement('canvas');
        c.setAttribute('aria-hidden', 'true');
        later.push(() => {
          const small = createEngine(c),
            film = small.compile(script);
          small.render(film, film.total * 0.6, { width: 304 });
        });
        b.append(c);
      }
      b.append(t.title);
      b.onclick = () => {
        const before = $('src').value;
        load(script);
        $('linked').hidden = true;
        if (before.trim() && !known.has(before)) keep(before, 'Your own script is safe.');
        mark();
      };
      return b;
    }),
  );
  $('ex').scrollLeft = 0;
  mark();
  /* one picture at a time, so that the page never waits for them */
  const next = () => {
    later.shift()?.();
    if (later.length && $('subjects').querySelector('[aria-pressed="true"]')?.textContent === subject.subject)
      setTimeout(next, 20);
  };
  setTimeout(next, 60);
};
$('subjects').append(
  ...subjects.map(q => {
    const b = document.createElement('button');
    b.textContent = q.subject;
    b.onclick = () => open(q);
    return b;
  }),
);

/* ---- a link that carries the script ---- */
const drain = async (stream, most) => {
  const reader = stream.getReader(),
    parts = [];
  for (let size = 0; size < most;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    parts.push(value);
  }
  return new Uint8Array(await new Blob(parts).arrayBuffer());
};
const pack = async text => {
  const bytes = await drain(new Blob([text]).stream().pipeThrough(new CompressionStream('deflate-raw')), 1e6);
  return btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
};
const unpack = async code => {
  const bytes = Uint8Array.from(atob(code.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)),
    text = await drain(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw')), 60000);
  return new TextDecoder().decode(text);
};
$('share').onclick = async () => {
  const script = $('src').value,
    format = $('fmt').value;
  if (!film.steps.length) return void ($('shared').textContent = 'Write a script first.');
  /* a copy on someone's own computer, or inside another page, has no address that others can open */
  const here = /^https:$/.test(location.protocol) && window.top === window.self,
    page = here ? location.origin + location.pathname : 'https://drosofray.github.io/Ersa/';
  let code;
  try {
    code = `s=${await pack(script)}`;
  } catch {
    code = `script=${encodeURIComponent(script)}`;
  }
  const link = `${page}#${format === 'wide' ? '' : `f=${format}&`}${code}`;
  const more =
    (/^\s*(image\s|data\s+\w+\s+"|model\s[^\n]*\.(glb|stl|obj))/im.test(script)
      ? ' Your own pictures and files are not in the link.'
      : '') + (link.length > 6000 ? ' It is a long link, so some chats may cut it off.' : '');
  if (navigator.share && matchMedia('(pointer: coarse)').matches)
    try {
      await navigator.share({ title: 'My animation', url: link });
      return void ($('shared').textContent = `Whoever opens it can play your animation and change it.${more}`);
    } catch (e) {
      if (e?.name === 'AbortError') return;
    }
  try {
    await navigator.clipboard.writeText(link);
    $('shared').textContent = `Link copied. Whoever opens it can play your animation and change it.${more}`;
  } catch {
    const box = Object.assign(document.createElement('input'), {
      value: link,
      readOnly: true,
      onfocus: () => box.select(),
    });
    box.setAttribute('aria-label', 'Link to your animation');
    $('shared').replaceChildren(`Copy this link. Whoever opens it can play your animation and change it.${more}`, box);
  }
};
$('play').onclick = () => {
  if (rec) stopRec('Video cancelled.');
  if (playing) {
    halt();
    paint();
  } else {
    play();
    paint();
  }
};
$('seek').oninput = e => {
  if (rec) stopRec('Video cancelled.');
  halt();
  time = (e.target.value / 1000) * film.total;
  paint();
};
$('src').oninput = () => {
  clearTimeout(timer);
  timer = setTimeout(build, 350);
};
const copy = async (b, text) => {
  const was = (b.dataset.t ??= b.textContent);
  try {
    await navigator.clipboard.writeText(text);
    b.textContent = 'Copied';
  } catch {
    b.textContent = 'Copy was blocked';
  }
  setTimeout(() => (b.textContent = was), 1600);
};
$('cguide').onclick = $('cguide2').onclick = e => copy(e.currentTarget, GUIDE);
$('cprob').onclick = e =>
  copy(
    e.currentTarget,
    `Fix these problems in the script and return the whole script.\n\n${film.probs.map(p => `Line ${p.line}: ${p.msg}`).join('\n')}\n\nScript:\n${$('src').value}`,
  );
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
/* a link can carry a script, packed as #s=... or plain as #script=... The script that was here before is kept */
let linked = '';
try {
  const packed = /[#&]s=([\w-]+)/.exec(location.hash)?.[1];
  linked = (packed ? await unpack(packed) : decodeURIComponent(/^#(?:f=\w+&)?script=(.+)/s.exec(location.hash)?.[1] ?? '')).slice(
    0,
    20000,
  );
  const shape = /^#f=(\w+)&/.exec(location.hash)?.[1];
  if (linked && Object.hasOwn(FORMATS, shape ?? '')) $('fmt').value = shape;
} catch {
  $('shared').textContent = "This link is broken, so its script can't be opened. Ask for it again.";
}
/* and a short link can name an example: #example=chaos */
const wanted = /^#example=([\w-]+)/.exec(location.hash)?.[1].toLowerCase(),
  example = wanted && Object.keys(EX).find(k => k.toLowerCase().replace(/\W+/g, '-') === wanted);
if (example) linked = EX[example];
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
    if (!rec) build();
  })
  .catch(() => {});
window.studio = {
  EX,
  TOPICS,
  compile,
  seek: x => {
    playing = false;
    time = x;
    paint();
  },
  get film() {
    return film;
  },
};
