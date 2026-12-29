import assert from 'node:assert/strict';
import { once } from 'node:events';
import { rmSync, writeFileSync } from 'node:fs';
import { createServer, request } from 'node:http';
import { after, before, test } from 'node:test';
import { ask, models, services } from '../node/ai.js';
import { createEditorServer } from '../node/server.js';
import { check, writeScript } from '../src/index.js';

/* stands in for the AI services, so the tests need no key, no model and no network */
const seen = [];
const fake = createServer(async (q, a) => {
  let body = '';
  for await (const part of q) body += part;
  seen.push({ url: q.url, headers: q.headers, body: body && JSON.parse(body) });
  const json = (data, status = 200) => a.writeHead(status, { 'content-type': 'application/json' }).end(JSON.stringify(data));
  if (q.url === '/api/tags') return json({ models: [{ name: 'small:1b' }, { name: 'nomic-embed-text' }] });
  if (q.url === '/api/chat') {
    a.write('{"message":{"content":"<think>hm</think>circle c\\n"}}\n{"message":{"con');
    return setTimeout(() => a.end('tent":"draw c"}}\n{"done":true}'), 20);
  }
  if (q.url.startsWith('/models')) return json({ data: [{ id: 'models/text-1' }, { id: 'tts-1' }] });
  if (q.url === '/messages')
    return json({
      content: [
        { type: 'thinking', thinking: 'x' },
        { type: 'text', text: 'hello' },
      ],
    });
  if (body.includes('secret-please')) return json({ error: { message: 'bad key sk-secret' } }, 401);
  return json({ choices: [{ message: { content: 'hello' } }] });
});
let url, editor, port;
before(async () => {
  await once(fake.listen(0, '127.0.0.1'), 'listening');
  url = `http://127.0.0.1:${fake.address().port}`;
  editor = createEditorServer({ OLLAMA_URL: url, AI_URL: url, AI_KEY: 'sk-secret' });
  await once(editor.listen(0, '127.0.0.1'), 'listening');
  port = editor.address().port;
});
after(() => (fake.close(), editor.close()));
const at = (path, options) => fetch(`http://127.0.0.1:${port}${path}`, options);
const post = (body, headers = {}) =>
  at('/api/ai', { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body) });

test('the free option comes first and needs no key', () => {
  const list = services({});
  assert.equal(list[0].id, 'ollama');
  assert.ok(list[0].free && list[0].ready);
  assert.ok(list.slice(1).every(s => !s.ready));
});

test('talks to each kind of service', async () => {
  const [ollama, claude, openai] = services({ OLLAMA_URL: url, ANTHROPIC_API_KEY: 'k1', OPENAI_API_KEY: 'k2' });
  assert.deepEqual(await models(ollama), ['small:1b']);
  assert.match(await ask(ollama, 'small:1b', 'hi'), /circle c\s+draw c/);
  assert.equal(await ask({ ...claude, url }, 'm', 'hi'), 'hello');
  assert.equal(seen.at(-1).headers['x-api-key'], 'k1');
  assert.deepEqual(await models({ ...openai, url }), ['text-1']);
  assert.equal(await ask({ ...openai, url }, 'm', 'hi'), 'hello');
  assert.equal(seen.at(-1).headers.authorization, 'Bearer k2');
});

test('the page gets models but never keys', async () => {
  const text = await (await at('/api/ai')).text();
  assert.match(text, /small:1b/);
  assert.doesNotMatch(text, /sk-secret/);
  assert.deepEqual(await (await post({ service: 'other', model: 'm', prompt: 'hi' })).json(), { text: 'hello' });
  const bad = await (await post({ service: 'other', model: 'm', prompt: 'secret-please' })).json();
  assert.match(bad.error, /did not accept the key/);
  assert.doesNotMatch(bad.error, /sk-secret/);
});

test('other websites and private files are refused', async () => {
  assert.equal((await post({ service: 'other', model: 'm', prompt: 'hi' }, { origin: 'https://example.com' })).status, 403);
  assert.equal((await at('/api/ai', { method: 'POST', headers: { 'content-type': 'text/plain' }, body: '{}' })).status, 400);
  const status = await new Promise(done =>
    request(
      { port, host: '127.0.0.1', path: '/api/ai', headers: { host: 'evil.example' } },
      r => (r.resume(), done(r.statusCode)),
    ).end(),
  );
  assert.equal(status, 403);
  const name = new URL('../.env.test-only', import.meta.url);
  writeFileSync(name, 'KEY=1');
  try {
    for (const path of ['/.env.test-only', '/src/..%2f.env.test-only', '/%2eenv.test-only', '/..%2f..%2fetc/passwd'])
      assert.equal((await at(path)).status, 404, path);
  } finally {
    rmSync(name);
  }
  assert.equal((await at('/src/index.js')).status, 200);
});

test('writes a script and fixes it once', async () => {
  const answers = ['```\ncircle c\ndrew c\n```', 'circle c\ndraw c'],
    prompts = [];
  const made = await writeScript({ ask: async p => (prompts.push(p), answers.shift()), test: check, topic: 'circles' });
  assert.equal(made.script, 'circle c\ndraw c');
  assert.ok(made.firstProblems > 0 && !made.problems.length && made.plays);
  assert.match(prompts[1], /Did you mean "draw"/);
});

test('keeps the first try when the fix is worse', async () => {
  const answers = ['circle c\ndraw c\nnonsense', 'sorry'];
  const made = await writeScript({ ask: async () => answers.shift(), test: check, topic: 'circles' });
  assert.match(made.script, /draw c/);
  assert.equal(made.problems.length, 1);
});
