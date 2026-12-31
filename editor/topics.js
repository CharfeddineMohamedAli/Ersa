/* Something to start from: the topics by subject, each with a small picture. */
import { EXAMPLES as EX, TOPICS, createEngine } from '../src/index.js';
import { $ } from './page.js';
import { load } from './script.js';

export const scriptOf = t => t.script ?? EX[t.example],
  used = new Set(TOPICS.flatMap(q => q.topics.map(t => t.example))),
  subjects = [
    ...TOPICS,
    {
      subject: 'More examples',
      plain: true,
      topics: Object.keys(EX)
        .filter(k => !used.has(k))
        .map(k => ({ title: k, example: k })),
    },
  ],
  known = new Set([...Object.values(EX), ...TOPICS.flatMap(q => q.topics.map(scriptOf))]);
/* the script that was here goes nowhere: one tap brings it back */
export const keep = (before, why) => {
  $('why').textContent = why;
  $('linked').hidden = false;
  $('mine').onclick = () => {
    $('linked').hidden = true;
    load(before);
    mark();
  };
  try {
    localStorage.setItem('scene-script-before', before);
  } catch {}
};
const mark = () => {
  for (const b of $('ex').children) b.setAttribute('aria-pressed', b.script === $('src').value);
};
export const open = subject => {
  for (const b of $('subjects').children) b.setAttribute('aria-pressed', b.textContent === subject.subject);
  $('ex').className = subject.plain ? 'plain' : '';
  const later = [];
  $('ex').replaceChildren(
    ...subject.topics.map(t => {
      const b = document.createElement('button'),
        script = scriptOf(t);
      b.script = script;
      if (!subject.plain) {
        const c = document.createElement('canvas');
        c.setAttribute('aria-hidden', 'true');
        later.push(() => {
          const small = createEngine(c),
            film = small.compile(script);
          small.render(film, film.total * 0.6, { width: 304 });
        });
        b.append(c);
      }
      b.append(t.title);
      b.onclick = () => {
        const before = $('src').value;
        load(script);
        $('linked').hidden = true;
        if (before.trim() && !known.has(before)) keep(before, 'Your own script is safe.');
        mark();
      };
      return b;
    }),
  );
  $('ex').scrollLeft = 0;
  mark();
  /* one picture at a time, so that the page never waits for them */
  const next = () => {
    later.shift()?.();
    if (later.length && $('subjects').querySelector('[aria-pressed="true"]')?.textContent === subject.subject)
      setTimeout(next, 20);
  };
  setTimeout(next, 60);
};
$('subjects').append(
  ...subjects.map(q => {
    const b = document.createElement('button');
    b.textContent = q.subject;
    b.onclick = () => open(q);
    return b;
  }),
);
