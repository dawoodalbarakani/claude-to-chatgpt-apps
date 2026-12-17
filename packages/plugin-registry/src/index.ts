import type { MigrationPlan, MigrationStage, ReviewStatus } from '@studio/shared';
export interface RegistryRecord extends MigrationPlan {
  version: string;
  licenseReview: ReviewStatus;
  securityReview: ReviewStatus;
  sourceCommit?: string;
  updatedAt: string;
}
const allowed: Record<MigrationStage, MigrationStage[]> = {
  discovered: ['source-resolved','blocked'], 'source-resolved': ['inspected','blocked'],
  inspected: ['license-review','blocked'], 'license-review': ['security-review','blocked'],
  'security-review': ['planned','blocked'], planned: ['implemented','blocked'],
  implemented: ['verified','blocked'], verified: ['released','blocked'], released: [],
  blocked: ['source-resolved','inspected','license-review','security-review','planned']
};
export function transition(record: RegistryRecord, next: MigrationStage): RegistryRecord {
  if (!allowed[record.stage].includes(next)) throw new Error(`Invalid migration transition: ${record.stage} -> ${next}`);
  if (next === 'released' && (record.licenseReview !== 'approved' || record.securityReview !== 'approved')) {
    throw new Error('Release blocked: license and security reviews must both be approved.');
  }
  return { ...record, stage: next, updatedAt: new Date().toISOString() };
}