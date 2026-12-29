/* Talks to AI services. Keys are read from the environment and stay in this process:
   they are never sent to the web page, and never written in an error message. */

const LOCAL = 'http://localhost:11434';
/* model lists also hold things that can't write text */
const NOT_TEXT = /embed|whisper|tts|dall-e|image|moderation|audio|realtime|transcribe|sora|veo|imagen|lyria|rerank/i;

/** The services this computer could use. "ready" says whether they are set up. */
export function services(env = process.env) {
  const chat = (id, name, url, key, setup) => ({ id, name, free: false, ready: !!key, setup, kind: 'chat', url, key });
  return [
    {
      id: 'ollama',
      name: 'Ollama, free on this computer',
      free: true,
      ready: true,
      setup: 'Install Ollama from ollama.com, then download a model with "ollama pull" and its name.',
      kind: 'ollama',
      url: (env.OLLAMA_URL || LOCAL).replace(/\/+$/, ''),
    },
    {
      id: 'anthropic',
      name: 'Claude',
      free: false,
      ready: !!env.ANTHROPIC_API_KEY,
      setup: 'Put ANTHROPIC_API_KEY in the .env file.',
      kind: 'anthropic',
      url: 'https://api.anthropic.com/v1',
      key: env.ANTHROPIC_API_KEY,
    },
    chat('openai', 'OpenAI', 'https://api.openai.com/v1', env.OPENAI_API_KEY, 'Put OPENAI_API_KEY in the .env file.'),
    chat(
      'gemini',
      'Gemini',
      'https://generativelanguage.googleapis.com/v1beta/openai',
      env.GEMINI_API_KEY,
      'Put GEMINI_API_KEY in the .env file.',
    ),
    {
      ...chat(
        'other',
        'Your own server',
        (env.AI_URL || '').replace(/\/+$/, ''),
        env.AI_KEY || 'none',
        'Put AI_URL in the .env file, and AI_KEY if the server needs one. It must work like the OpenAI API.',
      ),
      ready: !!env.AI_URL,
    },
  ];
}

const headers = s =>
  s.kind === 'anthropic'
    ? { 'x-api-key': s.key, 'anthropic-version': '2023-06-01' }
    : s.key
      ? { authorization: `Bearer ${s.key}` }
      : {};

async function call(service, path, body, signal) {
  let response;
  try {
    response = await fetch(service.url + path, {
      method: body ? 'POST' : 'GET',
      headers: { ...headers(service), ...(body && { 'content-type': 'application/json' }) },
      body: body && JSON.stringify(body),
      signal,
    });
  } catch (e) {
    if (signal?.aborted) throw Object.assign(new Error('Stopped.'), { code: 'cancelled' });
    throw new Error(
      service.free
        ? "Ollama isn't running on this computer. Start it, then try again."
        : `Can't reach ${service.name}. Check your connection.`,
    );
  }
  if (response.ok) return response;
  const text = await response.text().catch(() => '');
  let detail = '';
  try {
    const { error } = JSON.parse(text);
    detail = String(error?.message ?? error ?? '');
  } catch {}
  if (service.key) detail = detail.replaceAll(service.key, '(key)');
  const why =
    {
      401: 'did not accept the key',
      403: 'did not allow this',
      404: "doesn't have that model",
      429: 'says a usage limit is reached',
    }[response.status] ?? `answered with error ${response.status}`;
  throw new Error(`${service.name} ${why}.${detail ? ` It said: ${detail.slice(0, 200)}` : ''}`);
}

/** The names of the models a service offers. */
export async function models(service, signal = AbortSignal.timeout(10000)) {
  const data = await (
    await call(
      service,
      service.kind === 'ollama' ? '/api/tags' : service.kind === 'anthropic' ? '/models?limit=100' : '/models',
      null,
      signal,
    )
  ).json();
  const names = service.kind === 'ollama' ? data.models.map(m => m.name) : data.data.map(m => m.id.replace(/^models\//, ''));
  return names.filter(name => !NOT_TEXT.test(name));
}

/** Sends one prompt and returns the answer as text. */
export async function ask(service, model, prompt, signal) {
  const messages = [{ role: 'user', content: prompt }];
  if (service.kind === 'ollama') {
    /* Ollama's own API, because the guide needs more room than the default. It streams, so slow computers don't time out. */
    const response = await call(service, '/api/chat', { model, messages, stream: true, options: { num_ctx: 16384 } }, signal);
    let answer = '',
      rest = '';
    const decoder = new TextDecoder();
    const take = line => {
      if (!line.trim()) return;
      const part = JSON.parse(line);
      if (part.error) throw new Error(`Ollama stopped: ${part.error}`);
      answer += part.message?.content ?? '';
    };
    for await (const bytes of response.body) {
      const lines = (rest + decoder.decode(bytes, { stream: true })).split('\n');
      rest = lines.pop();
      lines.forEach(take);
    }
    take(rest);
    return full(answer, service);
  }
  if (service.kind === 'anthropic') {
    const data = await (await call(service, '/messages', { model, max_tokens: 8000, messages }, signal)).json();
    return full(
      data.content
        .filter(c => c.type === 'text')
        .map(c => c.text)
        .join(''),
      service,
    );
  }
  const data = await (await call(service, '/chat/completions', { model, messages }, signal)).json();
  return full(data.choices?.[0]?.message?.content, service);
}
const full = (text, service) => {
  if (!text?.trim()) throw new Error(`${service.name} sent an empty answer. Try again or pick another model.`);
  return text;
};
