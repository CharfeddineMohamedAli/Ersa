/**
 * The engine reads a script, lays out every scene, checks it and draws it. This file puts its parts together.
 *
 * compile(script) returns a "film": { steps, cues, total, probs }.
 *   Each step holds the scene before (a) and after (b); render() blends between them,
 *   so any moment can be drawn directly, in any order.
 * setImages({ name: picture }) gives the pictures that image lines can use. Until it is called,
 *   any name is accepted and drawn as an empty frame, so scripts can be checked without the files.
 * setModels({ name: model }) does the same for 3D models, which come from readModel().
 * render(film, time, { width, hold }) draws one moment.
 *   width sets the canvas width in pixels. hold keeps one caption on screen.
 */
import { typesetter } from './engine/equation.js';
import { layoutOf } from './engine/layout.js';
import { pensOf } from './engine/pens.js';
import { rendererOf } from './engine/render.js';
import { stageOf } from './engine/stage.js';
import { readerOf } from './language/read.js';
import { THINGS, drawer, resizer } from './things/index.js';

export function createEngine(canvas, options = {}) {
  const stage = stageOf(canvas, options),
    { g, stroke, fitText, setFormat, setCaptions, setImages, setModels, setData } = stage,
    equations = typesetter(g),
    layout = layoutOf(stage, equations),
    { compile } = readerOf(stage, { ...equations, ...layout, resize: resizer(stage) }),
    draw = drawer({ stage, g, stroke, fitText, ...equations, ...pensOf(stage) }),
    { render } = rendererOf(stage, layout, draw, type => THINGS[type].glow !== false);
  return { compile, render, setFormat, setCaptions, setImages, setModels, setData };
}
