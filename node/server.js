/* The editor's local server. It serves the project's files and passes prompts to AI services,
   so that keys stay on this side and never reach the web page. */
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, normalize, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ask, models, services } from './ai.js';

const root = normalize(fileURLToPath(new URL('..', import.meta.url)));
const types = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.png': 'image/png',
};
const LOCAL_NAMES = new Set(['localhost', '127.0.0.1', '[::1]']);

export function createEditorServer(env = process.env) {
  return createServer(async (request, response) => {
    const send = (status, body, type = 'application/json') => {
      if (!response.writableEnded)
        response.writeHead(status, { 'content-type': `${type}; charset=utf-8`, 'x-content-type-options': 'nosniff' }).end(body);
    };
    const json = (status, data) => send(status, JSON.stringify(data));
    try {
      /* other websites must not be able to use this server, and with it the keys */
      const host = new URL(`http://${request.headers.host}`);
      const { origin } = request.headers;
      if (!LOCAL_NAMES.has(host.hostname) || (origin && origin !== host.origin))
        return json(403, { error: 'This server only answers its own page.' });
      const { pathname } = new URL(request.url, host);
      if (pathname === '/api/ai') {
        if (request.method === 'GET') return json(200, await offer(env));
        if (request.method !== 'POST' || !/^application\/json/.test(request.headers['content-type'] ?? ''))
          return json(400, { error: 'Send JSON.' });
        return await answer(request, response, env, json);
      }
      let path = decodeURIComponent(pathname);
      if (path.endsWith('/')) path += 'index.html';
      const inside = relative(root, normalize(join(root, path)));
      /* names that start with a dot are private: .env holds the keys, and ".." leaves the project */
      if (inside.split(sep).some(part => part.startsWith('.'))) return send(404, 'Not found', 'text/plain');
      return send(200, await readFile(join(root, inside)), types[extname(inside)] ?? 'text/plain');
    } catch {
      return send(404, 'Not found', 'text/plain');
    }
  });
}

async function offer(env) {
  return {
    services: await Promise.all(
      services(env).map(async service => {
        const { id, name, free, setup } = service;
        if (!service.ready) return { id, name, free, setup, ready: false, models: [] };
        try {
          const names = await models(service);
          return {
            id,
            name,
            free,
            setup,
            ready: names.length > 0,
            models: names,
            problem: names.length ? undefined : 'No models found.',
          };
        } catch (e) {
          return { id, name, free, setup, ready: false, models: [], problem: e.message };
        }
      }),
    ),
  };
}

async function answer(request, response, env, json) {
  let text = '';
  for await (const part of request) {
    text += part;
    if (text.length > 1e6) return json(413, { error: 'That is too long.' });
  }
  const stop = new AbortController();
  response.on('close', () => stop.abort());
  try {
    const { service: id, model, prompt } = JSON.parse(text);
    const service = services(env).find(s => s.id === id && s.ready);
    if (!service || typeof model !== 'string' || !model || typeof prompt !== 'string' || !prompt)
      return json(400, { error: 'Pick an AI and a model first.' });
    return json(200, { text: await ask(service, model, prompt, stop.signal) });
  } catch (e) {
    return json(502, { error: e instanceof SyntaxError ? "The answer couldn't be read." : e.message });
  }
}
