/* Stands in for a canvas, so scripts can be checked where there is none, such as Node.
   Text widths are estimates based on Arial, so a very tight fit can be judged differently in a browser. */
import { createEngine } from '../engine.js';

const NARROW = /[iljtfrI.,:;'!|()[\] ]/;
const WIDE = /[mwMW%@—]/;
function paperCanvas() {
  const state = { font: '16px sans-serif' };
  const context = new Proxy(state, {
    get(target, key) {
      if (key === 'measureText') {
        return text => {
          const size = Number(/([\d.]+)px/.exec(target.font)?.[1] ?? 16);
          let width = 0;
          for (const c of text) width += NARROW.test(c) ? 0.32 : WIDE.test(c) ? 0.89 : /[A-Z]/.test(c) ? 0.7 : 0.57;
          return { width: width * size };
        };
      }
      return key in target ? target[key] : () => {};
    },
  });
  return { getContext: () => context };
}

/** Finds the problems in a script without drawing it. */
export function check(script, { format = 'wide', captions = true, images, models, data } = {}) {
  const film = createEngine(paperCanvas(), { format, captions, images, models, data }).compile(script);
  return { problems: film.probs.map(p => ({ line: p.line, message: p.msg })), duration: film.total };
}
