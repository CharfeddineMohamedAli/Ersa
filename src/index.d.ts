export type Format = 'wide' | 'tall' | 'square';
export interface Problem {
  line: number;
  message: string;
}
export interface Player {
  /** Resolves once the images, models and data are loaded. */
  readonly ready: Promise<void>;
  readonly time: number;
  readonly duration: number;
  readonly playing: boolean;
  readonly problems: Problem[];
  /** What the script says, and when. */
  readonly captions: { text: string; start: number; end: number }[];
  /** The name of the look, such as "dark". */
  readonly look: string;
  play(): void;
  pause(): void;
  seek(seconds: number): void;
  load(script: string): void;
  setFormat(format: Format): void;
}
export interface PlayerOptions {
  script?: string;
  format?: Format;
  captions?: boolean;
  autoplay?: boolean;
  /** File names used in the script, each with a URL or a loaded picture. */
  images?: Record<string, string | CanvasImageSource>;
  /** 3D files used in the script, each with a URL or the file's bytes. */
  models?: Record<string, string | ArrayBuffer | Uint8Array>;
  /** Data files used in the script, each with a URL or the text of the file. */
  data?: Record<string, string>;
  onUpdate?(state: { time: number; duration: number; playing: boolean }): void;
}
export function createPlayer(canvas: HTMLCanvasElement, options?: PlayerOptions): Player;
export function check(
  script: string,
  options?: {
    format?: Format;
    captions?: boolean;
    images?: Record<string, { width: number; height: number }>;
    models?: Record<string, Model>;
    /** The text of the data files, by name. */
    data?: Record<string, string>;
  },
): { problems: Problem[]; duration: number };
/** The text to give an AI so that it can write scripts. */
export const GUIDE: string;
export const EXAMPLES: Record<string, string>;
/** The words of a script with what they are, line by line, to color them in an editor. */
export function highlight(
  script: string,
): { text: string; kind: 'note' | 'words' | 'number' | 'action' | 'thing' | 'name' | 'color' | 'plain' }[][];
/** What people can start from in the editor. A topic has its own script, or the name of an example. */
export const TOPICS: { subject: string; topics: { title: string; script?: string; example?: string }[] }[];
/** The built-in icons, by name. */
export const ICONS: Record<string, { area: string[]; line: string[] }>;
/** A 3D model that has been read, ready to draw. */
export interface Model {
  points: Float32Array;
  normals: Float32Array;
  colors: Uint8Array | null;
}
/** Data that has been read: the names of its columns, as written and as used in a script, and its rows. */
export interface Table {
  heads: string[];
  columns: string[];
  rows: (string | number)[][];
}
/** Reads the text of a CSV file. */
export function readTable(text: string): Table;
/** Reads a GLB, STL or OBJ file. */
export function readModel(name: string, data: ArrayBuffer | Uint8Array): Model;
export const FORMATS: Record<Format, { w: number; h: number; px: number; [key: string]: number }>;
export function formula(text: string): (x: number) => number;
export interface Film {
  steps: unknown[];
  cues: { t0: number; end: number; text: string; line: number }[];
  total: number;
  probs: { line: number; msg: string }[];
}
/** The lower-level API that createPlayer uses. It may change before version 1. */
export function createEngine(
  canvas: HTMLCanvasElement,
  options?: {
    format?: Format;
    captions?: boolean;
    images?: Record<string, CanvasImageSource>;
    models?: Record<string, Model>;
    /** The text of the data files, by name. */
    data?: Record<string, string>;
    Path2D?: unknown;
    createCanvas?: unknown;
  },
): {
  compile(script: string): Film;
  render(film: Film, time: number, options?: { width?: number; hold?: Film['cues'][number] | null }): unknown;
  setFormat(format: Format): void;
  setCaptions(on: boolean): void;
  setImages(images: Record<string, CanvasImageSource> | null): void;
  setModels(models: Record<string, Model> | null): void;
  setData(files: Record<string, string> | null): void;
};

export const LENGTHS: Record<'short' | 'medium' | 'long', string>;
export const AUDIENCES: Record<'kids' | 'beginners' | 'advanced', string>;
/** Asks any AI for a script, checks it, and lets the AI fix it once. */
export function writeScript(options: {
  ask(prompt: string): Promise<string>;
  test(script: string): { problems: Problem[]; duration: number };
  topic?: string;
  change?: string;
  script?: string;
  length?: 'short' | 'medium' | 'long';
  audience?: 'kids' | 'beginners' | 'advanced';
  narration?: boolean;
  /** Data files the script can use. The AI gets their names and columns, not their rows. */
  data?: Record<string, string>;
  onFix?(problems: number): void;
}): Promise<{ script: string; problems: Problem[]; plays: boolean; firstProblems: number }>;

/** The styles a script can ask for with "look". */
export const LOOKS: Record<'dark' | 'night' | 'board' | 'light' | 'paper', object>;
/** Draws a whole film as one picture: a few moments side by side, each with its time. */
export function drawStoryboard<Canvas extends { width: number; height: number }>(options: {
  film: Film;
  canvas: Canvas;
  /** Paints one moment on the canvas. */
  draw(time: number): void;
  /** Gives an empty canvas. */
  make(width: number, height: number): Canvas;
  /** How many moments at most (12 when left out). */
  count?: number;
}): Canvas;
