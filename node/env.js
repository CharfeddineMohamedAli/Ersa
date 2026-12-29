/* Reads a private .env file from the folder you are in, then from the project. Values that are already set win. */
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

for (const file of new Set([resolve('.env'), fileURLToPath(new URL('../.env', import.meta.url))])) {
  if (existsSync(file)) process.loadEnvFile(file);
}
