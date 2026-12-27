// Synchronizes sw.js VERSION with a content hash of the web files before Electron packaging.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const swPath = path.join(root, 'sw.js');
const hash = createHash('sha256');

function feed(rel) {
  const full = path.join(root, rel);
  if (!existsSync(full)) return;
  for (const entry of readdirSync(full, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    const child = path.join(rel, entry.name);
    if (entry.isDirectory()) feed(child);
    else {
      hash.update(child.replace(/\\/g, '/'));
      hash.update(readFileSync(path.join(root, child)));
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
for (const dir of ['css', 'js', 'icons']) feed(dir);

const version = 'platus-' + hash.digest('hex').slice(0, 12);
const sw = readFileSync(swPath, 'utf8');
const next = sw.replace(/const VERSION = '[^']+';/, `const VERSION = '${version}';`);
if (next === sw && !sw.includes(`const VERSION = '${version}';`)) {
  throw new Error('Could not find const VERSION in sw.js');
}
if (next !== sw) {
  writeFileSync(swPath, next, 'utf8');
  console.log(`sw.js VERSION updated to ${version}`);
} else {
  console.log(`sw.js VERSION already up to date (${version})`);
}
