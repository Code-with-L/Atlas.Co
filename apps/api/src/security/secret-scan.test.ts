import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const REPO_ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..');

/**
 * Static credential scan (NFR-04 evidence). It looks for high-confidence
 * credential formats, not ordinary test-only constants such as an ephemeral CI
 * database password.
 */
const SIGNATURES: ReadonlyArray<{ name: string; pattern: RegExp }> = [
  { name: 'private key block', pattern: /-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----/ },
  { name: 'AWS access key id', pattern: /\bAKIA[0-9A-Z]{16}\b/ },
  { name: 'GitHub token', pattern: /\bgh[pousr]_[A-Za-z0-9]{30,}\b/ },
  { name: 'Slack token', pattern: /\bxox[baprs]-[A-Za-z0-9-]{10,}\b/ },
  { name: 'OpenAI-style key', pattern: /\bsk-[A-Za-z0-9]{20,}\b/ },
  { name: 'Google API key', pattern: /\bAIza[0-9A-Za-z_-]{35}\b/ },
  { name: 'JWT bearer literal', pattern: /\bBearer\s+eyJ[A-Za-z0-9_-]{10,}\./ },
];

const ROOTS = ['apps/api/src', 'apps/web/src', '.github'];
const TEXT_EXTENSIONS = /\.(ts|tsx|js|mjs|cjs|json|yml|yaml|md|css|html)$/;

function filesUnder(root: string): string[] {
  const results: string[] = [];
  const walk = (path: string) => {
    for (const entry of readdirSync(path)) {
      if (entry === 'node_modules' || entry === 'dist' || entry === 'coverage') continue;
      const full = join(path, entry);
      if (statSync(full).isDirectory()) walk(full);
      else if (TEXT_EXTENSIONS.test(entry)) results.push(full);
    }
  };
  walk(root);
  return results;
}

test('no high-confidence credentials are committed in application source or CI', () => {
  const findings: string[] = [];
  for (const root of ROOTS) {
    for (const file of filesUnder(join(REPO_ROOT, root))) {
      const content = readFileSync(file, 'utf8');
      for (const signature of SIGNATURES) {
        if (signature.pattern.test(content)) findings.push(`${signature.name} in ${file}`);
      }
    }
  }
  assert.deepEqual(findings, [], findings.join('\n'));
});
