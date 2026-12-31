/* The colors, how the whole picture can look, and the video formats. */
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
  cyan: '#3fd0e0',
  brown: '#b98256',
  white: '#ffffff',
  gray: '#9a9a9a',
  black: '#000000',
};
/* How the whole picture looks. "back" goes from the middle to the edge, "ink" is for words, and the others are quieter and quieter */
const DARK = {
  back: ['#0e0e0e'],
  colors: { ...COL, ink: '#ffffff' },
  soft: '#c4c4c4',
  dim: '#9a9a9a',
  line: '#8a8a8a',
  axes: [
    [196, 196, 196],
    [58, 62, 74],
  ],
  hides: 'black',
};
const LIGHT_COLORS = {
  blue: '#1f62d6',
  red: '#d42a3c',
  green: '#1b8748',
  yellow: '#dc9d00',
  orange: '#dd650a',
  purple: '#7b46d8',
  pink: '#d13c8f',
  cyan: '#0b8a9c',
  brown: '#7d4e2a',
  white: '#ffffff',
  gray: '#7a7a7a',
  black: '#000000',
  ink: '#1c1c1c',
};
export const LOOKS = {
  dark: DARK,
  night: { ...DARK, back: ['#1c2a5c', '#070b1d'], glow: true },
  board: {
    ...DARK,
    back: ['#28503f', '#17332a'],
    colors: {
      blue: '#8ec7ff',
      red: '#ff9191',
      green: '#a8e59f',
      yellow: '#ffe37d',
      orange: '#ffbf85',
      purple: '#d0b6ff',
      pink: '#ffb3d6',
      cyan: '#9deaf0',
      brown: '#dcb591',
      white: '#ffffff',
      gray: '#a9b9af',
      black: '#000000',
      ink: '#f4f1e6',
    },
    soft: '#d5ddd2',
    dim: '#a9b9af',
    line: '#93a79b',
  },
  light: {
    back: ['#fbfbf9'],
    colors: LIGHT_COLORS,
    soft: '#4a4a4a',
    dim: '#6b6b6b',
    line: '#8d8d8d',
    axes: [
      [90, 90, 90],
      [205, 207, 212],
    ],
    hides: 'white',
  },
  paper: {
    back: ['#faf3e3', '#efe3ca'],
    colors: {
      ...LIGHT_COLORS,
      blue: '#2c5f9e',
      red: '#b8392f',
      green: '#4b7f3a',
      yellow: '#cf9320',
      orange: '#c8641f',
      gray: '#857a6a',
      ink: '#382c21',
    },
    soft: '#5b4e40',
    dim: '#7a6d5d',
    line: '#9c8f7d',
    axes: [
      [98, 86, 72],
      [214, 201, 176],
    ],
    squares: 'rgba(120, 95, 50, 0.09)',
    hides: 'white',
  },
};
