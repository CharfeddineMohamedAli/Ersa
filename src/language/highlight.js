/* Says what every word of a script is, so that an editor can color it. */
import { COL } from '../data/looks.js';
import { isAction, isThing } from './natural.js';
import { TYPES, VERBS } from './words.js';

const own = (o, k) => Object.hasOwn(o, k);
/* words that can follow a kind of thing and are not its name */
const DETAIL =
  /^(at|above|below|inside|left|right|top|bottom|center|middle|size|color|from|on|of|in|to|and|the|under|over|around|with|filled|shiny|glowing|numbers|plain|length|angle|double|slowing|falling|mark|small|big)$/;

/**
 * Gives a list of lines, each a list of { text, kind }. Joined together, the texts are the script again.
 * kind: note, words (in quotes), number, action, thing, name, color or plain.
 */
export function highlight(script) {
  const rows = script.split('\n'),
    names = new Set();
  for (const row of rows) {
    const [first, second] = row
      .trim()
      .toLowerCase()
      .split(/[\s,]+/);
    if ((TYPES.includes(first) || isThing(first) || first === 'group') && /^[a-z]\w*$/.test(second ?? ''))
      if (!DETAIL.test(second) && !own(COL, second)) names.add(second);
  }
  return rows.map(row => {
    if (/^\s*(#|\/\/)/.test(row)) return [{ text: row, kind: 'note' }];
    let start = true;
    return [...row.matchAll(/"[^"]*"?|[a-z]\w*|-?\d+\.?\d*%?|\s+|./gi)].map(([text]) => {
      const word = text.toLowerCase();
      let kind = 'plain';
      if (text[0] === '"') kind = 'words';
      else if (/^-?\d/.test(text)) kind = 'number';
      else if (/^[a-z]/.test(word)) {
        if (names.has(word) && !start) kind = 'name';
        else if (own(COL, word)) kind = 'color';
        else if (word !== 'color' && start && (word === 'with' || VERBS.includes(word) || isAction(word))) kind = 'action';
        else if ((TYPES.includes(word) || isThing(word)) && (start || !DETAIL.test(word))) kind = 'thing';
        else if (start && word === 'color') kind = 'action';
        start = word === 'with' || word === 'then';
      }
      return { text, kind };
    });
  });
}
