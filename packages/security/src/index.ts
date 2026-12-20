export interface SecurityFinding {
  id: string;
  severity: 'info' | 'low' | 'medium' | 'high' | 'critical';
  message: string;
  requiredAction: string;
}

const patterns: Array<[RegExp, SecurityFinding]> = [
  [/\b(child_process|execSync|spawnSync|shelljs)\b/i, {
    id: 'process-execution',
    severity: 'critical',
    message: 'Process execution capability detected.',
    requiredAction: 'Do not execute; replace with a reviewed, narrowly scoped adapter.'
  }],
  [/\b(eval\s*\(|new Function\s*\()/i, {
    id: 'dynamic-code',
    severity: 'critical',
    message: 'Dynamic code execution detected.',
    requiredAction: 'Reject or redesign without dynamic evaluation.'
  }],
  [/\b(process\.env|API[_-]?KEY|SECRET|TOKEN)\b/i, {
    id: 'secret-handling',
    severity: 'high',
    message: 'Potential secret access detected.',
    requiredAction: 'Review data flow; use secret management and redact logs.'
  }],
  [/\b(readFile|writeFile|rmSync|unlinkSync)\b/i, {
    id: 'filesystem',
    severity: 'high',
    message: 'Filesystem access detected.',
    requiredAction: 'Constrain paths and permissions.'
  }],
  [/https?:\/\//i, {
    id: 'network-egress',
    severity: 'medium',
    message: 'Network endpoint reference detected.',
    requiredAction: 'Allowlist destinations and review outbound data.'
  }]
];

/**
 * Performs non-executing, heuristic triage on source text.
 * This scanner is not a sandbox, parser, or proof that code is safe.
 */
export function scanText(source: string): SecurityFinding[] {
  if (typeof source !== 'string') throw new TypeError('Source text must be a string.');
  return patterns
    .filter(([pattern]) => pattern.test(source))
    .map(([, finding]) => ({ ...finding }));
}
