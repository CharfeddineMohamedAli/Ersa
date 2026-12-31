/* Asks an AI for a script, checks it, and gives the AI one chance to fix what the checker finds.
   Nothing here depends on which AI it is. */
import { EXAMPLES } from '../data/examples.js';
import { readTable } from './data.js';
import { GUIDE } from './guide.js';

export const LENGTHS = {
  short: 'about 15 seconds, one idea',
  medium: 'about 30 seconds, two or three ideas',
  long: 'about 60 seconds, four or five ideas',
};
export const AUDIENCES = {
  kids: 'a young child, with everyday words and no formulas',
  beginners: 'a curious adult or student with no background',
  advanced: 'someone who knows the basics and wants the detail',
};

const RULES = `${GUIDE}\n\nThe example below shows good style:\n${EXAMPLES.Gravity}\n\nReply with only the script, with no code fence and no comment outside it.`;
const only = text => {
  const plain = text.replace(/<think>[\s\S]*?<\/think>/g, '');
  return (/```[^\n]*\n([\s\S]*?)```/.exec(plain)?.[1] ?? plain).trim();
};
const list = problems => problems.map(p => `Line ${p.line}: ${p.message}`).join('\n');

/**
 * ask(prompt) must return the AI's answer as text.
 * test(script) must return { problems: [{ line, message }], duration }, as check() does.
 * Give a topic to get a new script, or a script and a change to edit one.
 * The answer holds the script, its remaining problems, and how many the first try had.
 */
export async function writeScript({
  ask,
  test,
  topic,
  change,
  script,
  length = 'medium',
  audience = 'beginners',
  narration = true,
  data = {},
  onFix,
}) {
  /* the AI only gets the names of the columns. The rows stay with the person */
  const files = Object.entries(data)
    .map(([name, text]) => {
      try {
        const { columns, rows } = readTable(text);
        return `"${name}": ${rows.length} ${rows.length === 1 ? 'row' : 'rows'}, with the columns ${columns.join(', ')}`;
      } catch {
        return null;
      }
    })
    .filter(Boolean);
  const extra = files.length
    ? `\n\nThe person added these data files. Use them if they fit, like: data d "${Object.keys(data)[0]}"\n${files.join('\n')}`
    : '';
  const task = change
    ? `Change this script as asked, and keep the rest as it is.\n\nChange: ${change}\n\nScript:\n${script}`
    : `Write a script that explains: ${topic}\nLength: ${LENGTHS[length]}.\nAudience: ${AUDIENCES[audience]}.\n${narration ? 'Add say lines that tell the story in spoken sentences.' : 'Do not use say.'}\nUse the language the topic is written in for all text and narration. Be accurate. Show the idea with shapes, arrows or graphs that move, not only text.`;
  const read = async prompt => {
    const text = only(await ask(prompt));
    const { problems, duration } = test(text);
    return { script: text, problems, plays: duration > 0 };
  };
  const first = await read(`${RULES}\n\n${task}${extra}`);
  const count = first.problems.length || (first.plays ? 0 : 1);
  if (!count) return { ...first, firstProblems: 0 };
  onFix?.(count);
  const second = await read(
    `${RULES}\n\nFix every problem in this script and return the whole script.\n\n${list(first.problems) || 'It has no animation steps.'}\n\nScript:\n${first.script}`,
  ).catch(e => {
    if (e?.code === 'cancelled') throw e;
    return first;
  });
  const better = second.plays && (!first.plays || second.problems.length < first.problems.length);
  return { ...(better ? second : first), firstProblems: count };
}
