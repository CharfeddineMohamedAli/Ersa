/* Draws scripts in Node, with no browser. Videos also need FFmpeg on the computer. */
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { existsSync } from 'node:fs';
import { readFile, realpath } from 'node:fs/promises';
import { basename, extname, isAbsolute, relative, resolve } from 'node:path';
import { drawStoryboard, createEngine, FORMATS, readModel } from '../src/index.js';
import { bundle } from '../src/page/bundle.js';
import { fileNames, VIEWER, webPage } from '../src/page/page.js';

export { fileNames };

const EVEN = n => Math.round(n / 2) * 2;

async function loadCanvas() {
  try {
    return await import('@napi-rs/canvas');
  } catch {
    throw new Error('Drawing without a browser needs one package. Run: npm install @napi-rs/canvas');
  }
}

/* only files inside the script's folder are allowed, because scripts may come from other people */
async function readFiles(names, folder, read) {
  const files = {};
  if (!names.length) return files;
  const root = await realpath(folder);
  for (const name of names) {
    const path = resolve(root, name);
    if (!existsSync(path)) continue;
    const inside = relative(root, await realpath(path));
    if (inside.startsWith('..') || isAbsolute(inside)) throw new Error(`The file "${name}" is outside the script's folder.`);
    files[name] = await read(name, await readFile(path));
  }
  return files;
}

/** Loads the images, 3D models and data that a script uses, from its folder. */
export async function loadFiles(script, folder) {
  const images = await readFiles(fileNames(script, 'image'), folder, async (name, data) => {
    const { loadImage } = await loadCanvas();
    try {
      return await loadImage(data);
    } catch {
      throw new Error(`The image "${name}" couldn't be read. Use a PNG, JPEG, WebP, GIF or SVG file.`);
    }
  });
  const models = await readFiles(
    fileNames(script, 'model').filter(name => /\.\w+$/.test(name)),
    folder,
    readModel,
  );
  const data = await readFiles(fileNames(script, 'data'), folder, (_, bytes) => new TextDecoder().decode(bytes));
  return { images, models, data };
}

async function open({ script, format = 'wide', quality = 'standard', captions = true, folder = '.', fonts }) {
  if (!Object.hasOwn(FORMATS, format)) throw new Error(`Unknown format "${format}".`);
  const { createCanvas, GlobalFonts, Path2D } = await loadCanvas();
  if (fonts) GlobalFonts.loadFontsFromDir(fonts);
  const { w, h, px } = FORMATS[format];
  const width = EVEN(px * (quality === 'high' ? 1.5 : 1));
  const height = EVEN((width * h) / w);
  const canvas = createCanvas(width, height);
  const engine = createEngine(canvas, { format, captions, Path2D, createCanvas, ...(await loadFiles(script, folder)) });
  const film = engine.compile(script);
  if (!film.steps.length && !film.cues.length) throw new Error('This script has nothing to show.');
  return { canvas, width, height, film, draw: time => engine.render(film, time, { width }) };
}

/** Makes one HTML file that plays the script without the internet. Options: script, format, captions, folder, title, audio, voice. */
export async function renderPage({ script, folder = '.', audio, ...options }) {
  const bytes = (_, data) => data,
    root = new URL('../', import.meta.url);
  if (audio && !existsSync(audio)) throw new Error(`Can't find the audio file ${audio}`);
  return webPage({
    ...options,
    script,
    code: await bundle(VIEWER, path => readFile(new URL(path, root), 'utf8')),
    images: await readFiles(fileNames(script, 'image'), folder, bytes),
    models: await readFiles(
      fileNames(script, 'model').filter(name => /\.\w+$/.test(name)),
      folder,
      bytes,
    ),
    data: await readFiles(fileNames(script, 'data'), folder, (_, data) => new TextDecoder().decode(data)),
    audio: audio && { name: basename(audio), data: await readFile(audio) },
  });
}

/** Draws one moment as PNG data. */
export async function renderFrame({ time, ...options }) {
  const { canvas, film, draw } = await open(options);
  draw(Math.max(0, Math.min(film.total, time ?? film.total)));
  return canvas.toBuffer('image/png');
}

/** Draws the whole video as one picture, as PNG data: a few moments side by side, each with its time. */
export async function renderStoryboard({ count = 12, ...options }) {
  const { createCanvas } = await loadCanvas();
  const { canvas, film, draw } = await open(options);
  return drawStoryboard({ film, canvas, draw, make: createCanvas, count }).toBuffer('image/png');
}

/** Makes an MP4 or WebM video. Options: script, out, format, quality, fps, captions, audio, folder, fonts, onProgress. */
export async function renderVideo({ out, fps = 30, audio, onProgress, ...options }) {
  const kind = extname(out).toLowerCase();
  if (kind !== '.mp4' && kind !== '.webm') throw new Error('The video file must end in .mp4 or .webm.');
  if (audio && !existsSync(audio)) throw new Error(`Can't find the audio file ${audio}`);
  const { canvas, width, height, film, draw } = await open(options);
  const total = Math.max(1, Math.ceil((film.total + 0.3) * fps));
  const seconds = total / fps;

  const args = [
    '-v',
    'error',
    '-y',
    '-f',
    'rawvideo',
    '-pix_fmt',
    'rgba',
    '-s',
    `${width}x${height}`,
    '-r',
    String(fps),
    '-i',
    'pipe:0',
  ];
  if (audio) args.push('-i', audio, '-map', '0:v', '-map', '1:a', '-af', `afade=t=out:st=${Math.max(0, seconds - 1)}:d=1`);
  args.push('-t', String(seconds), '-pix_fmt', 'yuv420p');
  if (kind === '.mp4') args.push('-c:v', 'libx264', '-crf', '18', '-preset', 'medium', '-c:a', 'aac', '-movflags', '+faststart');
  else args.push('-c:v', 'libvpx-vp9', '-crf', '30', '-b:v', '0', '-row-mt', '1', '-c:a', 'libopus');
  args.push(resolve(out));

  const ffmpeg = spawn('ffmpeg', args, { stdio: ['pipe', 'ignore', 'pipe'] });
  let log = '';
  ffmpeg.stderr.on('data', data => (log = (log + data).slice(-2000)));
  ffmpeg.stdin.on('error', () => {}); // reported by "ended", with FFmpeg's own message
  let over = false;
  const ended = new Promise((done, failed) => {
    ffmpeg.on('error', e =>
      failed(
        new Error(e.code === 'ENOENT' ? 'Making a video needs FFmpeg. Install it from ffmpeg.org, then try again.' : e.message),
      ),
    );
    ffmpeg.on('close', code => (code === 0 ? done() : failed(new Error(`FFmpeg stopped: ${log.trim() || `code ${code}`}`))));
  }).finally(() => (over = true));
  ended.catch(() => {});

  const context = canvas.getContext('2d');
  for (let i = 0; i < total && !over; i++) {
    draw(Math.min(film.total, i / fps));
    const { data } = context.getImageData(0, 0, width, height);
    if (!ffmpeg.stdin.write(Buffer.from(data.buffer, data.byteOffset, data.byteLength)))
      await Promise.race([once(ffmpeg.stdin, 'drain').catch(() => ended), ended]);
    onProgress?.((i + 1) / total);
  }
  ffmpeg.stdin.end();
  await ended;
  return { width, height, seconds };
}
