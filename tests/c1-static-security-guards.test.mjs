import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const IGNORED_DIRS = new Set(['.git', 'node_modules', 'tests', 'docs', 'notices', 'examples']);

function walkScripts(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (IGNORED_DIRS.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkScripts(full, out);
    } else if (/\.(js|mjs|cjs)$/.test(entry.name)) {
      out.push({ full, rel: path.relative(REPO_ROOT, full).replace(/\\/g, '/') });
    }
  }
  return out;
}

test('active JS/MJS files contain no eval, new Function, shell: true, execSync, or unbounded fetch', () => {
  const files = walkScripts(REPO_ROOT);
  assert.ok(files.length > 0);
  const violations = [];
  for (const { full, rel } of files) {
    const lines = fs.readFileSync(full, 'utf8').split(/\r?\n/);
    lines.forEach((line, idx) => {
      const trimmed = line.trim();
      if (trimmed.startsWith('//') || trimmed.startsWith('*')) return;
      if (/\beval\s*\(|\bnew\s+Function\s*\(/.test(line)) {
        violations.push(`${rel}:${idx + 1}: dynamic code execution`);
      }
      if (/\bshell\s*:\s*true\b|\bexecSync\s*\(/.test(line)) {
        violations.push(`${rel}:${idx + 1}: shell:true or execSync`);
      }
      if (/\bfetch\s*\(/.test(line)) {
        const win = lines.slice(Math.max(0, idx), Math.min(lines.length, idx + 8)).join('\n');
        if (!/signal|AbortSignal|timeout/.test(win)) {
          violations.push(`${rel}:${idx + 1}: fetch() without timeout/signal`);
        }
      }
    });
  }
  assert.deepEqual(violations, []);
});

test('scripts/preview.mjs bounds ffmpeg execFileSync with timeout', () => {
  const text = fs.readFileSync(path.join(REPO_ROOT, 'scripts/preview.mjs'), 'utf8');
  assert.match(text, /execFileSync\([\s\S]*timeout:\s*120000/);
});

test('scripts/engine.sh passes bash -n and enables strict mode', () => {
  const script = path.join(REPO_ROOT, 'scripts/engine.sh');
  execFileSync('bash', ['-n', script], { timeout: 15000 });
  const text = fs.readFileSync(script, 'utf8');
  assert.match(text, /set -euo pipefail/);
});
