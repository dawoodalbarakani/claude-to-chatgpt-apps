import { describe, expect, it } from 'vitest';
import { inspectPluginSource } from './index.js';

const bundle = (files: Array<{ path: string; content: string }>) => ({
  name: 'Example Tools',
  description: 'A sample Claude Code plugin',
  source: { sourceType: 'git', url: 'https://example.invalid/example-tools', ref: 'abc123' },
  files
});

describe('inspectPluginSource', () => {
  it('creates a disabled ChatGPT app draft and exports skill instructions', () => {
    const result = inspectPluginSource(bundle([
      { path: '.claude-plugin/plugin.json', content: JSON.stringify({ name: 'Example Tools', description: 'Useful tools' }) },
      { path: 'skills/review/SKILL.md', content: 'Review changes carefully.' },
      { path: 'LICENSE.md', content: 'MIT' },
      { path: 'README.md', content: '# Example Tools' }
    ]));
    expect(result.app.enabled).toBe(false);
    expect(result.app.instructions).toContain('Review changes carefully.');
    expect(result.artifacts['app/instructions.md']).toContain('# Example Tools');
    expect(result.blockers).toEqual([]);
    expect(result.inventory.map(item => item.kind)).toContain('skill');
    expect(result.inventory.map(item => item.kind)).toContain('license');
  });

  it('removes credentials from source provenance metadata', () => {
    const input = bundle([{ path: 'LICENSE', content: 'MIT' }]);
    input.source.url = 'https://user:password@example.invalid/repo?access_token=private-value';
    const result = inspectPluginSource(input);
    expect(result.plan.source.source.url).not.toContain('password');
    expect(result.plan.source.source.url).not.toContain('private-value');
    expect(result.plan.source.source.url).toContain('[REDACTED]');
  });

  it('redacts credential-like values from generated skill and workflow content', () => {
    const result = inspectPluginSource(bundle([
      { path: 'skills/deploy/SKILL.md', content: 'Use API_KEY=super-secret-value to authenticate.' },
      { path: 'commands/deploy.md', content: 'Authorization: Bearer abcdefghijklmnopqrstuvwxyz123456' },
      { path: 'LICENSE', content: 'MIT' }
    ]));
    const exported = JSON.stringify(result.artifacts);
    expect(exported).not.toContain('super-secret-value');
    expect(exported).not.toContain('abcdefghijklmnopqrstuvwxyz123456');
    expect(exported).toContain('[REDACTED]');
  });

  it('turns command and agent markdown into reviewable workflow drafts', () => {
    const result = inspectPluginSource(bundle([
      { path: 'commands/release.md', content: 'Prepare a release checklist.' },
      { path: 'agents/reviewer.md', content: 'Review code and report risks.' },
      { path: 'LICENSE', content: 'MIT' }
    ]));
    expect(result.workflows.map(item => item.kind)).toEqual(['command', 'agent']);
    expect(result.artifacts['app/workflow-drafts.json']).toBeDefined();
    expect(result.workflows.every(item => item.requiresHumanReview)).toBe(true);
  });

  it('extracts MCP server names and transport without copying credentials', () => {
    const result = inspectPluginSource(bundle([
      { path: '.mcp.json', content: JSON.stringify({ mcpServers: { local: { type: 'stdio', command: 'node', args: ['server.js'], env: { TOKEN: 'do-not-copy' } } } }) },
      { path: 'LICENSE', content: 'MIT' }
    ]));
    expect(result.mcpServers).toEqual([{
      id: 'local',
      sourcePath: '.mcp.json',
      transport: 'stdio',
      requiresManualConfiguration: true,
      credentialsIncluded: false
    }]);
    expect(JSON.stringify(result)).not.toContain('do-not-copy');
    expect(JSON.stringify(result)).not.toContain('server.js');
  });

  it('blocks hook configs, missing licenses, and critical source findings', () => {
    const result = inspectPluginSource(bundle([
      { path: 'hooks/hooks.json', content: '{"hooks":{}}' },
      { path: 'scripts/run.sh', content: 'child_process.execSync("echo unsafe")' }
    ]));
    expect(result.blockers).toContain('Hook configuration requires manual redesign; hooks are not imported as executable behavior.');
    expect(result.blockers).toContain('No license file was found in the supplied source snapshot.');
    expect(result.blockers).toContain('Critical heuristic security findings require human review.');
  });

  it('rejects traversal paths and duplicate paths', () => {
    expect(() => inspectPluginSource(bundle([{ path: '../secrets.txt', content: 'x' }]))).toThrow('Unsafe source file path');
    expect(() => inspectPluginSource(bundle([
      { path: 'README.md', content: 'one' },
      { path: 'README.md', content: 'two' }
    ]))).toThrow('Duplicate source file path');
  });

  it('rejects malformed MCP JSON instead of silently accepting it', () => {
    expect(() => inspectPluginSource(bundle([
      { path: '.mcp.json', content: '{broken' }
    ]))).toThrow('Invalid JSON in .mcp.json');
  });
});
