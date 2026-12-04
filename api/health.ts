import type { IncomingMessage, ServerResponse } from 'node:http';
import { buildHealthPayload } from '../server/handlers/health.ts';

export default function handler(_req: IncomingMessage, res: ServerResponse) {
  const payload = buildHealthPayload();
  res.statusCode = 200;
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(payload));
}
