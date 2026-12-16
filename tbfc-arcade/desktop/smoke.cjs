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
  if (!await run("Boolean(document.querySelector('.studio-ident canvas'))")) throw Error('Studio ident missing on startup');
  if (await run("Boolean(document.querySelector('.menu-loading'))")) throw Error('Loading screen appeared before the ident');
  while (await run("Boolean(document.querySelector('.studio-ident'))")) await delay(100);
  while (!await run("Boolean(document.querySelector('.menu-loading-continue:enabled'))")) await delay(250);
  await run("document.querySelector('.menu-loading-continue:enabled').click()");
  while (!await run("Boolean(document.querySelector('[data-action=kick]'))")) await delay(250);
  if (!await run("!!document.querySelector('[data-action=quitGame]') && !document.querySelector('[data-action=debug]')")) {
    throw Error('Expected desktop menu');
  }
  if (!await run(`(() => {
    const quit = document.querySelector('.menu-legend [data-action=quitGame]');
    if (!quit?.getClientRects().length) return false;
    quit.click();
    const dialog = document.querySelector('.menu-quit-modal[open]');
    if (!dialog || document.activeElement.value !== 'cancel') return false;
    document.activeElement.click();
    return !dialog.open;
  })()`)) throw Error('Quit legend or confirmation failed');
  await run("localStorage.setItem('desktop-smoke', 'saved')");
  const loaded = once(page, 'did-finish-load');
  await run('location.reload()');
  await loaded;
  if (!await run("localStorage.getItem('desktop-smoke') === 'saved'")) throw Error('Storage lost on reload');
  if (!await run("Boolean(document.querySelector('.studio-ident'))")) throw Error('Studio ident did not replay on a new startup');
  await run("window.originalGamepads = navigator.getGamepads; navigator.getGamepads = () => [{connected:true, buttons:[{pressed:true}]}]; true");
  await delay(200);
  if (await run("Boolean(document.querySelector('.studio-ident'))")) throw Error('Controller A did not skip the ident');
  await run("navigator.getGamepads = window.originalGamepads; delete window.originalGamepads");
  console.log('Studio ident playback, controller A skip, desktop startup, WebGL 2, menu and storage reload passed.');
  app.exit(0);
}
app.once('browser-window-created', (_, win) => check(win.webContents).catch(fail));
require('./main.cjs');
