import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const mobileDir = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(mobileDir, '..');
const outDir = path.join(mobileDir, 'www');

const items = [
  'index.html',
  'manifest.webmanifest',
  'LICENSE',
  'COPYRIGHT',
  'assets',
  'css',
  'fonts',
  'icons',
  'js',
  'vendor',
];

fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });

for (const item of items) {
  const src = path.join(rootDir, item);
  const dst = path.join(outDir, item);
  if (!fs.existsSync(src)) {
    throw new Error(`Arquivo ou pasta obrigatório não encontrado: ${src}`);
  }
  fs.cpSync(src, dst, { recursive: true });
}

console.log(`Web assets sincronizados em ${outDir}`);
