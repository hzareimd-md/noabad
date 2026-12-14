import puppeteer from 'puppeteer-core';
import { setTimeout as sleep } from 'node:timers/promises';

const b = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: 'new',
  args: ['--no-sandbox', '--use-angle=swiftshader-webgl', '--enable-unsafe-swiftshader'],
});
const p = await b.newPage();
const errs = [];
p.on('pageerror', (e) => errs.push('PAGE ' + String(e).slice(0, 300)));
p.on('console', async (m) => {
  if (m.type() !== 'error') return;
  const parts = [];
  for (const a of m.args()) {
    try { parts.push(await a.evaluate((x) => (x && x.stack) ? x.stack : String(x))); }
    catch { parts.push('?'); }
  }
  errs.push((m.text() + ' | ' + parts.join(' ')).slice(0, 500));
});
await p.setViewport({ width: 1280, height: 800 });
await p.goto('file:///Users/applem1pro/Desktop/noabad/index.html', { waitUntil: 'domcontentloaded' });
await sleep(900);
await p.click('#btnStart');
await sleep(1600);

const tp = async (x, z, yaw = Math.PI) => {
  await p.evaluate((x, z, yaw) => window.__noabad.player.teleport({ x, z, yaw }), x, z, yaw);
  await sleep(320);
};
const use = async (label = '') => {
  const info = await p.evaluate(() => {
    const el = document.getElementById('prompt');
    return { shown: el.classList.contains('show'), text: document.getElementById('promptText').textContent };
  });
  if (!info.shown) throw new Error(`no prompt for ${label} (${info.text})`);
  if (label && !info.text.includes(label)) throw new Error(`wrong prompt: want ${label}, got ${info.text}`);
  await p.keyboard.press('KeyF');
  await sleep(420);
  return info.text;
};
const snap = (n) => p.screenshot({ path: `shots/${n}.png` });
const st = () => p.evaluate(() => ({
  stage: window.__noabad.stage,
  obj: document.getElementById('objText').textContent,
  flags: JSON.parse(JSON.stringify(window.__noabad.state().flags)),
}));

const log = [];
const step = (name, data = '') => { log.push(`${name} ${data}`); console.log('·', name, data); };

/* ---------- ۰ خانه ---------- */
step('home: دستبند');
await tp(-4.4, 1.9);
await use('دستبند');
step('home: نوار');
await tp(0.9, 0.5);
await use('نوار');
await sleep(8200);
await snap('70-home-tape');
step('home: در');
await tp(2.6, 4.1);
await use('بیرون');
await sleep(2400);
step('→ stage', JSON.stringify(await st()));

/* ---------- ۱ بازار ---------- */
step('market: اسباب‌بازی');
await tp(-2.7, 9.2);
await use('اسباب');
step('market: رسید');
await tp(2.5, 3.3);
await use('رسید');
step('market: روبان');
await tp(-2.8, -2.5);
await use('روبان');
step('market: میز');
await tp(0, -6.9);
await use('چیدن');
await sleep(700);
await snap('71-market-puzzle');
const items = await p.$$('.ov-item');
if (items.length !== 3) throw new Error('puzzle items missing');
for (const i of ['0', '1', '2']) {
  await p.click(`.ov-item[data-i="${i}"]`);
  await sleep(360);
}
await sleep(1400);
await snap('72-market-solved');
await sleep(6500);
await snap('73-market-choice');
const acts = await p.$$('.ov-actions button');
if (!acts.length) throw new Error('choice buttons missing');
await acts[0].click(); // خاطره‌ی واقعی
await sleep(1800);
step('market flags', JSON.stringify(await st()));
await tp(0, -12.4);
await use('دروازه');
await sleep(2200);
step('→ stage', JSON.stringify(await st()));

/* ---------- ۲ آینه‌ها ---------- */
step('mirrors: آینه‌ی درست');
await tp(1.3, -1.7);
await use('آینه');
await sleep(3500);
await snap('74-mirrors-ghost');
await sleep(8000);
step('→ stage', JSON.stringify(await st()));

/* ---------- ۳ زنگ‌ها ---------- */
step('bells: پخش نوا');
await tp(-4.6, 3.6);
await use('نوا');
await sleep(4200);
const xs = [-1.2, -2.4, 0, -1.2];
for (const x of xs) {
  await tp(x, -2.6);
  await use('زنگ');
  await sleep(300);
}
await sleep(1200);
await snap('75-bells-solved');
await sleep(8500);
step('→ stage', JSON.stringify(await st()));

/* ---------- ۴ خانه‌ی فراموش‌شده ---------- */
step('forgotten: عکس (حال)');
await tp(2.9, 0.45);
await use('عکس');
await snap('76-forgotten-cold');
step('forgotten: گذشته');
await tp(0, -2.0);
await sleep(900);
await snap('77-forgotten-past');
step('forgotten: نامه');
await tp(0.4, -1.2);
await use('نامه');
step('forgotten: چمدان');
await tp(-3.3, -1.7);
await use('چمدان');
await sleep(1200);
await snap('78-forgotten-found');
await sleep(4200);
step('forgotten: در');
await tp(0, 3.2);
await use('بیرون');
await sleep(2600);
step('→ stage', JSON.stringify(await st()));

/* ---------- ۵ پایان ---------- */
step('finale: انتخاب');
await tp(-4.2, -0.3);
await use('حقیقت');
await sleep(600);
await snap('79-finale-choice');
const fa = await p.$$('.ov-actions button');
if (!fa.length) throw new Error('final choice buttons missing');
await fa[0].click();
await sleep(6500);
await snap('80-ending');
const end = await p.evaluate(() => {
  const e = document.getElementById('ending');
  return { shown: !e.classList.contains('hidden'), title: e.querySelector('h3').textContent, text: e.querySelector('#endingText').textContent.slice(0, 60) };
});
step('ending', JSON.stringify(end));
step('final flags', JSON.stringify(await st()));

console.log('\nERRORS:', errs.length ? errs : 'none');
await b.close();
