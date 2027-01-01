#!/usr/bin/env node
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { AUDIENCES, check, FORMATS, GUIDE, LENGTHS, writeScript } from '../src/index.js';

const HELP = `Usage
  ersa editor                                    open the editor on this computer
  ersa check <script>                     find problems in a script, in every format
  ersa video <script> -o video.mp4        make a video, without a browser
  ersa page <script> -o page.html         make one web page that plays the script without the internet
  ersa frame <script> -o frame.png        draw one moment as a picture
  ersa storyboard <script> -o board.png   draw the whole video as one picture, moment by moment
  ersa write "<topic>" -o new.scene        have an AI write a script and fix its mistakes
  ersa ai                                 list the AIs you can use, free ones first
  ersa guide                              print the language guide, to give to an AI

Options
  --format wide|tall|square    the shape of the video (default: wide)
  --quality standard|high      high makes a 1080p video
  --audio <file>               add a sound file to the video or the page
  --fps <number>               frames per second (default: 30)
  --at <seconds>               the moment to draw with "frame" (default: the end)
  --count <number>             how many moments "storyboard" shows (default: 12)
  --fonts <folder>             use the fonts in this folder
  --ai <name>                  which AI writes: ollama (free), anthropic, openai, gemini or other
  --model <name>               which of its models
  --length short|medium|long   how long the new script is (default: medium)
  --for kids|beginners|advanced  who it is for (default: beginners)
  --no-captions                leave out the captions
  --force                      replace an existing file, and go on when the script has problems`;

const fail = message => {
  console.error(message);
  process.exit(2);
};

let args;
try {
  args = parseArgs({
    allowPositionals: true,
    options: {
      format: { type: 'string' },
      quality: { type: 'string', default: 'standard' },
      audio: { type: 'string' },
      fps: { type: 'string', default: '30' },
      at: { type: 'string' },
      count: { type: 'string', default: '12' },
      fonts: { type: 'string' },
      ai: { type: 'string', default: 'ollama' },
      model: { type: 'string' },
      length: { type: 'string', default: 'medium' },
      for: { type: 'string', default: 'beginners' },
      out: { type: 'string', short: 'o' },
      'no-captions': { type: 'boolean', default: false },
      force: { type: 'boolean', default: false },
      help: { type: 'boolean', short: 'h', default: false },
    },
  });
} catch (e) {
  fail(`${e.message}\n\n${HELP}`);
}
const { values: o, positionals } = args;
const [command, file, ...extra] = positionals;

if (o.help || !command) console.log(HELP);
else if (command === 'guide') console.log(GUIDE);
else if (command === 'editor') await import('../scripts/serve.js');
else if (command === 'ai' || command === 'write') await useAI().catch(e => fail(e.message));
else if (!['check', 'video', 'page', 'frame', 'storyboard'].includes(command) || !file || extra.length) fail(HELP);
else {
  if (o.format && !Object.hasOwn(FORMATS, o.format)) fail(`Unknown format. Use ${Object.keys(FORMATS).join(', ')}.`);
  if (!['standard', 'high'].includes(o.quality)) fail('Quality must be standard or high.');
  let script;
  try {
    script = readFileSync(file, 'utf8');
  } catch {
    fail(`Can't read ${file}`);
  }
  const folder = dirname(resolve(file));
  const captions = !o['no-captions'];
  try {
    await run({ script, folder, captions });
  } catch (e) {
    fail(e.message);
  }
}

async function run({ script, folder, captions }) {
  /* images decide the layout, so load the script's files first */
  const { loadFiles, renderFrame, renderPage, renderStoryboard, renderVideo } = await import('../node/render.js');
  const files = await loadFiles(script, folder);
  const formats = o.format ? [o.format] : command === 'check' ? Object.keys(FORMATS) : ['wide'];
  let count = 0;
  for (const format of formats) {
    for (const p of check(script, { format, captions, ...files }).problems) {
      count++;
      console.error(`${file}:${p.line} [${format}] ${p.message}`);
    }
  }
  const found = count ? `${count} problem${count > 1 ? 's' : ''} found` : 'No problems found';
  if (command === 'check') {
    console.log(found);
    process.exitCode = count ? 1 : 0;
    return;
  }
  if (count && !o.force) return fail(`${found}. Fix them, or add --force to go on anyway.`);
  const out = o.out ?? `${command}.${{ video: 'mp4', page: 'html' }[command] ?? 'png'}`;
  if (existsSync(out) && !o.force) return fail(`${out} already exists. Add --force to replace it.`);
  const shared = { script, folder, captions, format: formats[0], quality: o.quality, fonts: o.fonts };

  if (command === 'page') {
    writeFileSync(out, await renderPage({ script, folder, captions, format: formats[0], audio: o.audio }));
    return console.log(`Saved ${out}`);
  }
  if (command === 'frame') {
    const time = o.at === undefined ? undefined : Number(o.at);
    if (Number.isNaN(time)) return fail('--at needs a number of seconds.');
    writeFileSync(out, await renderFrame({ ...shared, time }));
    return console.log(`Saved ${out}`);
  }
  if (command === 'storyboard') {
    const count = Number(o.count);
    if (!(Number.isInteger(count) && count >= 1 && count <= 60)) return fail('--count must be from 1 to 60.');
    writeFileSync(out, await renderStoryboard({ ...shared, count }));
    return console.log(`Saved ${out}`);
  }
  const fps = Number(o.fps);
  if (!(fps >= 1 && fps <= 120)) return fail('--fps must be from 1 to 120.');
  let shown = -1;
  const onProgress = part => {
    const now = Math.floor(part * 100);
    if (process.stderr.isTTY && now !== shown) process.stderr.write(`\rDrawing ${(shown = now)}%`);
  };
  const { width, height, seconds } = await renderVideo({ ...shared, out, fps, audio: o.audio, onProgress });
  if (process.stderr.isTTY) process.stderr.write('\n');
  console.log(`Saved ${out} (${width} x ${height}, ${seconds.toFixed(1)} s)`);
}

async function useAI() {
  await import('../node/env.js');
  const { ask, models, services } = await import('../node/ai.js');
  if (command === 'ai') {
    for (const s of services()) {
      const found = s.ready ? await models(s).catch(e => e.message) : s.setup;
      console.log(`${s.id} (${s.name})\n  ${Array.isArray(found) ? found.join('\n  ') || `No models yet. ${s.setup}` : found}`);
    }
    return;
  }
  if (!file || extra.length) return fail('Put the topic in quotes, like: ersa write "why the sky is blue"');
  if (!Object.hasOwn(LENGTHS, o.length)) return fail(`--length must be ${Object.keys(LENGTHS).join(', ')}.`);
  if (!Object.hasOwn(AUDIENCES, o.for)) return fail(`--for must be ${Object.keys(AUDIENCES).join(', ')}.`);
  const service = services().find(s => s.id === o.ai);
  if (!service)
    return fail(
      `Unknown AI "${o.ai}". Use ${services()
        .map(s => s.id)
        .join(', ')}.`,
    );
  if (!service.ready) return fail(service.setup);
  const out = o.out ?? 'new.scene';
  if (existsSync(out) && !o.force) return fail(`${out} already exists. Add --force to replace it.`);
  let { model } = o;
  if (!model) {
    const names = await models(service);
    if (!names.length) return fail(`No models yet. ${service.setup}`);
    if (!service.free) return fail(`Choose a model with --model. ${service.name} offers:\n  ${names.join('\n  ')}`);
    model = names[0];
  }
  console.error(`${service.name.split(',')[0]} (${model}) is writing.`);
  const made = await writeScript({
    ask: prompt => ask(service, model, prompt),
    test: script => check(script, { format: o.format ?? 'wide' }),
    topic: file,
    length: o.length,
    audience: o.for,
    narration: !o['no-captions'],
    onFix: n => console.error(`The first try had ${n} problem${n > 1 ? 's' : ''}. Asking for a fix.`),
  });
  if (!made.plays) return fail("The AI didn't send a script that can play. Try another model or wording.");
  writeFileSync(out, `${made.script}\n`);
  for (const p of made.problems) console.error(`${out}:${p.line} ${p.message}`);
  console.log(
    `Saved ${out}${made.problems.length ? `, with ${made.problems.length} problem${made.problems.length > 1 ? 's' : ''} left` : ''}. Check the facts before you share it.`,
  );
  process.exitCode = made.problems.length ? 1 : 0;
}
