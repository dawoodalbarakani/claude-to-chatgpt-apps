import { describe, expect, it } from 'vitest';
import { transition, type RegistryRecord } from './index.js';

const record = (overrides: Partial<RegistryRecord> = {}): RegistryRecord => ({
  pluginId: 'sample-plugin',
  source: { name: 'Sample Plugin', source: { sourceType: 'git' } },
  stage: 'discovered',
  capabilities: [],
  blockers: [],
  warnings: [],
  targets: ['standalone', 'unified'],
  version: '0.1.0',
  licenseReview: 'pending',
  securityReview: 'pending',
  updatedAt: '2026-01-01T00:00:00.000Z',
  ...overrides
});

describe('transition', () => {
  it('allows a valid next lifecycle step', () => {
    const next = transition(record(), 'source-resolved');
    expect(next.stage).toBe('source-resolved');
    expect(next.updatedAt).not.toBe('2026-01-01T00:00:00.000Z');
  });

  it('rejects skipped lifecycle steps', () => {
    expect(() => transition(record(), 'released')).toThrow('Invalid migration transition');
  });

  it('blocks release until both reviews are approved', () => {
    const approved = record({ stage: 'verified', licenseReview: 'approved', securityReview: 'pending' });
    expect(() => transition(approved, 'released')).toThrow('Release blocked');
    expect(transition({ ...approved, securityReview: 'approved' }, 'released').stage).toBe('released');
  });
});
