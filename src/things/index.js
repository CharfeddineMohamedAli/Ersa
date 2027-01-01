/**
 * Every thing that a script can make, by its word. Each one has a file that says:
 *   make(o, row)      reads what comes after the name, such as the "H2O" of a molecule
 *   word(o, w, row)   reads a word that only this thing knows, and says whether it did
 *   finish(o, row)    checks the thing when the whole line is read
 *   turn(o, w, row)   does "turn o into w", and says whether it could
 *   data(o, row)      fills it from a data file
 *   tint(o, part, color, row)   colors one part of it
 *   cut(o, row)       cuts it into pieces
 *   size(o)           its width and height at size 1
 *   simulate(how)     works out how a small world moves
 *   pen(tools)        gives the function that draws it: (o, now) => ...
 * All of them can be left out. And these are its habits:
 *   ink     the color it starts with. "next" takes a new one every time
 *   glow    false when it doesn't glow in the neon look
 *   fits    true when a large one has to shrink until it fits on screen
 *   spins   1 when it can spin, or -1 to go the other way around
 *   rotates true when it can rotate
 *   words   the words it knows, to read lines that leave out its name
 *   loose   true when "turn o into ..." works without quotes
 */
import { arrow, radius } from './arrow.js';
import { bars } from './bars.js';
import { code } from './code.js';
import { custom } from './custom.js';
import { dots } from './dots.js';
import { field, flow } from './field.js';
import { angle, line } from './geometry.js';
import { globe } from './globe.js';
import { area, curve, graph, tangent } from './graph.js';
import { box, brace } from './marks.js';
import { model } from './model.js';
import { molecule } from './molecules.js';
import { numberline } from './numberline.js';
import { path } from './path.js';
import { icon, image } from './pictures.js';
import { plane, vector } from './plane.js';
import { point } from './point.js';
import { circle, polygon, rectangle, solids, square, triangle } from './shapes.js';
import { worlds } from './simulate.js';
import { space, surface } from './space.js';
import { table } from './table.js';
import { text } from './text.js';

/* the order decides which word is suggested first after a typing mistake */
export const THINGS = {
  circle,
  square,
  rectangle,
  triangle,
  polygon,
  text,
  equation: text,
  radius,
  arrow,
  graph,
  bars,
  numberline,
  dots,
  ...solids,
  icon,
  image,
  model,
  number: text,
  curve,
  point,
  tangent,
  area,
  plane,
  vector,
  table,
  space,
  surface,
  path,
  brace,
  box,
  line,
  angle,
  field,
  flow,
  code,
  molecule,
  globe,
  ...worlds,
  /* what a script defines itself has its own name, so this isn't a word */
  custom,
};

const usual = () => [360, 360];

/** Gives the function that works out how large a thing is on the stage. */
export const resizer = stage => o => {
  /* in a space, the space decides */
  if (o.spot) return;
  const { size = usual, fits } = THINGS[o.type],
    [w, h] = size(o),
    z = Math.min(o.size * stage.K, (stage.W - 100) / w, fits ? (stage.F.floor - stage.F.top - 40) / h : Infinity);
  o.w = w * z;
  o.h = h * z;
};

/** Gives the function that draws a thing, with a pen for each kind. */
export function drawer(tools) {
  const pens = new Map(),
    of = {};
  for (const [type, { pen }] of Object.entries(THINGS)) {
    if (pen && !pens.has(pen)) pens.set(pen, pen(tools));
    of[type] = pens.get(pen);
  }
  return (o, now) => of[o.b.type](o, now);
}
