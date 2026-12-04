// Packs dist/ into dist.zip with index.html at the root of the archive (no parent folder).
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { zipSync } from 'fflate';

const DIST = 'dist';
const LIMIT = 15 * 1024 * 1024;

function collect(dir, files = {}) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) collect(path, files);
    else files[relative(DIST, path).split(sep).join('/')] = readFileSync(path);
  }
  return files;
}

const files = collect(DIST);
if (!files['index.html']) throw new Error('dist/index.html is missing: run npm run build first');

const total = Object.values(files).reduce((sum, file) => sum + file.length, 0);
if (total > LIMIT) throw new Error(`dist is ${(total / 1048576).toFixed(1)} MB, the limit is 15 MB`);

writeFileSync('dist.zip', zipSync(files, { level: 9 }));
console.log(`dist.zip: ${Object.keys(files).length} files, ${(total / 1024).toFixed(0)} KB unpacked`);
