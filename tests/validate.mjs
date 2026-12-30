import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = process.argv[2] ?? resolve(import.meta.dirname, '..');
const plugin = 'plugins/pstack-codex';
const read = path => readFileSync(resolve(root, path), 'utf8').replaceAll('\r\n', '\n');
const json = path => JSON.parse(read(path));

const lock = json('tools/sources.lock.json');
assert.equal(lock.format, 1);
assert.match(lock.version, /^\d+\.\d+\.\d+$/);
assert.equal(lock.A.repo, 'mnlauaa/Pstack-Codex');
assert.equal(lock.B.repo, 'pattaraprach/pstack');
for (const pin of [lock.A.commit, lock.A.cursor_pstack_commit, lock.B.commit]) {
  assert.match(pin, /^[a-f0-9]{40}$/);
}
assert.match(lock.A.archive_sha256, /^[a-f0-9]{64}$/);
assert(!existsSync(resolve(root, plugin, 'HYBRID.json')), 'Keep only tools/sources.lock.json');

const market = json('.agents/plugins/marketplace.json');
const manifest = json(`${plugin}/plugin.json`);
assert.equal(market.name, 'pstack-hybrid');
assert.equal(market.plugins.length, 1);
assert.equal(market.plugins[0].name, 'pstack-codex');
assert.deepEqual(market.plugins[0].policy, { installation: 'AVAILABLE', authentication: 'ON_INSTALL' });
assert.ok(market.plugins[0].category);
assert.deepEqual(market.plugins[0].source, { source: 'local', path: `./${plugin}` });
assert.equal(manifest.name, market.plugins[0].name);
assert.equal(manifest.version, lock.version);
assert.equal(manifest.license, 'MIT');
assert.match(read(`${plugin}/LICENSE`), /^MIT License\n\nCopyright .*?Lauren Tan\n.*DEALINGS IN THE\s+SOFTWARE\./s);
assert.equal(manifest.extensions['com.openai'].hooks, './hooks/hooks.json');

const skills = readdirSync(resolve(root, plugin, 'skills'), { withFileTypes: true })
  .filter(entry => entry.isDirectory()).map(entry => entry.name).sort();
assert.equal(skills.length, 60);
assert.deepEqual(skills, lock.skills.toSorted());
const header = /^---\nname: ([a-z0-9-]+)\ndescription: \S[^\n]*(?:\n +[^\n]+)*\n---\n\s*\S/;
for (const name of skills) {
  const dir = `${plugin}/skills/${name}`;
  assert.equal(header.exec(read(`${dir}/SKILL.md`))?.[1], name, `${dir}/SKILL.md`);
  assert.match(read(`${dir}/agents/openai.yaml`), /^policy:\n  allow_implicit_invocation: true\n?$/, `${dir}/agents/openai.yaml`);
}

const command = {
  type: 'command',
  command: '"${CLAUDE_PLUGIN_ROOT}/hooks/session-start.sh" codex',
  commandWindows: 'powershell.exe -NoProfile -ExecutionPolicy Bypass -File "${CLAUDE_PLUGIN_ROOT}/hooks/session-start.ps1"',
};
const session = { matcher: 'startup|resume|clear|compact', hooks: [command] };
assert.deepEqual(json(`${plugin}/hooks/hooks.json`), { hooks: { SessionStart: [session] } });

const overlay = {
  'hooks/codex-hooks.json': 'hooks/hooks.json',
  'hooks/session-start-context.md': 'hooks/session-start-context.md',
  'hooks/session-start.ps1': 'hooks/session-start.ps1',
  'hooks/session-start.sh': 'hooks/session-start.sh',
  'skills/setup-pstack/scripts/read-sheet.sh': 'skills/setup-pstack/scripts/read-sheet.sh',
  LICENSE: 'hooks/LICENSE',
};
assert.deepEqual(Object.keys(lock.B.files).sort(), Object.keys(overlay).sort());
for (const [source, target] of Object.entries(overlay)) {
  let text = read(`${plugin}/${target}`);
  if (source === 'hooks/session-start-context.md') {
    assert.doesNotMatch(text, /pstack:/, target);
    text = text.replaceAll('pstack-codex:', 'pstack:');
  }
  assert.equal(createHash('sha256').update(text).digest('hex'), lock.B.files[source], target);
}

console.log(`Validated ${manifest.name} ${manifest.version}, ${skills.length} implicit skills and SessionStart (static checks only).`);
