export class ServiceError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
export function createJudge0(env = process.env, transport = fetch) {
  const base = env.JUDGE0_URL?.replace(/\/+$/, '');
  if (base) {
    const u = new URL(base);
    if (!['https:', 'http:'].includes(u.protocol) || u.username || u.password || u.search || u.hash) throw new Error('Invalid JUDGE0_URL');
    if (u.protocol !== 'https:' && !['localhost', '127.0.0.1', '[::1]'].includes(u.hostname)) throw new Error('Remote Judge0 requires HTTPS');
  }
  async function call(path, body) {
    if (!base) throw new ServiceError(503, 'Compiler service is not configured. Set JUDGE0_URL on the server.');
    const headers = { 'Content-Type': 'application/json' };
    if (env.JUDGE0_AUTH_TOKEN) headers['X-Auth-Token'] = env.JUDGE0_AUTH_TOKEN;
    if (env.RAPIDAPI_KEY) headers['X-RapidAPI-Key'] = env.RAPIDAPI_KEY;
    if (env.RAPIDAPI_HOST) headers['X-RapidAPI-Host'] = env.RAPIDAPI_HOST;
    try {
      const response = await transport(`${base}${path}`, { method: body ? 'POST' : 'GET', headers, body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(10000), redirect: 'error' });
      if (!response.ok) throw new ServiceError(response.status === 429 ? 429 : 502, response.status === 429 ? 'Compiler service is busy. Try again shortly.' : 'Compiler provider rejected the request. Check server configuration.');
      // Bound the provider response before parsing or decoding output.
      const chunks = []; let size = 0;
      for await (const chunk of response.body) {
        size += chunk.length;
        if (size > 1024 * 1024) throw new ServiceError(502, 'Compiler response exceeded the output limit.');
        chunks.push(chunk);
      }
      return JSON.parse(Buffer.concat(chunks).toString());
    } catch (error) {
      if (error instanceof ServiceError) throw error;
      throw new ServiceError(502, 'Compiler service is unavailable or timed out.');
    }
  }
  let cached;
  return {
    configured: Boolean(base),
    async languages() {
      if (cached && cached.until > Date.now()) return cached.items;
      const list = await call('/languages');
      if (!Array.isArray(list)) throw new ServiceError(502, 'Invalid compiler language response.');
      const items = list.filter(x => Number.isInteger(x.id) && /^(C\+\+|Java\s*\(|Python\s*\(|JavaScript\s*\()/i.test(x.name));
      cached = { items, until: Date.now() + 300000 }; return items;
    },
    async submit({ languageId, source, stdin }) {
      const languages = await this.languages();
      if (!languages.some(x => x.id === languageId)) throw new ServiceError(400, 'Choose an available language.');
      const result = await call('/submissions?base64_encoded=true&wait=false', {
        language_id: languageId, source_code: Buffer.from(source).toString('base64'), stdin: Buffer.from(stdin).toString('base64'),
        cpu_time_limit: 3, wall_time_limit: 10, memory_limit: 256000, max_file_size: 64,
        enable_network: false, number_of_runs: 1
      });
      if (typeof result.token !== 'string' || !/^[a-zA-Z0-9-]{1,100}$/.test(result.token)) throw new ServiceError(502, 'Invalid compiler submission response.');
      return result.token;
    },
    async result(token) {
      const r = await call(`/submissions/${encodeURIComponent(token)}?base64_encoded=true&fields=status,stdout,stderr,compile_output,time,memory,exit_code`);
      if (!Number.isInteger(r.status?.id)) throw new ServiceError(502, 'Invalid compiler status response.');
      const decode = value => value ? Buffer.from(value, 'base64').toString('utf8').slice(0, 65536) : '';
      return { status: r.status, stdout: decode(r.stdout), stderr: decode(r.stderr), compileOutput: decode(r.compile_output), time: r.time, memory: r.memory, exitCode: r.exit_code };
    }
  };
}
