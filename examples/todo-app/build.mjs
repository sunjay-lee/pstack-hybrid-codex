import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';

const source = async name => (await readFile(new URL('src/' + name, import.meta.url), 'utf8')).replace(/\r\n/g,'\n');
const modules = ['tasks.mjs', 'backup.mjs', 'storage.mjs', 'app.js'];
const code = (await Promise.all(modules.map(source)))
  .map(text => text.replace(/^import \{[^\n]+\} from '\.\/(tasks|storage|backup)\.mjs';\n/gm, ''))
  .join('\n');
if (/<\/script/i.test(code) || /^import /m.test(code)) throw new Error('脚本不适合直接内嵌。');
const hash = createHash('sha256').update('\n' + code + '\n').digest('base64');
const css = await source('style.css');
const page = (await source('page.html'))
  .replace("script-src 'unsafe-inline'", "script-src 'sha256-" + hash + "'")
  .replace('/*STYLE*/', () => '\n'+css)
  .replace('/*APP*/', () => code);
await writeFile(new URL('小清单.html', import.meta.url), page, 'utf8');
console.log('小清单.html', Buffer.byteLength(page), 'bytes');
