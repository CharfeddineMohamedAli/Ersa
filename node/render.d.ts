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
export function renderFrame(options: RenderOptions & { time?: number }): Promise<Buffer>;
export function loadFiles(
  script: string,
  folder: string,
): Promise<{
  images: Record<string, { width: number; height: number }>;
  models: Record<string, Model>;
  data: Record<string, string>;
}>;
export function fileNames(script: string, kind: 'image' | 'model' | 'data'): string[];
