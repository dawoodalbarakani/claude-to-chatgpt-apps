import { createServer, type Server } from 'node:http';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

export function resolvePort(value: string | undefined = process.env.PORT): number {
  if (value === undefined || value.trim() === '') return 8787;
  const port = Number(value);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new RangeError('PORT must be an integer between 1 and 65535.');
  }
  return port;
}

function sendJson(
  res: import('node:http').ServerResponse,
  status: number,
  payload: Record<string, unknown>,
  headOnly: boolean
): void {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'content-length': Buffer.byteLength(body),
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff'
  });
  res.end(headOnly ? undefined : body);
}

export function createHubServer(): Server {
  const server = createServer((req, res) => {
    let pathname: string;
    try {
      pathname = new URL(req.url ?? '/', 'http://localhost').pathname;
    } catch {
      sendJson(res, 400, { error: 'bad_request' }, req.method === 'HEAD');
      return;
    }

    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.setHeader('allow', 'GET, HEAD');
      sendJson(res, 405, { error: 'method_not_allowed' }, req.method === 'HEAD');
      return;
    }

    if (pathname === '/health') {
      sendJson(res, 200, { status: 'ok', service: 'claude-to-chatgpt-unified-hub' }, req.method === 'HEAD');
      return;
    }

    if (pathname === '/.well-known/studio') {
      sendJson(res, 200, {
        name: 'Claude to ChatGPT Unified Hub',
        version: '0.1.0',
        status: 'scaffold',
        mcp: 'not-yet-configured'
      }, req.method === 'HEAD');
      return;
    }

    sendJson(res, 404, { error: 'not_found' }, req.method === 'HEAD');
  });

  server.headersTimeout = 10_000;
  server.requestTimeout = 15_000;
  server.keepAliveTimeout = 5_000;
  return server;
}

function isMainModule(): boolean {
  const entry = process.argv[1];
  return Boolean(entry && import.meta.url === pathToFileURL(resolve(entry)).href);
}

if (isMainModule()) {
  const port = resolvePort();
  const host = process.env.HOST?.trim() || '0.0.0.0';
  const server = createHubServer();
  server.listen(port, host, () => {
    process.stdout.write(`Unified hub scaffold listening on ${host}:${port}\n`);
  });
}
