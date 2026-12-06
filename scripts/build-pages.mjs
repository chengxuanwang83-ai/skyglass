import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const OUT_DIR = path.join(ROOT_DIR, '_site');
const CORE_OUT_DIR = path.join(OUT_DIR, 'core');

const PUBLIC_FILES = [
  'index.html',
  'glass.css',
  'sky-engine.js',
  'i18n.js',
  'antigravity-panel.js'
];

const CORE_FILES = [
  'astronomy.js',
  'weather.js',
  'comets.js'
];

await fs.rm(OUT_DIR, { recursive: true, force: true });
await fs.mkdir(CORE_OUT_DIR, { recursive: true });

for (const file of PUBLIC_FILES) {
  await fs.copyFile(path.join(ROOT_DIR, 'public', file), path.join(OUT_DIR, file));
}

for (const file of CORE_FILES) {
  await fs.copyFile(path.join(ROOT_DIR, 'src', 'core', file), path.join(CORE_OUT_DIR, file));
}

await fs.writeFile(path.join(OUT_DIR, '.nojekyll'), '');
console.log(`Built static GitHub Pages bundle in ${OUT_DIR} (${PUBLIC_FILES.length + CORE_FILES.length + 1} files)`);
