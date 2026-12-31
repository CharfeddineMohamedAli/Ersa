/* An AI writes the script. */
import { writeScript } from '../src/index.js';
import { $, compile, tables } from './page.js';
import { load } from './script.js';

let askAI = null, // (prompt, signal) => text
  who = 'Claude',
  ctl = null,
  before = null;
const tell = m => {
  $('asknote').textContent = m;
};
const KEEP = ['narr', 'mode', 'len', 'level', 'topic'];
const WHY = {
  not_granted: "Claude wasn't allowed to help here. You can still type or paste a script below.",
  sampling_disabled: "Claude isn't available for this account. You can still type or paste a script below.",
  rate_limited: 'Claude is busy or your usage limit is reached. Try again later.',
  session_expired: 'Sign in to Claude again, then retry.',
  refused: "Claude can't write about that. Try another topic.",
  cancelled: 'Stopped. Your script is unchanged.',
};
const test = script => {
  const film = compile(script);
  return {
    problems: film.probs.map(p => ({ line: p.line, message: p.msg })),
    duration: film.steps.length ? film.total : 0,
  };
};
$('askform').onsubmit = async e => {
  e.preventDefault();
  if (ctl) {
    ctl.abort();
    return;
  }
  const words = $('topic').value.trim(),
    edit = $('mode').value === 'edit';
  if (!words) {
    tell(edit ? 'Say what to change first.' : 'Type a topic first.');
    $('topic').focus();
    return;
  }
  if (!window.claude && !$('model').value) {
    tell('Choose a model first.');
    $('model').focus();
    return;
  }
  const { signal } = (ctl = new AbortController());
  $('write').textContent = 'Stop';
  tell(`${who} is writing. This can take a minute or more.`);
  try {
    const made = await writeScript({
      ask: prompt => askAI(prompt, signal),
      test,
      data: tables,
      ...(edit ? { change: words, script: $('src').value } : { topic: words }),
      length: $('len').value,
      audience: $('level').value,
      narration: $('narr').value === 'yes',
      onFix: n => tell(`The first try had ${n} problem${n > 1 ? 's' : ''}. ${who} is fixing ${n > 1 ? 'them' : 'it'}.`),
    });
    if (!made.plays) tell(`${who} didn't send a script that can play. Try wording the topic another way.`);
    else {
      before = $('src').value;
      $('undo').hidden = false;
      load(made.script);
      $('undo').textContent = 'Bring back my last script';
      const n = made.problems.length;
      tell(
        (n
          ? `Ready, with ${n} problem${n > 1 ? 's' : ''} left. They're listed under the script.`
          : made.firstProblems
            ? `Ready. The checker found problems in the first try, and ${who} fixed them.`
            : 'Ready. No layout problems on the first try.') + ' Check the facts before you share it.',
      );
    }
  } catch (x) {
    tell(
      WHY[x?.code] ||
        (x?.shown ? `${x.message} Your script is unchanged.` : 'Something went wrong. Your script is unchanged, so try again.'),
    );
  }
  ctl = null;
  $('write').textContent = 'Write it';
};
$('undo').onclick = () => {
  const now = $('src').value;
  load(before);
  before = now;
  $('undo').textContent = $('undo').textContent.startsWith('Bring') ? "Go back to the AI's script" : 'Bring back my last script';
};
$('mode').onchange = () => {
  const ed = $('mode').value === 'edit';
  $('topic').placeholder = ed ? 'Make the circle red and add an ending' : 'Why the sky is blue';
  $('len').disabled = $('level').disabled = $('narr').disabled = ed;
};
for (const k of KEEP) {
  try {
    const v = localStorage.getItem('ask-' + k);
    if (v) $(k).value = v;
  } catch {}
  $(k).addEventListener('input', () => {
    try {
      localStorage.setItem('ask-' + k, $(k).value);
    } catch {}
  });
}
$('mode').onchange();
/* Inside Claude, Claude writes. On the local server, people pick a free local AI or one they have a key for. */
async function connect() {
  if (window.claude) {
    const sample = await window.claude.use?.('sample').catch(() => null);
    if (!sample) return;
    askAI = async (prompt, signal) => (await sample(prompt, { signal, cache: false })).text;
    $('ask').hidden = false;
    return;
  }
  const offer = await fetch('./api/ai')
    .then(r => (r.ok ? r.json() : null))
    .catch(() => null);
  if (!offer?.services) {
    /* an ordinary website or a plain file has no server to keep keys safe, so people bring the script from their own AI */
    $('ask').hidden = $('online').hidden = false;
    /* visitors see the animation first */
    document.querySelector('main').after($('ask'));
    $('askform').hidden = $('asknote').hidden = true;
    return;
  }
  const ready = offer.services.filter(s => s.ready);
  $('ask').hidden = false;
  $('setup').hidden = ready.length > 0;
  $('askform').hidden = $('asknote').hidden = !ready.length;
  $('setupnote').textContent = offer.services
    .filter(s => s.problem && !s.free)
    .map(s => s.problem)
    .join(' ');
  if (!ready.length) return;
  for (const label of document.querySelectorAll('#ask .pick')) label.hidden = false;
  const kept = key => {
    try {
      return localStorage.getItem(key);
    } catch {}
  };
  const keep = (key, value) => {
    try {
      localStorage.setItem(key, value);
    } catch {}
  };
  const pick = () => {
    const s = ready.find(s => s.id === $('service').value);
    who = s.name.split(',')[0];
    const last = kept('ai-model-' + s.id);
    /* a paid model is never chosen for anyone */
    $('model').replaceChildren(
      ...(s.free || s.models.includes(last) ? [] : [new Option('Choose a model', '')]),
      ...s.models.map(m => new Option(m, m)),
    );
    if (s.models.includes(last)) $('model').value = last;
    tell(
      s.free
        ? 'This runs on your computer, for free. A small model makes more mistakes than a large one.'
        : s.id === 'other'
          ? 'This uses the server you set up.'
          : `This uses your own key, and ${who} bills you for it.`,
    );
  };
  $('service').replaceChildren(...ready.map(s => new Option(s.name, s.id)));
  const last = kept('ai-service');
  if (ready.some(s => s.id === last)) $('service').value = last;
  $('service').onchange = () => {
    keep('ai-service', $('service').value);
    pick();
  };
  $('model').onchange = () => keep('ai-model-' + $('service').value, $('model').value);
  pick();
  askAI = async (prompt, signal) => {
    let data;
    try {
      const r = await fetch('./api/ai', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ service: $('service').value, model: $('model').value, prompt }),
        signal,
      });
      data = await r.json();
    } catch {
      throw signal.aborted
        ? { code: 'cancelled' }
        : { shown: true, message: "The editor's server stopped answering. Is it still running?" };
    }
    if (data.error) throw { shown: true, message: data.error };
    return data.text;
  };
}
connect();
