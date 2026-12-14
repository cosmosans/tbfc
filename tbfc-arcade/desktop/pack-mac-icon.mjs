// Compile a full-bleed Dock tile. macOS supplies the rounded corner mask.
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const source = fileURLToPath(new URL('../src/art/ground/crest.png', import.meta.url));
const background = '#000000';

function chunk(type, data) {
  const header = Buffer.alloc(8);
  header.write(type);
  header.writeUInt32BE(data.length + 8, 4);
  return Buffer.concat([header, data]);
}

const sizes = {
  icp4: 16, icp5: 32, ic07: 128, ic08: 256, ic09: 512,
  ic11: 32, ic12: 64, ic13: 256, ic14: 512, ic10: 1024,
};
const tiles = new Map();
const icons = Object.entries(sizes).map(([type, size]) => {
  if (!tiles.has(size)) {
    const crest = 2 * Math.round(size * 0.375);
    const png = execFileSync('magick', [
      source, crest >= 256 ? '-sample' : '-resize', `${crest}x${crest}`,
      '-background', background, '-gravity', 'center', '-extent', `${size}x${size}`,
      '-alpha', 'remove', '-alpha', 'off', '-strip', 'PNG24:-',
    ]);
    tiles.set(size, png);
  }
  return chunk(type, tiles.get(size));
});
mkdirSync(new URL('build/', import.meta.url), { recursive: true });
writeFileSync(new URL('build/crest.icns', import.meta.url), chunk('icns', Buffer.concat(icons)));
writeFileSync(new URL('build/dock.png', import.meta.url), tiles.get(512));
