import puppeteer from 'puppeteer-core';
import { setTimeout as sleep } from 'node:timers/promises';

const URL = 'file:///Users/applem1pro/Desktop/noabad/index.html';
const b = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: 'new',
  args: ['--no-sandbox', '--use-angle=swiftshader-webgl', '--enable-unsafe-swiftshader'],
});
const p = await b.newPage();
const errs = [];
p.on('pageerror', (e) => errs.push('PAGE ' + String(e).slice(0, 220)));
p.on('console', async (m) => {
  if (m.type() !== 'error') return;
  const a = [];
  for (const x of m.args()) {
    try { a.push(await x.evaluate((v) => (v && v.stack ? v.stack : String(v)))); } catch { a.push('?'); }
  }
  errs.push((m.text() + ' | ' + a.join(' ')).slice(0, 400));
});
await p.setViewport({ width: 1280, height: 800 });

/* ---------- ۱) سه پایان ---------- */
const endings = [];
for (const [idx, x, expect] of [[0, -4.2, 'آشتی'], [1, 0, 'فراموشی'], [2, 4.2, 'فداکاری']]) {
  await p.goto(URL, { waitUntil: 'domcontentloaded' });
  await sleep(800);
  await p.evaluate(() => localStorage.removeItem('noabad.save.v2'));
  await p.reload({ waitUntil: 'domcontentloaded' });
  await sleep(700);
  await p.click('#btnStart');
  await sleep(1200);
  await p.evaluate(() => {
    window.__noabad.state().flags.choice1 = 'real';
    window.__noabad.goto(5);
  });
  await p.waitForFunction(() => window.__noabad.stage === 5, { timeout: 15000 }).catch(() => {});
  await sleep(2200);
  await p.screenshot({ path: `shots/9${idx}-finale-before.png` });
  await p.evaluate((x) => window.__noabad.player.teleport({ x, z: -0.4, yaw: Math.PI }), x);
  await sleep(450);
  const prompt = await p.evaluate(() => document.getElementById('promptText').textContent);
  await p.keyboard.press('KeyF');
  await sleep(900);
  const btns = await p.$$('.ov-actions button');
  if (!btns.length) throw new Error('final confirm missing for ' + prompt);
  await btns[0].click();
  await sleep(7000);
  const info = await p.evaluate(() => {
    const e = document.getElementById('ending');
    return { shown: !e.classList.contains('hidden'), title: e.querySelector('h3').textContent };
  });
  if (!info.shown) throw new Error('ending not shown for ' + expect);
  if (!info.title.includes(expect)) throw new Error(`ending mismatch: want ${expect}, got ${info.title}`);
  endings.push(info.title);
  await p.screenshot({ path: `shots/9${idx}-ending-${expect}.png` });
  // ذخیره‌شده نباید اجازه‌ی «ادامه» بدهد
  const cont = await p.evaluate(() => !document.getElementById('btnContinue').classList.contains('hidden'));
  if (cont) throw new Error('continue button offered after ending');
}
console.log('· سه پایان:', endings.join(' / '));

/* ---------- ۲) چک‌پوینت و بارگذاری مجدد ---------- */
await p.goto(URL, { waitUntil: 'domcontentloaded' });
await sleep(700);
await p.evaluate(() => localStorage.removeItem('noabad.save.v2'));
await p.reload({ waitUntil: 'domcontentloaded' });
await sleep(700);
let contVisible = await p.evaluate(() => !document.getElementById('btnContinue').classList.contains('hidden'));
if (contVisible) throw new Error('continue shown without a save');
await p.click('#btnStart');
await sleep(1100);
await p.evaluate(() => window.__noabad.goto(3));
await sleep(2000);
const saved = await p.evaluate(() => JSON.parse(localStorage.getItem('noabad.save.v2')));
if (saved.stage !== 3) throw new Error('stage not saved: ' + saved.stage);
await p.reload({ waitUntil: 'domcontentloaded' });
await sleep(900);
contVisible = await p.evaluate(() => !document.getElementById('btnContinue').classList.contains('hidden'));
if (!contVisible) throw new Error('continue button missing after reload');
await p.screenshot({ path: 'shots/93-continue.png' });
await p.click('#btnContinue');
await sleep(2400);
const resumed = await p.evaluate(() => ({
  stage: window.__noabad.stage,
  obj: document.getElementById('objText').textContent,
  running: window.__noabad.running,
}));
if (resumed.stage !== 3 || !resumed.running) throw new Error('resume failed: ' + JSON.stringify(resumed));
console.log('· چک‌پوینت:', JSON.stringify(resumed));
await p.screenshot({ path: 'shots/94-resumed.png' });

/* ---------- ۳) بی‌صدا ---------- */
await p.keyboard.press('KeyM');
await sleep(300);
const muted = await p.evaluate(() => document.getElementById('btnMute').textContent);
console.log('· صدا:', muted);

/* ---------- ۴) موبایل ---------- */
const m = await b.newPage();
await m.setEmulateTimezone?.('Asia/Tehran').catch?.(() => {});
await m.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
await m.goto(URL, { waitUntil: 'domcontentloaded' });
await sleep(1200);
await m.screenshot({ path: 'shots/95-mobile-start.png' });
await m.tap('#btnStart').catch(async () => { await m.click('#btnStart'); });
await sleep(2000);
const touch = await m.evaluate(() => {
  const t = document.getElementById('touch');
  const vis = t ? getComputedStyle(t).display !== 'none' : false;
  return { visible: vis, stick: !!document.getElementById('stick') };
});
console.log('· موبایل:', JSON.stringify(touch));
await m.screenshot({ path: 'shots/96-mobile-play.png' });

console.log('\nERRORS:', errs.length ? errs : 'none');
await b.close();
