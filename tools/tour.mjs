import puppeteer from 'puppeteer-core';
import { setTimeout as sleep } from 'node:timers/promises';

const b = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: 'new',
  args: ['--no-sandbox', '--use-angle=swiftshader-webgl', '--enable-unsafe-swiftshader'],
});
const p = await b.newPage();
const errs = [];
p.on('pageerror', (e) => errs.push(String(e).slice(0, 400)));
p.on('console', async (m) => {
  if (m.type() !== 'error') return;
  const parts = [];
  for (const a of m.args()) {
    try { parts.push(await a.evaluate((x) => (x && x.stack) ? x.stack : String(x))); }
    catch { parts.push('?'); }
  }
  errs.push((m.text() + ' | ' + parts.join(' ')).slice(0, 600));
});
p.setDefaultTimeout(45000);
await p.setViewport({ width: 1440, height: 900 });
await p.goto('file:///Users/applem1pro/Desktop/noabad/index.html', { waitUntil: 'domcontentloaded' });
await sleep(1200);
await p.click('#btnStart');
await sleep(2400);
await p.screenshot({ path: 'shots/10-home.png' });

const jump = async (i, file, setup = '') => {
  await p.evaluate((n) => window.__noabad.goto(n), i);
  await sleep(2200);
  if (setup) {
    await p.evaluate(setup);
    await sleep(900);
  }
  await p.screenshot({ path: `shots/${file}.png` });
  return p.evaluate(() => ({
    stage: window.__noabad.stage,
    obj: document.getElementById('objText').textContent,
    prompt: document.getElementById('prompt').classList.contains('show')
      ? document.getElementById('promptText').textContent
      : null,
  }));
};

const results = [];
results.push(await jump(1, '20-market'));
results.push(await jump(2, '30-mirrors'));
results.push(await jump(3, '40-bells'));
results.push(await jump(4, '50-forgotten'));
results.push(
  await jump(5, '60-finale'),
);

// ورود به گذشته در خانه‌ی فراموش‌شده
await p.evaluate(() => window.__noabad.goto(4));
await sleep(1600);
await p.evaluate(() => {
  window.__noabad.player.teleport({ x: 2.3, z: -2.4, yaw: Math.PI });
});
await sleep(1200);
await p.screenshot({ path: 'shots/51-forgotten-past.png' });

// نزدیک سایه
await p.evaluate(() => window.__noabad.goto(5));
await sleep(1600);
await p.evaluate(() => window.__noabad.player.teleport({ x: 0, z: -4.2, yaw: Math.PI }));
await sleep(1000);
await p.screenshot({ path: 'shots/61-finale-close.png' });

console.log(JSON.stringify(results, null, 1));
console.log('ERRORS:', errs.length ? errs : 'none');
await b.close();
