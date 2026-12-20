import { describe, expect, it } from 'vitest';
import type { ArtifactKind, MarketplaceEntry, MigrationStage } from './index.js';

describe('shared contracts', () => {
  it('keeps migration vocabulary explicit and typed', () => {
    const kind: ArtifactKind = 'mcp-server';
    const stage: MigrationStage = 'security-review';
    const entry: MarketplaceEntry = {
      name: 'Example integration',
      source: { sourceType: 'git' }
    };
    expect({ kind, stage, entry }).toMatchObject({
      kind: 'mcp-server',
      stage: 'security-review',
      entry: { name: 'Example integration', source: { sourceType: 'git' } }
    });
  });
});
