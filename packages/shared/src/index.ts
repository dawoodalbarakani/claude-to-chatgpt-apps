export type ArtifactKind = 'skill' | 'command' | 'agent' | 'mcp-server' | 'hook' | 'script' | 'ui' | 'unknown';
export type ReviewStatus = 'pending' | 'approved' | 'rejected' | 'needs-human-review';
export type MigrationStage = 'discovered' | 'source-resolved' | 'inspected' | 'license-review' | 'security-review' | 'planned' | 'implemented' | 'verified' | 'released' | 'blocked';

export interface MarketplaceEntry {
  name: string;
  description?: string;
  source: { sourceType: string; [key: string]: unknown };
  category?: string;
  tags?: string[];
}
export interface Capability {
  kind: ArtifactKind;
  sourcePath?: string;
  target: 'skill' | 'mcp-tool' | 'mcp-resource' | 'workflow' | 'backend-adapter' | 'optional-ui' | 'unsupported';
  rationale: string;
  risk: 'low' | 'medium' | 'high' | 'critical';
  requiresHumanReview: boolean;
}
export interface MigrationPlan {
  pluginId: string;
  source: MarketplaceEntry;
  stage: MigrationStage;
  capabilities: Capability[];
  blockers: string[];
  warnings: string[];
  targets: Array<'standalone' | 'unified'>;
}