const path = require('node:path');
const { pathToFileURL } = require('node:url');

const entry = 'tbfc://game/tbfc-arcade/play.html';

function assetURL(root, input) {
  const url = new URL(input);
  if (url.protocol !== 'tbfc:' || url.host !== 'game' || url.username || url.password) return null;
  let file;
  try {
    file = decodeURIComponent(url.pathname);
  } catch {
    return null;
  }
  // Only expose the game entry and flat Vite / artwork directories.
  if (file !== '/tbfc-arcade/play.html' &&
      !/^\/(assets|arcade-menu|arcade-loading)\/[^/\\:\x00-\x1f]+\.[a-z0-9]+$/i.test(file)) return null;
  return pathToFileURL(path.join(root, file)).href;
}

module.exports = { entry, assetURL };
