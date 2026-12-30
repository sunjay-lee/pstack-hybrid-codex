import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmdirSync, unlinkSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '../plugins/pstack-codex');
const expected = readFileSync(join(root, 'hooks/session-start-context.md'), 'utf8');
const home = mkdtempSync(join(tmpdir(), 'hybrid hook '));
const sheet = join(home, 'pstack-models.md');
const windows = process.platform === 'win32';
const args = windows
  ? ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', join(root, 'hooks/session-start.ps1')]
  : [join(root, 'hooks/session-start.sh'), 'codex'];
function run() {
  return execFileSync(windows ? 'powershell.exe' : 'sh', args, {
    env: { PATH: process.env.PATH, SystemRoot: process.env.SystemRoot,
      HOME: home, USERPROFILE: home, CODEX_HOME: home, PLUGIN_ROOT: root, CLAUDE_PLUGIN_ROOT: root },
    cwd: home, encoding: 'utf8', timeout: 15000
  });
}
try {
  assert.equal(run(), expected);
  assert.ok(!existsSync(sheet));
  writeFileSync(sheet, 'session hook: on\n');
  assert.equal(run(), expected);
  for (const encoding of windows ? ['utf8', 'utf16le'] : ['utf8']) {
    writeFileSync(sheet, '\ufeffsession hook: off\r\n', encoding);
    assert.equal(run(), '');
  }
  console.log('SessionStart returned exact routing text and respected the off switch');
} finally {
  if (existsSync(sheet)) unlinkSync(sheet);
  rmdirSync(home);
}
