import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '../plugins/pstack-codex');
const expected = readFileSync(join(root, 'hooks/session-start-context.md'), 'utf8');
const home = mkdtempSync(join(realpathSync.native(tmpdir()), 'hybrid hook '));
const originalPath = realpathSync.native(home);
const local = join(home, 'AppData', 'Local');
const roaming = join(home, 'AppData', 'Roaming');
const sheet = join(home, 'pstack-models.md');
const windows = process.platform === 'win32';
const shell = windows
  ? join(process.env.SystemRoot, 'System32/WindowsPowerShell/v1.0/powershell.exe')
  : '/bin/sh';
const env = {
  PATH: process.env.PATH, LOCALAPPDATA: local, APPDATA: roaming,
  TMP: home, TEMP: home, TMPDIR: home, HOME: home, USERPROFILE: home,
  CODEX_HOME: home, PLUGIN_ROOT: root, CLAUDE_PLUGIN_ROOT: root
};
if (windows) {
  for (const key of ['SystemRoot', 'WINDIR', 'SystemDrive', 'ComSpec', 'OS', 'COMPUTERNAME',
    'PROCESSOR_ARCHITECTURE', 'NUMBER_OF_PROCESSORS', 'ProgramFiles', 'ProgramFiles(x86)',
    'ProgramData', 'ProgramW6432', 'PATHEXT']) {
    if (process.env[key]) env[key] = process.env[key];
  }
  env.HOMEDRIVE = home.slice(0, 2);
  env.HOMEPATH = home.slice(2);
  env.PSModulePath = join(env.SystemRoot, 'System32/WindowsPowerShell/v1.0/Modules');
}
const args = windows
  ? ['-NoLogo', '-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', join(root, 'hooks/session-start.ps1')]
  : [join(root, 'hooks/session-start.sh'), 'codex'];
function check(label, output) {
  console.time(label);
  try {
    const actual = execFileSync(shell, args, {
      env, cwd: home, encoding: 'utf8', timeout: 60000,
      windowsHide: true, stdio: ['ignore', 'pipe', 'pipe']
    });
    assert.equal(actual, output);
  } finally {
    console.timeEnd(label);
  }
}
try {
  mkdirSync(local, {recursive:true});
  mkdirSync(roaming, {recursive:true});
  check('default', expected);
  assert.ok(!existsSync(sheet));
  writeFileSync(sheet, 'session hook: on\n');
  check('explicit on', expected);
  for (const encoding of windows ? ['utf8', 'utf16le'] : ['utf8']) {
    writeFileSync(sheet, '\ufeffsession hook: off\r\n', encoding);
    check('off ' + encoding, '');
  }
  console.log('SessionStart returned exact routing text and respected the off switch');
} finally {
  // PowerShell can initialize additional profile files, even with -NoProfile.
  assert.equal(realpathSync.native(home), originalPath);
  rmSync(home, {recursive:true, maxRetries:3});
}
