import { createMigrationPlan } from '@studio/converter';
import { scanText, type SecurityFinding } from '@studio/security';
import type { MarketplaceEntry, MigrationPlan } from '@studio/shared';

export interface SourceFile {
  path: string;
  content: string;
}

export interface PluginSourceBundle {
  name: string;
  description?: string;
  source: MarketplaceEntry['source'];
  files: SourceFile[];
}

export interface ArtifactRecord {
  path: string;
  kind: 'skill' | 'command' | 'agent' | 'mcp-config' | 'hook-config' | 'script' | 'documentation' | 'license' | 'other';
  bytes: number;
}

export interface WorkflowDraft {
  id: string;
  title: string;
  sourcePath: string;
  instructions: string;
  kind: 'command' | 'agent';
  requiresHumanReview: true;
}

export interface McpServerDraft {
  id: string;
  sourcePath: string;
  transport: 'stdio' | 'http' | 'unknown';
  requiresManualConfiguration: true;
  credentialsIncluded: false;
}

export interface MigrationPackage {
  schemaVersion: 1;
  app: {
    id: string;
    name: string;
    description: string;
    enabled: false;
    instructions: string;
  };
  plan: MigrationPlan;
  inventory: ArtifactRecord[];
  workflows: WorkflowDraft[];
  mcpServers: McpServerDraft[];
  securityFindings: Array<SecurityFinding & { sourcePath: string }>;
  blockers: string[];
  warnings: string[];
  artifacts: Record<string, string>;
}

const MAX_FILES = 500;
const MAX_FILE_BYTES = 1_000_000;
const MAX_TOTAL_BYTES = 5_000_000;

function safePath(input: string): string {
  if (typeof input !== 'string' || !input.trim()) throw new TypeError('Source file path is required.');
  const normalized = input.replace(/\\/g, '/').replace(/^\.\//, '');
  if (normalized.startsWith('/') || /^[a-z]:\//i.test(normalized) || normalized.includes('\0') || normalized.split('/').some(part => part === '..' || part === '')) {
    throw new TypeError(`Unsafe source file path: ${input}`);
  }
  return normalized;
}

function titleFromPath(path: string, fallback: string): string {
  const name = path.split('/').at(-1)?.replace(/\.[^.]+$/, '') ?? fallback;
  return name.replace(/[-_]+/g, ' ').replace(/\b\w/g, character => character.toUpperCase());
}

function parseJson(content: string, path: string): Record<string, unknown> {
  try {
    const value: unknown = JSON.parse(content);
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Expected a JSON object.');
    return value as Record<string, unknown>;
  } catch (error) {
    throw new Error(`Invalid JSON in ${path}: ${error instanceof Error ? error.message : 'parse error'}`);
  }
}

function textValue(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() ? value.trim() : undefined;
}

function redactPotentialSecrets(content: string): string {
  return content
    .replace(/(["']?(?:api[_-]?key|access[_-]?token|refresh[_-]?token|client[_-]?secret|password|secret)["']?\s*[:=]\s*["']?)([^"'\s,;]+)(["']?)/gi, '$1[REDACTED]$3')
    .replace(/(authorization\s*:\s*bearer\s+)[A-Za-z0-9._~+\/-]+/gi, '$1[REDACTED]')
    .replace(/(https?:\/\/)[^/@\s]+@/gi, '$1[REDACTED]@')
    .replace(/\b(?:gh[pousr]_[A-Za-z0-9]{20,}|sk-[A-Za-z0-9_-]{20,})\b/g, '[REDACTED_TOKEN]');
}

function safeId(value: string): string {
  return value.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 64) || 'plugin';
}

function classifyFile(path: string): ArtifactRecord['kind'] {
  const lower = path.toLowerCase();
  if (/(^|\/)skills?\/.*\.md$/.test(lower) || /(^|\/)skill\.md$/.test(lower)) return 'skill';
  if (/(^|\/)commands?\/.*\.md$/.test(lower)) return 'command';
  if (/(^|\/)agents?\/.*\.md$/.test(lower)) return 'agent';
  if (/(^|\.)mcp\.json$/.test(lower) || lower === '.mcp.json') return 'mcp-config';
  if (/(^|\/)hooks?\.json$/.test(lower)) return 'hook-config';
  if (/\.(sh|bash|zsh|js|cjs|mjs|ts|py|rb|ps1)$/.test(lower)) return 'script';
  if (/^(license|licence)(\.|$)/i.test(path.split('/').at(-1) ?? '')) return 'license';
  if (/^readme(?:\.[^/]*)?$/i.test(path.split('/').at(-1) ?? '') || /\.md$/i.test(path)) return 'documentation';
  return 'other';
}

/**
 * Inspects a caller-supplied source snapshot. It never fetches repositories,
 * installs dependencies, executes hooks, or runs imported code.
 */
export function inspectPluginSource(bundle: PluginSourceBundle): MigrationPackage {
  if (!bundle || typeof bundle !== 'object') throw new TypeError('Plugin source bundle is required.');
  if (!Array.isArray(bundle.files) || bundle.files.length === 0) throw new TypeError('At least one source file is required.');
  if (bundle.files.length > MAX_FILES) throw new RangeError(`Source bundle exceeds the ${MAX_FILES}-file limit.`);

  const files = new Map<string, SourceFile>();
  let totalBytes = 0;
  for (const file of bundle.files) {
    const path = safePath(file.path);
    if (files.has(path)) throw new TypeError(`Duplicate source file path: ${path}`);
    if (typeof file.content !== 'string') throw new TypeError(`Source file content must be text: ${path}`);
    const bytes = Buffer.byteLength(file.content, 'utf8');
    if (bytes > MAX_FILE_BYTES) throw new RangeError(`Source file exceeds the 1 MB limit: ${path}`);
    totalBytes += bytes;
    if (totalBytes > MAX_TOTAL_BYTES) throw new RangeError('Source bundle exceeds the 5 MB total limit.');
    files.set(path, { path, content: file.content });
  }

  const pluginManifestFile = [...files.values()].find(file => /(^|\/)\.claude-plugin\/plugin\.json$/i.test(file.path));
  const pluginManifest = pluginManifestFile ? parseJson(pluginManifestFile.content, pluginManifestFile.path) : {};
  const metadataName = textValue(pluginManifest.name);
  const name = metadataName ?? bundle.name.trim();
  if (!name) throw new TypeError('Plugin name is required.');

  const description = redactPotentialSecrets(textValue(pluginManifest.description) ?? textValue(bundle.description) ?? '');
  const rawSource = bundle.source && typeof bundle.source === 'object' && !Array.isArray(bundle.source)
    ? bundle.source as Record<string, unknown>
    : {};
  const safeSource: MarketplaceEntry['source'] = {
    sourceType: textValue(rawSource.sourceType) ?? ''
  };
  for (const key of ['url', 'ref', 'path']) {
    const value = textValue(rawSource[key]);
    if (value) safeSource[key] = redactPotentialSecrets(value);
  }
  const entry: MarketplaceEntry = { name, description, source: safeSource };
  const plan = createMigrationPlan(entry);
  const inventory: ArtifactRecord[] = [...files.values()].map(file => ({
    path: file.path,
    kind: classifyFile(file.path),
    bytes: Buffer.byteLength(file.content, 'utf8')
  }));

  const securityFindings = [...files.values()].flatMap(file =>
    scanText(file.content).map(finding => ({ ...finding, sourcePath: file.path }))
  );

  const skillFiles = [...files.values()].filter(file => classifyFile(file.path) === 'skill');
  const readme = [...files.values()].find(file => /^readme(?:\.[^/]*)?$/i.test(file.path.split('/').at(-1) ?? ''));
  const instructionParts = skillFiles.map(file => `## ${titleFromPath(file.path, 'Skill')}\n\nSource: ${file.path}\n\n${redactPotentialSecrets(file.content)}`);
  const instructions = [
    `# ${name}`,
    description,
    'This is a reviewed migration draft. Verify all instructions and tool references before enabling it.',
    ...instructionParts
  ].filter(Boolean).join('\n\n');

  const workflows: WorkflowDraft[] = [...files.values()]
    .filter(file => ['command', 'agent'].includes(classifyFile(file.path)))
    .map(file => ({
      id: safeId(file.path),
      title: titleFromPath(file.path, 'Workflow'),
      sourcePath: file.path,
      instructions: redactPotentialSecrets(file.content),
      kind: classifyFile(file.path) as 'command' | 'agent',
      requiresHumanReview: true
    }));

  const mcpFile = [...files.values()].find(file => file.path.toLowerCase() === '.mcp.json' || /(^|\/)\.mcp\.json$/i.test(file.path));
  const mcpServers: McpServerDraft[] = [];
  if (mcpFile) {
    const config = parseJson(mcpFile.content, mcpFile.path);
    const servers = config.mcpServers;
    if (servers && typeof servers === 'object' && !Array.isArray(servers)) {
      for (const [serverName, raw] of Object.entries(servers as Record<string, unknown>)) {
        const value = raw && typeof raw === 'object' ? raw as Record<string, unknown> : {};
        const type = textValue(value.type);
        const transport = type === 'stdio' || typeof value.command === 'string'
          ? 'stdio'
          : type === 'http' || typeof value.url === 'string' ? 'http' : 'unknown';
        mcpServers.push({
          id: safeId(serverName),
          sourcePath: mcpFile.path,
          transport,
          requiresManualConfiguration: true,
          credentialsIncluded: false
        });
      }
    }
  }

  const blockers = [...plan.blockers];
  const warnings = [...plan.warnings];
  if (!pluginManifestFile) warnings.push('No .claude-plugin/plugin.json was found; identity came from the supplied bundle metadata.');
  if (!readme && skillFiles.length === 0) warnings.push('No README or skill instructions were found.');
  if (inventory.some(item => item.kind === 'hook-config')) blockers.push('Hook configuration requires manual redesign; hooks are not imported as executable behavior.');
  if (inventory.some(item => item.kind === 'script')) warnings.push('Executable source files were inventoried but not imported or executed.');
  if (!inventory.some(item => item.kind === 'license')) blockers.push('No license file was found in the supplied source snapshot.');
  if (securityFindings.some(finding => finding.severity === 'critical')) blockers.push('Critical heuristic security findings require human review.');
  if (securityFindings.length) warnings.push('Static security findings are heuristic triage, not proof of safety or vulnerability.');

  const report = {
    plugin: name,
    pluginId: safeId(name),
    status: blockers.length ? 'blocked' : 'requires-human-review',
    sourceFileCount: inventory.length,
    inventory,
    securityFindings,
    blockers,
    warnings
  };
  const artifacts: Record<string, string> = {
    'app/instructions.md': instructions,
    'migration-report.json': JSON.stringify(report, null, 2),
    'source-inventory.json': JSON.stringify(inventory, null, 2)
  };
  if (workflows.length) artifacts['app/workflow-drafts.json'] = JSON.stringify(workflows, null, 2);

  return {
    schemaVersion: 1,
    app: {
      id: safeId(name),
      name,
      description,
      enabled: false,
      instructions
    },
    plan,
    inventory,
    workflows,
    mcpServers,
    securityFindings,
    blockers,
    warnings,
    artifacts
  };
}
