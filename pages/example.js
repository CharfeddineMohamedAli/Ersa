/* An animation with its script, which people can play and change. The lessons and the list of commands are made of these. */
import { createPlayer, highlight, LOOKS } from '../src/index.js';

export const make = (tag, props = {}, ...children) => {
  const element = Object.assign(document.createElement(tag), props);
  element.append(...children);
  return element;
};
const players = new Set();

const colored = (script, wrong) =>
  highlight(script).map((words, i) =>
    make(
      'div',
      { className: wrong.has(i + 1) ? 'wrong' : '' },
      ...words.map(({ text, kind }) => {
        const word = make('span', { textContent: text, className: kind === 'color' ? '' : `k-${kind}` });
        if (kind === 'color') word.style.color = LOOKS.night.colors[text.toLowerCase()].replace('#000000', '#93a0d6');
        return word;
      }),
    ),
  );

/** Gives the parts, to be placed on the page: { canvas, script, problems, buttons }. */
export function example(script, name) {
  const area = make('textarea', { value: script, spellcheck: false }),
    behind = make('pre'),
    box = make('div', { className: 'script' }, behind, area),
    canvas = make('canvas'),
    problems = make('ul', { className: 'probs' }),
    play = make('button', { className: 'go', textContent: 'Play' }),
    reset = make('button', { textContent: 'Start over', hidden: true }),
    open = make('a', { className: 'button', textContent: 'Open in the editor' });
  for (const key of ['autocapitalize', 'autocomplete', 'autocorrect']) area.setAttribute(key, 'off');
  area.setAttribute('aria-label', `Script for ${name}`);
  behind.setAttribute('aria-hidden', 'true');
  box.style.height = `calc(${script.split('\n').length + 1} * 1.9em + 24px)`;
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', `Animation for ${name}`);
  problems.setAttribute('aria-live', 'polite');
  play.setAttribute('aria-label', `Play ${name}`);
  area.addEventListener('scroll', () => (behind.style.transform = `translate(${-area.scrollLeft}px, ${-area.scrollTop}px)`), {
    passive: true,
  });

  let player, timer, changed;
  const color = () => behind.replaceChildren(...colored(area.value, new Set(player?.problems.map(p => p.line))));
  const link = () => (open.href = `../#script=${encodeURIComponent(area.value)}`);
  const read = () => {
    changed = false;
    player.load(area.value);
    player.seek(player.duration);
    reset.hidden = area.value === script;
    problems.replaceChildren(
      ...player.problems.map(p => make('li', {}, make('b', { textContent: `Line ${p.line} ` }), p.message)),
    );
    link();
    color();
  };
  const start = () => {
    if (player) return;
    let mine;
    mine = createPlayer(canvas, {
      script: area.value,
      onUpdate: ({ playing }) => {
        if (player && player !== mine) return;
        play.textContent = playing ? 'Pause' : 'Play';
        play.setAttribute('aria-label', `${playing ? 'Pause' : 'Play'} ${name}`);
      },
    });
    player = mine;
    players.add(player);
    const settle = () => player === mine && !player.playing && read();
    mine.ready.then(settle);
    document.fonts?.ready.then(settle);
  };
  /* phones run out of memory with sixty pictures at once, so the ones far away are let go */
  const stop = () => {
    if (!player) return;
    clearTimeout(timer);
    const old = player;
    old.pause();
    player = undefined;
    players.delete(old);
    canvas.width = canvas.height = 1;
  };
  canvas.onclick = play.onclick = () => {
    start();
    clearTimeout(timer);
    if (player.playing) return player.pause();
    if (changed) read();
    for (const other of players) if (other !== player) other.pause();
    player.play();
  };
  reset.onclick = () => {
    area.value = script;
    start();
    read();
    area.focus();
  };
  area.oninput = () => {
    start();
    color();
    changed = true;
    clearTimeout(timer);
    timer = setTimeout(read, 350);
  };
  link();
  color();
  new IntersectionObserver(([entry]) => (entry.isIntersecting ? start() : stop()), { rootMargin: '400px' }).observe(canvas);
  return { canvas, script: box, problems, buttons: make('div', { className: 'row' }, play, reset, open) };
}
