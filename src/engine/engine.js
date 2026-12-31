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
import { readerOf } from '../language/read.js';
import { chartsOf } from '../things/charts.js';
import { contentsOf } from '../things/contents.js';
import { extras } from '../things/extras.js';
import { globes } from '../things/globe.js';
import { chemist } from '../things/molecules.js';
import { plotter } from '../things/plots.js';
import { spacesOf } from '../things/scene3d.js';
import { shapesOf } from '../things/shapes.js';
import { worlds } from '../things/simulate.js';
import { typesetter } from './equation.js';
import { layoutOf } from './layout.js';
import { rendererOf } from './render.js';
import { stageOf } from './stage.js';
import { blend, lerp, num } from './tools.js';

export function createEngine(canvas, options = {}) {
  const stage = stageOf(canvas, options),
    { g, stroke, fitText, setFormat, setCaptions, setImages, setModels, setData } = stage,
    equations = typesetter(g),
    layout = layoutOf(stage, equations),
    { compile } = readerOf(stage, { ...equations, ...layout, ...contentsOf(stage) });
  /* everything that can be drawn */
  const shapes = shapesOf(stage),
    { render } = rendererOf(stage, {
      ...equations,
      ...layout,
      ...shapes,
      ...chartsOf(stage),
      ...spacesOf(stage, shapes),
      plots: plotter({ g, stroke, fitText, lerp, num, skin: () => stage.skin }),
      drawWorld: worlds({ g, stroke, lerp, colors: () => stage.skin.colors }),
      drawMolecule: chemist({ g, fitText, skin: () => stage.skin }),
      drawGlobe: globes({ g, fitText, skin: () => stage.skin, blend }),
      more: extras({ g, stroke, fitText, lerp, drawIcon: shapes.drawIcon, blend, colorOf: c => stage.skin.colors[c] }),
    });
  return { compile, render, setFormat, setCaptions, setImages, setModels, setData };
}
