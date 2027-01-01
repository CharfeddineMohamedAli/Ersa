/* Makes one HTML file that plays a script anywhere, with no internet: the script, its files and the player are all inside. */

/** The code that runs inside that file. */
export const VIEWER = 'src/page/viewer.js';

/** The files that a script uses, for one kind of line: "image", "model" or "data". */
export function fileNames(script, kind) {
  const names = [];
  const things = new Set();
  for (const line of script.replace(/[“”„]/g, '"').split('\n')) {
    const made = new RegExp(`^\\s*${kind}\\s+(\\S+)\\s+"([^"]+)"`, 'i').exec(line);
    const turned = /^\s*turn\s+(\S+)\s+into\s+"([^"]+)"/i.exec(line);
    if (made) things.add(made[1].toLowerCase());
    const found = made ?? (turned && things.has(turned[1].toLowerCase()) ? turned : null);
    if (found) names.push(found[2].trim());
  }
  return [...new Set(names)];
}

const TYPES = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  gif: 'image/gif',
  svg: 'image/svg+xml',
  avif: 'image/avif',
  mp3: 'audio/mpeg',
  m4a: 'audio/mp4',
  wav: 'audio/wav',
  ogg: 'audio/ogg',
};
/* a file as text, so that it fits inside the page */
function inside(name, data) {
  let text = '';
  for (let i = 0; i < data.length; i += 32768) text += String.fromCharCode(...data.subarray(i, i + 32768));
  return `data:${TYPES[/\w+$/.exec(name)?.[0].toLowerCase()] ?? 'application/octet-stream'};base64,${btoa(text)}`;
}
const all = files => Object.fromEntries(Object.entries(files).map(([name, data]) => [name, inside(name, data)]));
const safe = text => text.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);

/** A name for an animation: its title, or the first words it shows. */
export const titleOf = script =>
  /^\s*(?:title|heading|text)\b[^"\n]*"([^"\n]*[^"\s][^"\n]*)"/im.exec(script.replace(/[“”„]/g, '"'))?.[1].trim() ?? 'Animation';
/** The same as a file name. */
export const fileNameOf = title =>
  `${
    title
      .normalize('NFKC')
      .replace(/[^\p{L}\p{N}]+/gu, ' ')
      .trim()
      .slice(0, 60)
      .trim() || 'Animation'
  }.html`;

/**
 * Gives the HTML. "code" is the bundled viewer. Images, models and the sound are bytes, and data is text.
 * voice says whether the captions are read aloud from the start, and language which voice reads them.
 */
export function webPage({
  code,
  script,
  title = titleOf(script),
  format = 'wide',
  captions = true,
  voice = false,
  language = '',
  images = {},
  models = {},
  data = {},
  audio,
}) {
  const film = {
    script,
    format,
    captions,
    voice,
    language,
    images: all(images),
    models: all(models),
    /* text with more than one line is the data itself, and not its address */
    data: Object.fromEntries(Object.entries(data).map(([name, text]) => [name, `${text}\n`])),
    audio: audio && inside(audio.name, audio.data),
  };
  /* the page may run its own code and show what is inside it, and can't reach anything else */
  return `<!doctype html>
<html lang="${safe(language) || 'en'}">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta
      http-equiv="Content-Security-Policy"
      content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; media-src data: blob:; connect-src data:"
    />
    <title>${safe(title)}</title>
    <style>${STYLE}</style>
  </head>
  <body>
    <main>
      <canvas id="stage" role="img" aria-label="${safe(title)}" aria-describedby="words"></canvas>
      <button id="start" aria-label="Play">${PLAY}</button>
    </main>
    <p id="words"></p>
    <noscript>This animation needs JavaScript. Open the file in a browser such as Chrome, Firefox or Safari.</noscript>
    <footer>
      <button id="play" aria-label="Play">${PLAY}</button>
      <input id="seek" type="range" min="0" max="1000" value="0" aria-label="Position in the animation" />
      <span id="time"></span>
      <button id="voice" hidden></button>
      <button id="full" hidden>Full screen</button>
      <a href="https://drosofray.github.io/Ersa/" target="_blank" rel="noopener noreferrer">Ersa</a>
    </footer>
    <script type="application/json" id="film">${JSON.stringify(film).replace(/</g, '\\u003c')}<\/script>
    <script type="module">
${code}
<\/script>
  </body>
</html>
`;
}

const PLAY =
  '<svg viewBox="0 0 20 20" aria-hidden="true"><path class="go" d="M5 2.5v15a1 1 0 0 0 1.5.9l12-7.5a1 1 0 0 0 0-1.8L6.5 1.6A1 1 0 0 0 5 2.5z"/><path class="stop" d="M4 2h4v16H4zM12 2h4v16h-4z"/></svg>';
const STYLE = `
      :root { color-scheme: dark; --bar: 60px; --back: #0e0e0e; }
      * { box-sizing: border-box; }
      [hidden] { display: none !important; }
      body { margin: 0; height: 100vh; height: 100dvh; display: grid; grid-template-rows: 1fr var(--bar); overflow: hidden;
        background: var(--back); color: #fff; font: 15px/1.4 system-ui, sans-serif; }
      main { position: relative; display: grid; place-items: center; min-height: 0; }
      canvas { display: block; width: min(100%, calc((100vh - var(--bar)) * var(--ratio, 1.78))); cursor: pointer; }
      @supports (height: 1dvh) { canvas { width: min(100%, calc((100dvh - var(--bar)) * var(--ratio, 1.78))); } }
      button { min-height: 44px; padding: 0 14px; border: 1px solid #ffffff55; border-radius: 22px; background: none; color: inherit;
        font: inherit; white-space: nowrap; cursor: pointer; }
      button:hover { background: #ffffff1f; }
      :focus-visible { outline: 3px solid #ffd23f; outline-offset: 2px; }
      svg { display: block; width: 20px; height: 20px; fill: currentColor; }
      .stop, .playing .go { display: none; }
      .playing .stop { display: block; }
      #start { position: absolute; display: grid; place-items: center; width: 84px; height: 84px; padding: 0; border: 0; border-radius: 50%;
        background: #ffd23f; color: #0b1030; box-shadow: 0 4px 30px #0008; }
      #start svg { width: 34px; height: 34px; }
      .begun #start { display: none; }
      footer { display: flex; align-items: center; gap: 12px; padding: 0 14px; background: #0b1030; }
      #play { flex: none; width: 44px; padding: 0 11px; }
      #seek { flex: 1; min-width: 40px; height: 44px; margin: 0; accent-color: #ffd23f; cursor: pointer; }
      #time { font-variant-numeric: tabular-nums; }
      a { color: #c9d4ff; }
      #words { position: absolute; width: 1px; height: 1px; margin: 0; overflow: hidden; clip-path: inset(50%); }
      noscript { position: absolute; inset: 20px 20px auto; }
      @media (max-width: 480px) { footer { gap: 8px; padding: 0 8px; } #full { display: none; } }
    `;
