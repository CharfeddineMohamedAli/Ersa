import { SOLIDS } from './solids.js';

/* The vocabulary of the language, its colors and its video formats. */

/* each format: stage size, where content starts and stops, and where captions sit.
   Tall keeps clear of the top and bottom, where phone apps put their own buttons. */
export const FORMATS = {
  wide: { w: 1600, h: 900, top: 50, floor: 850, capFloor: 765, capY: 840, capLines: 2, mid: 450, capMid: 425, px: 1280 },
  tall: { w: 900, h: 1600, top: 150, floor: 1360, capFloor: 1175, capY: 1300, capLines: 4, mid: 800, capMid: 710, px: 720 },
  square: { w: 1200, h: 1200, top: 50, floor: 1150, capFloor: 995, capY: 1100, capLines: 3, mid: 620, capMid: 560, px: 960 },
};
export const COL = {
  blue: '#4d8dff',
  red: '#ff4d5e',
  green: '#3ecf7a',
  yellow: '#ffd23f',
  orange: '#ff9440',
  purple: '#b07cff',
  pink: '#ff7ac0',
  white: '#ffffff',
  gray: '#9a9a9a',
};
export const SHAPES = ['circle', 'square', 'rectangle', 'triangle'],
  TYPES = [
    ...SHAPES,
    'text',
    'equation',
    'radius',
    'arrow',
    'graph',
    'bars',
    'numberline',
    'dots',
    ...SOLIDS,
    'icon',
    'image',
    'model',
  ],
  VERBS = [
    'draw',
    'show',
    'fade',
    'move',
    'turn',
    'cut',
    'rearrange',
    'wait',
    'say',
    'color',
    'resize',
    'flash',
    'spin',
    'zoom',
    'pan',
    'orbit',
    'view',
  ],
  RESERVED = [
    ...SHAPES,
    'text',
    'equation',
    'radius',
    'arrow',
    'graph',
    'draw',
    'show',
    'fade',
    'move',
    'turn',
    'cut',
    'rearrange',
    'wait',
    'say',
  ];
