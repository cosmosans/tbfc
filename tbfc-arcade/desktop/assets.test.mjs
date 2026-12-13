import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { entry, assetURL } from './assets.cjs';

const root = fileURLToPath(new URL('./game/', import.meta.url));

test('only the game entry and packaged resources are reachable', () => {
  for (const name of ['../main.cjs', '/index.html', '/assets/..%2Fmain.cjs',
    '/assets/..%5cmain.cjs', '/assets/%00.js', '/assets/C%3Afile.js',
    '/assets/%zz.png', '//outside/assets/song.mp3', 'https://game/assets/a.js']) {
    assert.equal(assetURL(root, new URL(name, entry)), null, name);
  }
});

test('the main menu and background broadcast share one entry', () => {
  const url = assetURL(root, entry);
  assert.equal(url, assetURL(root, entry + '?broadcast=1'));
  const html = readFileSync(new URL(url), 'utf8');
  assert.match(html, /src="\/assets\/play-.*\.js"/);
  assert.match(html, /href="\/assets\/play-.*\.css"/);
});

test('all emitted files resolve through the desktop protocol', t => {
  const files = readdirSync(root, { recursive: true });
  let count = 0;
  for (const relative of files) {
    const path = join(root, relative);
    const info = statSync(path);
    if (info.isDirectory()) continue;
    const url = 'tbfc://game/' + relative.split(/[\\/]/).map(encodeURIComponent).join('/');
    assert.equal(fileURLToPath(assetURL(root, url)), path);
    assert.ok(info.size > 0, relative);
    count++;
  }
  t.diagnostic(`${count} nonempty files`);
});
