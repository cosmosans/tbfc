import { createReadStream, createWriteStream, statSync, mkdirSync } from 'node:fs';
import { pipeline } from 'node:stream/promises';

// Cloudflare Pages rejects individual assets larger than 25 MiB. Keep the
// authored GLBs intact and split their exact bytes into deployable assets.
const root = new URL('../tbfc-arcade/art/stadiums/', import.meta.url);
const output = new URL('deploy-parts/', root);
const maxPartBytes = 24 * 1024 * 1024;
const models = [
  ['stationsoccer-west-end', 5],
  ['the-gulch', 4],
  ['candler-park', 4],
];

mkdirSync(output, { recursive: true });
for (const [name, partCount] of models) {
  const source = new URL(`${name}.glb`, root);
  const size = statSync(source).size;
  const partSize = Math.ceil(size / partCount);
  if (partSize > maxPartBytes) {
    throw new Error(`${name}.glb needs more than ${partCount} deploy parts; update its imports and part count.`);
  }
  for (let index = 0; index < partCount; index++) {
    const start = index * partSize;
    const end = Math.min(start + partSize, size);
    const destination = new URL(`${name}.${index + 1}.part`, output);
    await pipeline(
      createReadStream(source, { start, end: end - 1 }),
      createWriteStream(destination),
    );
  }
  console.log(`Prepared ${name}.glb as ${partCount} deploy assets (up to ${(partSize / 1048576).toFixed(1)} MiB each)`);
}
