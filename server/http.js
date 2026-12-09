import { ServiceError } from './judge0.js';
export async function readJson(req, maxBytes = 100000) {
  if (!req.headers['content-type']?.startsWith('application/json')) throw new ServiceError(415, 'JSON body required.');
  const chunks = []; let size = 0;
  for await (const chunk of req) { size += chunk.length; if (size > maxBytes) throw new ServiceError(413, 'Request too large.'); chunks.push(chunk); }
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8')); }
  catch { throw new ServiceError(400, 'Invalid JSON.'); }
}
