import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { fileNames, loadFiles, renderFrame, renderVideo } from '../node/render.js';

const canvas = await import('@napi-rs/canvas').catch(() => null);
const skip = canvas ? false : 'the optional package @napi-rs/canvas is not installed';
const noVideo = skip || (spawnSync('ffmpeg', ['-version']).error ? 'FFmpeg is not installed' : false);
const folder = mkdtempSync(join(tmpdir(), 'ersa-'));
after(() => rmSync(folder, { recursive: true, force: true }));

test('finds the images a script uses', () => {
  assert.deepEqual(fileNames('image p "a.png"\nshow p\nturn p into "b.png"\ntext t "x"\nturn t into "no.png"', 'image'), [
    'a.png',
    'b.png',
  ]);
});

test('draws a frame in every format', { skip }, async () => {
  for (const format of ['wide', 'tall', 'square']) {
    const png = await renderFrame({ script: 'cube k\nicon i "sun"\nequation e "x^2" at top\ndraw k and i\nshow e', format });
    assert.equal(png.subarray(1, 4).toString(), 'PNG');
    assert.ok(png.length > 5000);
  }
});

test('dims the glow together with the thing', { skip }, async () => {
  const pixels = async script => {
    const picture = await canvas.loadImage(await renderFrame({ script: `look night\n${script}` })),
      g = canvas.createCanvas(1280, 720).getContext('2d');
    g.drawImage(picture, 0, 0, 1280, 720);
    return g.getImageData(0, 0, 1280, 720).data;
  };
  const empty = await pixels('circle c red\nshow c\nfade c\nwait 1'),
    dim = await pixels('circle c red\nshow c\ndim c to 1%\nwait 1');
  assert.ok(dim.every((v, i) => Math.abs(v - empty[i]) < 12));
});

test('writes numbers on a plane', { skip }, async () => {
  const draw = extra => renderFrame({ script: `plane p from -3 to 3${extra}\ndraw p` });
  assert.ok(!(await draw(', numbers')).equals(await draw('')));
  assert.ok((await draw(' with numbers')).equals(await draw(', numbers')));
});

test('hides the grid and axes of a plain plane or space', { skip }, async () => {
  const draw = script => renderFrame({ script });
  const nothing = await draw('circle c\nshow c\nfade c');
  assert.ok((await draw('plane p from -3 to 3, plain\ndraw p')).equals(nothing));
  assert.ok((await draw('space w from -3 to 3, plain\ndraw w')).equals(nothing));
  assert.ok(!(await draw('space w plain\nsphere s on w at 0 0 0\ndraw w\ndraw s')).equals(nothing));
});

test('uses images in the folder and refuses the ones outside it', { skip }, async () => {
  const picture = canvas.createCanvas(40, 20).toBuffer('image/png');
  writeFileSync(join(folder, 'in.png'), picture);
  assert.equal((await loadFiles('image p "in.png"', folder)).images['in.png'].width, 40);
  assert.deepEqual(await loadFiles('image p "missing.png"', folder), { images: {}, models: {}, data: {} });
  await assert.rejects(loadFiles('image p "../../../../../../../etc/hostname"', folder), /outside/);
});

test('makes a video', { skip: noVideo }, async () => {
  for (const name of ['v.mp4', 'v.webm']) {
    const out = join(folder, name);
    const video = await renderVideo({ script: 'circle c\ndraw c', out, fps: 10 });
    assert.equal(video.width, 1280);
    assert.ok(statSync(out).size > 1000);
  }
});

test('reports a bad audio file instead of hanging', { skip: noVideo }, async () => {
  const audio = join(folder, 'bad.mp3');
  writeFileSync(audio, 'not audio');
  await assert.rejects(renderVideo({ script: 'circle c\ndraw c\nwait 20', out: join(folder, 'x.mp4'), audio }), /FFmpeg stopped/);
});
