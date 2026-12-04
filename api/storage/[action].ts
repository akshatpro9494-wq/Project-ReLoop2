import type { IncomingMessage, ServerResponse } from 'node:http';
import {
  handleStorageObjectDelete,
  handleStorageObjectRead,
  handleStorageUpload,
} from '../../server/handlers/storage.ts';
import { createRequestId } from '../../server/security/rateLimit.ts';

async function readJsonBody(req: IncomingMessage): Promise<unknown> {
  if ('body' in req && (req as IncomingMessage & { body?: unknown }).body !== undefined) {
    return (req as IncomingMessage & { body?: unknown }).body;
  }
  const chunks: Buffer[] = [];
  let total = 0;
  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    total += buf.length;
    if (total > 8 * 1024 * 1024) {
      throw new Error('PAYLOAD_TOO_LARGE');
    }
    chunks.push(buf);
  }
  const raw = Buffer.concat(chunks).toString('utf8');
  return raw ? JSON.parse(raw) : {};
}

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  res.setHeader('Cache-Control', 'no-store');
  const parsedUrl = new URL(req.url || '/', 'http://localhost');
  const action = parsedUrl.pathname.split('/').pop();

  if (action === 'upload' && req.method === 'POST') {
    res.setHeader('Content-Type', 'application/json');
    try {
      const body = await readJsonBody(req);
      const result = await handleStorageUpload({
        authorization: req.headers.authorization,
        body,
      });
      res.statusCode = result.status;
      res.end(JSON.stringify(result.body));
    } catch {
      res.statusCode = 400;
      res.end(JSON.stringify({ ok: false, requestId: createRequestId(), message: 'Invalid upload body.' }));
    }
    return;
  }

  if (action === 'object' && req.method === 'GET') {
    const rawPath = parsedUrl.searchParams.get('path') || '';
    const result = await handleStorageObjectRead({
      authorization: req.headers.authorization,
      rawPath,
    });
    if ('bytes' in result && result.bytes) {
      res.statusCode = 200;
      res.setHeader('Content-Type', result.contentType);
      res.end(result.bytes);
      return;
    }
    res.statusCode = result.status;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ ok: false, requestId: createRequestId(), message: result.message }));
    return;
  }

  if (action === 'object' && req.method === 'DELETE') {
    const rawPath = parsedUrl.searchParams.get('path') || '';
    const result = await handleStorageObjectDelete({
      authorization: req.headers.authorization,
      rawPath,
    });
    res.statusCode = result.status;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify(result.body));
    return;
  }

  res.statusCode = 404;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify({ ok: false, requestId: createRequestId(), message: 'Storage endpoint not found.' }));
}
