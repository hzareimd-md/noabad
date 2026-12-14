import { build } from 'esbuild';
import { readFile, writeFile, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';

/* ---------- فونت‌های محلی (برای اجرای کامل آفلاین) ---------- */
const AR = 'U+0600-06FF, U+0750-077F, U+0870-0891, U+08E3-08FF, U+200C-200E, U+2010-2011, U+204F, U+2E41, U+FB50-FDFF, U+FE70-FE74, U+FE76-FEFC';
const LAT = 'U+0000-00FF, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215';

const FONT_FILES = [
  ['Lalezar', 400, 'lalezar-ar.woff2', AR],
  ['Lalezar', 400, 'lalezar-lat.woff2', LAT],
  ['Vazirmatn', 400, 'vazir-400-ar.woff2', AR],
  ['Vazirmatn', 400, 'vazir-400-lat.woff2', LAT],
  ['Vazirmatn', 700, 'vazir-700-ar.woff2', AR],
  ['Vazirmatn', 700, 'vazir-700-lat.woff2', LAT],
];

async function fontsCss() {
  let css = '';
  for (const [family, weight, file, range] of FONT_FILES) {
    const path = `src/fonts/${file}`;
    if (!existsSync(path)) continue;
    const b64 = (await readFile(path)).toString('base64');
    css +=
      `@font-face{font-family:'${family}';font-style:normal;font-weight:${weight};font-display:swap;` +
      `src:url(data:font/woff2;base64,${b64}) format('woff2');unicode-range:${range}}\n`;
  }
  return css;
}

const res = await build({
  entryPoints: ['src/main.js'],
  bundle: true,
  format: 'esm',
  target: ['es2020'],
  write: false,
  minify: true,
  legalComments: 'none',
  logLevel: 'info',
});

const js = res.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
let shell = await readFile('src/index.html', 'utf8');
if (!shell.includes('/*__APP_BUNDLE__*/')) throw new Error('placeholder missing in src/index.html');
if (!shell.includes('/*__FONTS__*/')) throw new Error('font placeholder missing in src/index.html');

const fonts = await fontsCss();
shell = shell.replace('/*__FONTS__*/', () => fonts);
const out = shell.replace('/*__APP_BUNDLE__*/', () => js);
await writeFile('index.html', out);
console.log(
  `built index.html — js ${(js.length / 1024).toFixed(0)}KB, total ${(out.length / 1024).toFixed(0)}KB, fonts ${(
    (out.length - js.length) / 1024
  ).toFixed(0)}KB`,
);
