import puppeteer from 'puppeteer-core';
import { setTimeout as sleep } from 'node:timers/promises';

const URL = 'file:///Users/applem1pro/Desktop/noabad/index.html';
const b = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: 'new',
  args: ['--no-sandbox', '--use-angle=swiftshader-webgl', '--enable-unsafe-swiftshader', '--window-size=1440,900'],
});
const p = await b.newPage();
const errs = [];
const warns = [];
p.on('pageerror', (e) => errs.push(String(e).slice(0, 300)));
p.on('console', (m) => {
  if (m.type() === 'error') errs.push(m.text().slice(0, 300));
  else if (m.type() === 'warning') warns.push(m.text().slice(0, 160));
});
await p.setViewport({ width: 1440, height: 900 });
await p.goto(URL, { waitUntil: 'domcontentloaded', timeout: 45000 });
await sleep(1500);
await p.screenshot({ path: 'shots/01-start.png' });

await p.click('#btnStart');
await sleep(2600);
await p.screenshot({ path: 'shots/02-home.png' });

// چرخش دوربین ۱۸۰ درجه برای دیدن آوا از روبه‌رو
await p.evaluate(() => {
  const g = window.__noabad;
  g.player.camYaw = Math.PI;
  g.player.camPitch = 0.12;
});
await sleep(700);
await p.screenshot({ path: 'shots/03-home-face.png' });

// راه رفتن به سمت میز
await p.evaluate(() => {
  const g = window.__noabad;
  g.player.camYaw = 0;
  g.player.teleport({ x: 0.2, z: 1.4, yaw: Math.PI });
});
await sleep(600);
await p.keyboard.down('KeyW');
await sleep(900);
await p.keyboard.up('KeyW');
await sleep(300);
await p.screenshot({ path: 'shots/04-home-walk.png' });

const info = await p.evaluate(() => {
  const g = window.__noabad;
  return {
    stage: g.stage,
    running: g.running,
    pos: { x: +g.player.pos.x.toFixed(2), z: +g.player.pos.z.toFixed(2) },
    prompt: document.getElementById('promptText').textContent,
    promptShown: document.getElementById('prompt').classList.contains('show'),
    objective: document.getElementById('objText').textContent,
    webgl: !!g.engine.renderer.getContext(),
  };
});

console.log(JSON.stringify(info, null, 1));
console.log('ERRORS:', errs.length ? errs : 'none');
console.log('WARNINGS:', warns.length ? warns.slice(0, 6) : 'none');
await b.close();
