export function validateConfig(env) {
  const host = env.HOST || '127.0.0.1';
  const production = env.NODE_ENV === 'production';
  const exposed = production || !['127.0.0.1', 'localhost', '::1'].includes(host);
  if (exposed && (env.COMPILER_ACCESS_TOKEN || '').length < 32) throw new Error('Set COMPILER_ACCESS_TOKEN (32+ characters) before exposing this preview.');
  if (production && !env.MONGO_URI) throw new Error('Production requires MONGO_URI; anonymous preview is local-only.');
  if (exposed && !env.APP_ORIGIN) throw new Error('Set APP_ORIGIN to the exact browser origin.');
  if (env.APP_ORIGIN) {
    const url = new URL(env.APP_ORIGIN);
    if (!['http:', 'https:'].includes(url.protocol) || url.origin !== env.APP_ORIGIN || url.username || url.password) throw new Error('APP_ORIGIN must be an exact HTTP(S) origin without a trailing slash.');
    if (production && url.protocol !== 'https:') throw new Error('Production requires HTTPS APP_ORIGIN.');
  }
  const port = Number(env.PORT || 4317);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('PORT must be between 1 and 65535.');
  return { host, port, secure: env.APP_ORIGIN?.startsWith('https:') || production };
}
