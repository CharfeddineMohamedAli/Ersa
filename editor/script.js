/* Turns what is in the script box into a film, and lists its mistakes. */
import { live, compile, $, cv, floats, still } from './page.js';
import { halt, paint, play } from './playback.js';
import { dropVideo } from './video.js';
import { voiced } from './voice.js';
import { color } from './colors.js';

let timer;
export const build = () => {
  if (live.aloud || live.track) halt();
  dropVideo();
  live.film = compile($('src').value);
  $('look').value = live.film.look ?? 'dark';
  live.time = Math.min(live.time, live.film.total);
  voiced();
  const n = live.film.probs.length;
  $('ptitle').textContent = n ? `${n} to fix` : live.film.steps.length ? 'No mistakes' : 'Nothing to play yet';
  $('ptitle').className = n ? 'bad' : live.film.steps.length ? '' : 'idle';
  cv.classList.toggle('framed', !floats(live.film));
  color();
  $('cprob').hidden = !n;
  $('probs').replaceChildren(
    ...live.film.probs.map(p => {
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
export const load = s => {
  dropVideo();
  halt();
  $('src').value = s;
  live.time = 0;
  build();
  if (still) {
    live.time = live.film.total;
    paint();
  } else play();
};
$('src').oninput = () => {
  clearTimeout(timer);
  timer = setTimeout(build, 350);
};
export const copy = async (b, text) => {
  const was = (b.dataset.t ??= b.textContent);
  try {
    await navigator.clipboard.writeText(text);
    b.textContent = 'Copied';
  } catch {
    b.textContent = 'Copy was blocked';
  }
  setTimeout(() => (b.textContent = was), 1600);
};
$('cprob').onclick = e =>
  copy(
    e.currentTarget,
    `Fix these problems in the script and return the whole script.\n\n${live.film.probs.map(p => `Line ${p.line}: ${p.msg}`).join('\n')}\n\nScript:\n${$('src').value}`,
  );
