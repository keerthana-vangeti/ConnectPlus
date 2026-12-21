import { cp, mkdir, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { buildSeedData } from '../backend/src/services/store.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const output = path.join(root, 'cloudflare', 'public');
await mkdir(path.join(output, 'app'), { recursive: true });
for (const entry of await readdir(path.join(root, 'events-room-app'), { withFileTypes: true })) {
  if (entry.isFile() && /\.(html|css|js|svg|png|jpg|jpeg|webp|gif|ico)$/i.test(entry.name)) {
    await cp(path.join(root, 'events-room-app', entry.name), path.join(output, 'app', entry.name));
  }
}
await writeFile(path.join(root, 'cloudflare', 'seed.generated.js'), `export default ${JSON.stringify(buildSeedData())};\n`);
const vite = path.join(root, 'frontend', 'node_modules', 'vite', 'bin', 'vite.js');
const build = spawnSync(process.execPath, [vite, 'build', '--base=/react/', '--outDir', path.join(output, 'react'), '--emptyOutDir', '--configLoader', 'runner'], {
  cwd: path.join(root, 'frontend'), stdio: 'inherit',
});
if (build.status !== 0) process.exit(build.status || 1);
