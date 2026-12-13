// Development-only entry. Never write to an actual player's profile.
const { app } = require('electron');
const { mkdtempSync } = require('node:fs');
const path = require('node:path');
const { once } = require('node:events');
const { setTimeout: delay } = require('node:timers/promises');

app.setPath('appData', mkdtempSync(path.join(app.getPath('temp'), 'tbfc-smoke-')));
function fail(error) {
  console.error(error);
  app.exit(1);
}
setTimeout(() => fail('Timed out waiting for the desktop menu'), 120000);

async function check(page) {
  await once(page, 'did-finish-load');
  const run = source => page.executeJavaScript(source, true);
  if (!await run("Boolean(document.createElement('canvas').getContext('webgl2'))")) {
    throw Error('WebGL 2 unavailable');
  }
  while (!await run("Boolean(document.querySelector('.menu-loading-continue:enabled'))")) await delay(250);
  await run("document.querySelector('.menu-loading-continue:enabled').click()");
  while (!await run("Boolean(document.querySelector('[data-action=kick]'))")) await delay(250);
  if (!await run("!!document.querySelector('[data-action=quitGame]') && !document.querySelector('[data-action=debug]')")) {
    throw Error('Expected desktop menu');
  }
  await run("localStorage.setItem('desktop-smoke', 'saved')");
  const loaded = once(page, 'did-finish-load');
  await run('location.reload()');
  await loaded;
  if (!await run("localStorage.getItem('desktop-smoke') === 'saved'")) throw Error('Storage lost on reload');
  console.log('Desktop startup, WebGL 2, menu and storage reload passed.');
  app.exit(0);
}
app.once('browser-window-created', (_, win) => check(win.webContents).catch(fail));
require('./main.cjs');
