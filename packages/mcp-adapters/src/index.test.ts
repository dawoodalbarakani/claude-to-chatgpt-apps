import { describe, expect, it } from 'vitest';
import { namespaceTool } from './index.js';

describe('namespaceTool', () => {
  it('adds a stable sanitized plugin namespace without changing behavior', async () => {
    const tool = {
      name: 'get user/profile',
      description: 'Returns a profile',
      inputSchema: { type: 'object' },
      execute: async (input: { id: number }) => ({ id: input.id })
    };
    const namespaced = namespaceTool('my plugin', tool);
    expect(namespaced.name).toBe('my-plugin__get-user-profile');
    await expect(namespaced.execute({ id: 7 })).resolves.toEqual({ id: 7 });
  });

  it('rejects identifiers that normalize to an empty value', () => {
    const tool = { name: '!!!', description: '', inputSchema: {}, execute: async () => null };
    expect(() => namespaceTool('!!!', tool)).toThrow('must contain at least one');
  });
});
