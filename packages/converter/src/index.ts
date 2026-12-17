import type { ArtifactKind, Capability, MarketplaceEntry, MigrationPlan } from '@studio/shared';

function classify(name: string, description = ''): ArtifactKind[] {
  const text = `${name} ${description}`.toLowerCase();
  const kinds: ArtifactKind[] = [];
  if (/skill|instruction|knowledge/.test(text)) kinds.push('skill');
  if (/command|slash command/.test(text)) kinds.push('command');
  if (/agent|subagent|orchestrat/.test(text)) kinds.push('agent');
  if (/mcp|model context protocol/.test(text)) kinds.push('mcp-server');
  if (/hook|lifecycle event/.test(text)) kinds.push('hook');
  if (/shell|cli|script|executable/.test(text)) kinds.push('script');
  if (/ui|interface|dashboard|visual/.test(text)) kinds.push('ui');
  return kinds.length ? kinds : ['unknown'];
}
function mapCapability(kind: ArtifactKind): Capability {
  switch (kind) {
    case 'skill': return { kind, target: 'skill', rationale: 'Translate instructions and validate referenced tools.', risk: 'low', requiresHumanReview: true };
    case 'command': return { kind, target: 'mcp-tool', rationale: 'Represent as a typed MCP tool or guided workflow.', risk: 'medium', requiresHumanReview: true };
    case 'agent': return { kind, target: 'workflow', rationale: 'Rebuild as bounded, explicit tool steps.', risk: 'high', requiresHumanReview: true };
    case 'mcp-server': return { kind, target: 'mcp-resource', rationale: 'Audit transport, auth, schemas, and hosting.', risk: 'high', requiresHumanReview: true };
    case 'hook': return { kind, target: 'unsupported', rationale: 'Local lifecycle hooks are not directly portable.', risk: 'critical', requiresHumanReview: true };
    case 'script': return { kind, target: 'backend-adapter', rationale: 'Never execute imported scripts; redesign behind a reviewed adapter.', risk: 'critical', requiresHumanReview: true };
    case 'ui': return { kind, target: 'optional-ui', rationale: 'Rebuild as optional MCP Apps UI only when useful.', risk: 'medium', requiresHumanReview: true };
    default: return { kind, target: 'unsupported', rationale: 'Insufficient evidence to map safely.', risk: 'high', requiresHumanReview: true };
  }
}
export function slug(value: string): string {
  return value.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 64) || 'unnamed-plugin';
}
export function createMigrationPlan(entry: MarketplaceEntry): MigrationPlan {
  const kinds = classify(entry.name, entry.description);
  const capabilities = kinds.map(mapCapability);
  const blockers: string[] = [];
  const warnings: string[] = [];
  if (!entry.source?.sourceType) blockers.push('Source locator is missing or malformed.');
  if (capabilities.some(c => c.risk === 'critical')) warnings.push('Manual redesign required; never execute imported code.');
  if (kinds.includes('unknown')) warnings.push('Artifact type is unknown; inspect source files.');
  warnings.push('License, provenance, and security review are mandatory.');
  return { pluginId: slug(entry.name), source: entry, stage: blockers.length ? 'blocked' : 'inspected', capabilities, blockers, warnings, targets: ['standalone', 'unified'] };
}
export function auditMarketplace(entries: MarketplaceEntry[]): MigrationPlan[] {
  const seen = new Set<string>();
  return entries.map(entry => {
    const plan = createMigrationPlan(entry);
    if (seen.has(plan.pluginId)) {
      plan.blockers.push(`Duplicate normalized plugin identifier: ${plan.pluginId}`);
      plan.stage = 'blocked';
    }
    seen.add(plan.pluginId);
    return plan;
  });
}