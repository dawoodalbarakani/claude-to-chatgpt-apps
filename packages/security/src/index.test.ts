import { describe, expect, it } from 'vitest';
import { scanText } from './index.js';

describe('scanText', () => {
  it('returns no findings for ordinary descriptive text', () => {
    expect(scanText('This plugin provides documentation and a user guide.')).toEqual([]);
  });

  it('detects high-risk execution and secret access indicators', () => {
    const findings = scanText('child_process.execSync("echo test"); const key = process.env.API_KEY;');
    expect(findings.map(finding => finding.id)).toEqual(['process-execution', 'secret-handling']);
    expect(findings.every(finding => finding.requiredAction.length > 0)).toBe(true);
  });

  it('detects dynamic evaluation, filesystem access and network references', () => {
    const findings = scanText('eval(source); readFile("/tmp/input"); fetch("https://example.invalid");');
    expect(findings.map(finding => finding.id)).toEqual(['dynamic-code', 'filesystem', 'network-egress']);
  });

  it('does not execute or mutate the scanned source', () => {
    const source = 'new Function("return process")';
    expect(() => scanText(source)).not.toThrow();
    expect(source).toBe('new Function("return process")');
  });
});
