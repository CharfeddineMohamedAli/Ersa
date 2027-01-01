/* Files that people add: audio, images, 3D models and data. */
import { readModel, readTable } from '../src/index.js';
import { $, live, hear, pictures, engine, files as added, models, tables } from './page.js';
import { halt, paint } from './playback.js';
import { dropVideo } from './video.js';
import { readAudio } from './sound.js';
import { build } from './script.js';

$('afile').onchange = async e => {
  const f = e.target.files[0];
  e.target.value = '';
  if (!f) return;
  halt();
  dropVideo();
  try {
    await readAudio(f);
    added.audio = f;
    $('noaudio').hidden = false;
    const d = live.track.duration;
    hear(
      `Added ${f.name} (${d.toFixed(1)} s). It will be in your video.${d > live.film.total + 0.5 ? ` The animation is ${live.film.total.toFixed(1)} s, so the end of the audio will be cut.` : ''}`,
    );
  } catch {
    hear("That file couldn't be read as audio. Try an MP3, M4A or WAV.");
  }
  paint();
};
$('ifile').onchange = async e => {
  const files = [...e.target.files],
    bad = [];
  for (const f of files) {
    const picture = new Image(),
      url = URL.createObjectURL(f);
    picture.src = url;
    try {
      await picture.decode();
      const name = f.name.replace(/"/g, '');
      pictures[name] = picture;
      added.images[name] = f;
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
$('mfile').onchange = async e => {
  const files = [...e.target.files],
    bad = [];
  e.target.value = '';
  for (const f of files) {
    try {
      if (f.size > 60e6) throw new Error(`"${f.name}" is too large. The limit is 60 MB.`);
      const name = f.name.replace(/"/g, '');
      models[name] = readModel(f.name, await f.arrayBuffer());
      added.models[name] = f;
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
  live.track = null;
  added.audio = null;
  $('noaudio').hidden = true;
  hear('Audio removed.');
  paint();
};
