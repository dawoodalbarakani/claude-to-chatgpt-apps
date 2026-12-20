import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { AddressInfo } from 'node:net';
import { createHubServer, resolvePort } from './index.js';

describe('unified hub HTTP surface', () => {
  const server = createHubServer();
  let origin = '';

  beforeAll(async () => {
    await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
    const address = server.address() as AddressInfo;
    origin = `http://127.0.0.1:${address.port}`;
  });

  afterAll(async () => {
    await new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  });

  it('validates the configured port', () => {
    expect(resolvePort(undefined)).toBe(8787);
    expect(resolvePort('3000')).toBe(3000);
    expect(() => resolvePort('0')).toThrow('PORT must be an integer');
    expect(() => resolvePort('not-a-port')).toThrow('PORT must be an integer');
  });

  it('exposes a health endpoint', async () => {
    const response = await fetch(`${origin}/health?check=1`);
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      status: 'ok',
      service: 'claude-to-chatgpt-unified-hub'
    });
  });

  it('clearly reports that MCP is not configured yet', async () => {
    const response = await fetch(`${origin}/.well-known/studio`);
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      status: 'scaffold',
      mcp: 'not-yet-configured'
    });
  });

  it('returns structured 404 and 405 responses', async () => {
    expect((await fetch(`${origin}/unknown`)).status).toBe(404);
    expect((await fetch(`${origin}/health`, { method: 'POST' })).status).toBe(405);
  });
});
