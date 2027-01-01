// Synchronizes sw.js FILES (js/**/*.js) and VERSION with a content hash of the web files before packaging.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const swPath = path.join(root, 'sw.js');
const hash = createHash('sha256');
const jsFiles = [];

function feed(rel, list = null) {
  const full = path.join(root, rel);
  if (!existsSync(full)) return;
  for (const entry of readdirSync(full, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    const child = path.join(rel, entry.name);
    if (entry.isDirectory()) feed(child, list);
    else {
      const norm = child.replace(/\\/g, '/');
      hash.update(norm);
      hash.update(readFileSync(path.join(root, child)));
      if (list && norm.endsWith('.js')) list.push(norm);
    }
  }
}

for (const file of ['index.html', 'manifest.webmanifest']) {
  const full = path.join(root, file);
  if (existsSync(full)) {
    hash.update(file);
    hash.update(readFileSync(full));
  }
}
for (const dir of ['css', 'js', 'icons']) feed(dir, dir === 'js' ? jsFiles : null);

const version = 'platus-' + hash.digest('hex').slice(0, 12);
const sw = readFileSync(swPath, 'utf8');
const filesMatch = sw.match(/const FILES = (\[[\s\S]*?\]);/);
if (!filesMatch) throw new Error('Could not find const FILES in sw.js');
const currentFiles = JSON.parse(filesMatch[1]);
const mergedFiles = [...new Set([...currentFiles.filter((f) => !f.startsWith('js/')), ...jsFiles])].sort((a, b) => {
  const rank = (f) => (f === './' || f === 'index.html' || f === 'manifest.webmanifest' ? 0 : f.startsWith('css/') ? 1 : f.startsWith('js/') ? 2 : 3);
  return rank(a) - rank(b) || a.localeCompare(b);
});

let next = sw.replace(/const FILES = \[[\s\S]*?\];/, `const FILES = ${JSON.stringify(mergedFiles)};`);
next = next.replace(/const VERSION = '[^']+';/, `const VERSION = '${version}';`);
if (!next.includes(`const VERSION = '${version}';`)) {
  throw new Error('Could not find const VERSION in sw.js');
}
if (next !== sw) {
  writeFileSync(swPath, next, 'utf8');
  console.log(`sw.js updated: VERSION=${version}, js=${jsFiles.length}, total=${mergedFiles.length}`);
} else {
  console.log(`sw.js already up to date (${version}, js=${jsFiles.length}, total=${mergedFiles.length})`);
}
