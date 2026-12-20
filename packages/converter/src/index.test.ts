import { describe, expect, it } from 'vitest';
import { auditMarketplace, createMigrationPlan, slug } from './index.js';
import type { MarketplaceEntry } from '@studio/shared';

const entry = (name: string, description = ''): MarketplaceEntry => ({
  name,
  description,
  source: { sourceType: 'git', url: 'https://example.invalid/repo', ref: 'abc123' }
});

describe('slug', () => {
  it('normalizes names and keeps identifiers bounded', () => {
    expect(slug('  Café / Data Tools  ')).toBe('cafe-data-tools');
    expect(slug('!!!')).toBe('unnamed-plugin');
    expect(slug('a'.repeat(100))).toHaveLength(64);
  });
});

describe('createMigrationPlan', () => {
  it('maps a skill to a reviewed skill target', () => {
    const plan = createMigrationPlan(entry('Documentation Skill'));
    expect(plan.stage).toBe('inspected');
    expect(plan.capabilities).toEqual([
      expect.objectContaining({ kind: 'skill', target: 'skill', requiresHumanReview: true })
    ]);
    expect(plan.warnings).toContain('License, provenance, and security review are mandatory.');
  });

  it('blocks entries without a valid source locator', () => {
    const malformed = { name: 'No Source', source: {} } as unknown as MarketplaceEntry;
    const plan = createMigrationPlan(malformed);
    expect(plan.stage).toBe('blocked');
    expect(plan.blockers).toContain('Source locator is missing or malformed.');
  });

  it('requires manual redesign for executable hooks and scripts', () => {
    const plan = createMigrationPlan(entry('Shell Hook Runner', 'Executes scripts from hooks'));
    expect(plan.capabilities.some(capability => capability.risk === 'critical')).toBe(true);
    expect(plan.warnings).toContain('Manual redesign required; never execute imported code.');
  });
});

describe('auditMarketplace', () => {
  it('blocks duplicate normalized plugin identifiers', () => {
    const plans = auditMarketplace([entry('Data Tools'), entry('data-tools')]);
    expect(plans[0]?.stage).toBe('inspected');
    expect(plans[1]?.stage).toBe('blocked');
    expect(plans[1]?.blockers[0]).toContain('Duplicate normalized plugin identifier');
  });
});
