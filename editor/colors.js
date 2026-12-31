/* The colored words behind the script. */
import { highlight, LOOKS } from '../src/index.js';
import { $, live } from './page.js';

let shown = 0;
export const follow = line => {
  if (line === shown) return;
  shown = line;
  for (const row of $('colors').querySelectorAll('.now')) row.classList.remove('now');
  if (live.film.steps.length) $('colors').children[line - 1]?.classList.add('now');
};
export const color = () => {
  const wrong = new Set(live.film.probs.map(q => q.line));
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
