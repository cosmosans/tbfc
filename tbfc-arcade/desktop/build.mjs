import { build } from 'vite';
import { copyFile, mkdir, readFile } from 'node:fs/promises';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
const outDir = join(root, 'tbfc-arcade/desktop/game');
await build({
  root,
  configFile: false,
  envFile: false,
  publicDir: false,
  logLevel: 'warn',
  build: {
    outDir,
    emptyOutDir: true,
    target: 'es2023',
    rollupOptions: { input: join(root, 'tbfc-arcade/play.html') },
  },
});

// Only these runtime-selected images bypass Vite's import graph.
for (const [folder, manifest] of [
  ['arcade-loading', 'loadingScreenData.json'],
  ['arcade-menu', 'mainMenuPhotos.json'],
]) {
  const source = join(root, 'tbfc-arcade/src', manifest);
  const { images } = JSON.parse(await readFile(source, 'utf8'));
  await mkdir(join(outDir, folder), { recursive: true });
  for (const { file } of images) {
    if (basename(file) !== file) throw Error(`Invalid image name in ${manifest}`);
    await copyFile(join(root, 'public', folder, file), join(outDir, folder, file));
  }
}
console.log('Built desktop game at', outDir);
