export interface SecurityFinding { id: string; severity: 'info'|'low'|'medium'|'high'|'critical'; message: string; requiredAction: string; }
const patterns: Array<[RegExp, SecurityFinding]> = [
  [/\b(child_process|execSync|spawnSync|shelljs)\b/i,{id:'process-execution',severity:'critical',message:'Process execution capability detected.',requiredAction:'Do not execute; replace with reviewed, narrowly scoped adapter.'}],
  [/\b(eval\s*\(|new Function\s*\()/i,{id:'dynamic-code',severity:'critical',message:'Dynamic code execution detected.',requiredAction:'Reject or redesign without dynamic evaluation.'}],
  [/\b(process\.env|API[_-]?KEY|SECRET|TOKEN)\b/i,{id:'secret-handling',severity:'high',message:'Potential secret access detected.',requiredAction:'Review data flow; use secret management and redact logs.'}],
  [/\b(readFile|writeFile|rmSync|unlinkSync)\b/i,{id:'filesystem',severity:'high',message:'Filesystem access detected.',requiredAction:'Constrain paths and permissions.'}],
  [/https?:\/\//i,{id:'network-egress',severity:'medium',message:'Network endpoint reference detected.',requiredAction:'Allowlist destinations and review outbound data.'}]
];
export function scanText(source: string): SecurityFinding[] { return patterns.filter(([pattern])=>pattern.test(source)).map(([,finding])=>finding); }