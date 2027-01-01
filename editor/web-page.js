/* Saves the animation as one web page that plays without the internet. */
import { bundle } from '../src/page/bundle.js';
import { fileNameOf, titleOf, VIEWER, webPage } from '../src/page/page.js';
import { $, files, live, note, tables } from './page.js';
import { save, whyNot } from './save.js';

/* the editor that is one file has this code inside it */
const code = async () =>
  $('viewer')?.textContent ??
  bundle(VIEWER, async path => {
    const answer = await fetch(new URL(`../${path}`, import.meta.url));
    if (!answer.ok) throw new Error(path);
    return answer.text();
  });
const bytes = async file => new Uint8Array(await file.arrayBuffer());

$('web').onclick = async () => {
  const script = $('src').value,
    title = titleOf(script),
    /* only the files that the script uses */
    used = all => Object.entries(all).filter(([name]) => script.toLowerCase().includes(name.toLowerCase())),
    read = async all => Object.fromEntries(await Promise.all(used(all).map(async ([name, file]) => [name, await bytes(file)])));
  if (!live.film.steps.length) return note('Write a script first.');
  $('web').disabled = true;
  try {
    let page;
    try {
      page = new Blob(
        [
          webPage({
            code: await code(),
            script,
            title,
            format: $('fmt').value,
            captions: $('caps').checked,
            voice: live.aloud,
            language: $('lang').value,
            images: await read(files.images),
            models: await read(files.models),
            data: Object.fromEntries(used(tables)),
            audio: files.audio && { name: files.audio.name, data: await bytes(files.audio) },
          }),
        ],
        { type: 'text/html' },
      );
    } catch {
      return note("The web page couldn't be made. Check your connection, then try again.");
    }
    await save(fileNameOf(title), page);
    const size = page.size / 1048576;
    note(
      `Web page saved (${size.toFixed(1)} MB). It opens in any browser and plays without the internet.` +
        (size > 20 ? ' It is too large for most email, so share it as a link to a folder, or use smaller files.' : ''),
    );
  } catch (e) {
    note(whyNot(e, 'web page'));
  } finally {
    $('web').disabled = false;
  }
};
