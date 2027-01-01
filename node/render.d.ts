import type { Format, Model } from '../src/index.js';
export interface RenderOptions {
  script: string;
  format?: Format;
  quality?: 'standard' | 'high';
  captions?: boolean;
  /** The folder that holds the script's images. */
  folder?: string;
  /** A folder of fonts to use. */
  fonts?: string;
}
export function renderVideo(
  options: RenderOptions & { out: string; fps?: number; audio?: string; onProgress?(part: number): void },
): Promise<{ width: number; height: number; seconds: number }>;
/** One HTML file that plays the script, with everything it needs inside. */
export function renderPage(
  options: Omit<RenderOptions, 'quality' | 'fonts'> & { title?: string; audio?: string; voice?: boolean },
): Promise<string>;
export function renderFrame(options: RenderOptions & { time?: number }): Promise<Buffer>;
/** The whole video as one PNG picture, with up to "count" moments (12 when left out). */
export function renderStoryboard(options: RenderOptions & { count?: number }): Promise<Buffer>;
export function loadFiles(
  script: string,
  folder: string,
): Promise<{
  images: Record<string, { width: number; height: number }>;
  models: Record<string, Model>;
  data: Record<string, string>;
}>;
export function fileNames(script: string, kind: 'image' | 'model' | 'data'): string[];
