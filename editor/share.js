/* A link that carries the script. */
import { EXAMPLES, FORMATS } from '../src/index.js';
import { $, live } from './page.js';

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
  if (!live.film.steps.length) return void ($('shared').textContent = 'Write a script first.');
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

/* a link can carry a script, packed as #s=... or plain as #script=... A short one can name an example: #example=chaos */
export async function scriptFromLink() {
  const { hash } = location,
    named = /^#example=([\w-]+)/.exec(hash)?.[1].toLowerCase(),
    example = named && Object.keys(EXAMPLES).find(k => k.toLowerCase().replace(/\W+/g, '-') === named);
  if (example) return EXAMPLES[example];
  try {
    const packed = /[#&]s=([\w-]+)/.exec(hash)?.[1],
      plain = /^#(?:f=\w+&)?script=(.+)/s.exec(hash)?.[1],
      script = (packed ? await unpack(packed) : decodeURIComponent(plain ?? '')).slice(0, 20000),
      format = /^#f=(\w+)&/.exec(hash)?.[1];
    if (script && Object.hasOwn(FORMATS, format ?? '')) $('fmt').value = format;
    return script;
  } catch {
    $('shared').textContent = "This link is broken, so its script can't be opened. Ask for it again.";
    return '';
  }
}
