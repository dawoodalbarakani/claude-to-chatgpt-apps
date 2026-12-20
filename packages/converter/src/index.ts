import type { ArtifactKind, Capability, MarketplaceEntry, MigrationPlan } from '@studio/shared';

function classify(name: string, description = ''): ArtifactKind[] {
  const text = `${name} ${description}`.toLowerCase();
  const kinds: ArtifactKind[] = [];
  if (/\b(skill|skills|instruction|instructions|knowledge)\b/.test(text)) kinds.push('skill');
  if (/\b(command|commands|slash command)\b/.test(text)) kinds.push('command');
  if (/\b(agent|agents|subagent|orchestration)\b/.test(text)) kinds.push('agent');
  if (/\b(mcp|model context protocol)\b/.test(text)) kinds.push('mcp-server');
  if (/\b(hook|hooks|lifecycle event)\b/.test(text)) kinds.push('hook');
  if (/\b(shell|cli|script|scripts|executable)\b/.test(text)) kinds.push('script');
  if (/\b(ui|interface|dashboard|visual)\b/.test(text)) kinds.push('ui');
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
  const normalized = value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64)
    .replace(/-+$/g, '');
  return normalized || 'unnamed-plugin';
}

export function createMigrationPlan(entry: MarketplaceEntry): MigrationPlan {
  // Marketplace data is untrusted and may not match its TypeScript declaration at runtime.
  const raw = entry as unknown as Record<string, unknown> | null;
  const name = typeof raw?.name === 'string' ? raw.name.trim() : '';
  const description = typeof raw?.description === 'string' ? raw.description : '';
  const sourceValue = raw?.source;
  const source = sourceValue && typeof sourceValue === 'object' && !Array.isArray(sourceValue)
    ? sourceValue as MarketplaceEntry['source']
    : { sourceType: '' };
  const safeEntry: MarketplaceEntry = {
    name: name || 'Unnamed plugin',
    description,
    source
  };

  const kinds = classify(name, description);
  const capabilities = kinds.map(mapCapability);
  const blockers: string[] = [];
  const warnings: string[] = [];

  if (!name) blockers.push('Plugin name is missing.');
  if (typeof source.sourceType !== 'string' || !source.sourceType.trim()) {
    blockers.push('Source locator is missing or malformed.');
  }
  if (capabilities.some(capability => capability.risk === 'critical')) {
    warnings.push('Manual redesign required; never execute imported code.');
  }
  if (kinds.includes('unknown')) warnings.push('Artifact type is unknown; inspect source files.');
  warnings.push('License, provenance, and security review are mandatory.');

  return {
    pluginId: slug(name),
    source: safeEntry,
    stage: blockers.length ? 'blocked' : 'inspected',
    capabilities,
    blockers,
    warnings,
    targets: ['standalone', 'unified']
  };
}

export function auditMarketplace(entries: MarketplaceEntry[]): MigrationPlan[] {
  if (!Array.isArray(entries)) throw new TypeError('Marketplace entries must be an array.');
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
