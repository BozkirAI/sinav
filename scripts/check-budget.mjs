import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, extname } from 'node:path';
import { gzipSync } from 'node:zlib';

const DIST_DIR = join(process.cwd(), 'dist');
const INDEX_HTML = join(DIST_DIR, 'index.html');
const ASSETS_DIR = join(DIST_DIR, 'assets');

const INITIAL_JS_GZIP_LIMIT = 60 * 1024; // 60 kB
const INITIAL_CSS_GZIP_LIMIT = 20 * 1024; // 20 kB

if (!existsSync(INDEX_HTML)) {
  console.error('dist/index.html bulunamadi. Once `npm run build` calistirin.');
  process.exit(1);
}

const html = readFileSync(INDEX_HTML, 'utf8');

function extractInitialAssets(markup) {
  const jsFiles = new Set();
  const cssFiles = new Set();

  for (const match of markup.matchAll(/(?:src|href)="\/?assets\/([^"]+\.(?:js|css))"/g)) {
    const file = match[1];
    if (file.endsWith('.js')) jsFiles.add(file);
    if (file.endsWith('.css')) cssFiles.add(file);
  }

  return { jsFiles: [...jsFiles], cssFiles: [...cssFiles] };
}

function measureFile(fileName) {
  const fullPath = join(ASSETS_DIR, fileName);
  const buf = readFileSync(fullPath);
  const gz = gzipSync(buf, { level: 9 });
  return {
    fileName,
    raw: buf.length,
    gzip: gz.length,
  };
}

function kb(bytes) {
  return `${(bytes / 1024).toFixed(2)} kB`;
}

const { jsFiles, cssFiles } = extractInitialAssets(html);
const allAssets = readdirSync(ASSETS_DIR).filter((f) => ['.js', '.css'].includes(extname(f)));

const initialJsMetrics = jsFiles.map(measureFile);
const initialCssMetrics = cssFiles.map(measureFile);
const lazyJsMetrics = allAssets
  .filter((f) => f.endsWith('.js') && !jsFiles.includes(f))
  .map(measureFile);

const totalInitialJsGzip = initialJsMetrics.reduce((sum, item) => sum + item.gzip, 0);
const totalInitialCssGzip = initialCssMetrics.reduce((sum, item) => sum + item.gzip, 0);

console.log('\n=== BozkirEdu Sinav Bundle Budget Raporu ===');
console.log('Baslangic JS parcalari:');
for (const m of initialJsMetrics) {
  console.log(`  - ${m.fileName}: raw ${kb(m.raw)} | gzip ${kb(m.gzip)}`);
}
console.log(`Toplam Baslangic JS (gzip): ${kb(totalInitialJsGzip)} / ${kb(INITIAL_JS_GZIP_LIMIT)}`);

console.log('\nBaslangic CSS parcalari:');
for (const m of initialCssMetrics) {
  console.log(`  - ${m.fileName}: raw ${kb(m.raw)} | gzip ${kb(m.gzip)}`);
}
console.log(`Toplam Baslangic CSS (gzip): ${kb(totalInitialCssGzip)} / ${kb(INITIAL_CSS_GZIP_LIMIT)}`);

if (lazyJsMetrics.length > 0) {
  console.log('\nTembel yuklenen (lazy) JS parcalari:');
  for (const m of lazyJsMetrics) {
    console.log(`  - ${m.fileName}: raw ${kb(m.raw)} | gzip ${kb(m.gzip)}`);
  }
}

let failed = false;
if (totalInitialJsGzip > INITIAL_JS_GZIP_LIMIT) {
  console.error(`\n[HATA] Baslangic JS gzip limiti asildi: ${kb(totalInitialJsGzip)} > ${kb(INITIAL_JS_GZIP_LIMIT)}`);
  failed = true;
}
if (totalInitialCssGzip > INITIAL_CSS_GZIP_LIMIT) {
  console.error(`\n[HATA] Baslangic CSS gzip limiti asildi: ${kb(totalInitialCssGzip)} > ${kb(INITIAL_CSS_GZIP_LIMIT)}`);
  failed = true;
}

if (failed) {
  process.exit(1);
}

console.log('\n[OK] Tum bundle butce limitleri icinde.\n');
