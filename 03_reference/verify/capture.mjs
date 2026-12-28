// 生成 03_reference/screenshots 三档参考截图（可复现）
import { chromium } from 'playwright';
import { pathToFileURL, fileURLToPath } from 'node:url';
import path from 'node:path';
import fs from 'node:fs';

const here = path.dirname(fileURLToPath(import.meta.url));
const html = path.resolve(here, '..', 'index.html');
const outDir = path.resolve(here, '..', 'screenshots');
fs.mkdirSync(outDir, { recursive: true });
const url = pathToFileURL(html).href;

const jobs = [
  { file: 'desktop-1440.png', width: 1440, height: 900, preset: 'flag', steps: 80 },
  { file: 'tablet-1024.png', width: 1024, height: 768, preset: 'curtain', steps: 70 },
  { file: 'mobile-390.png', width: 390, height: 844, preset: 'parachute', steps: 60 },
];

const browser = await (async () => {
  const opts = { headless: true };
  if (process.env.PW_CHANNEL) opts.channel = process.env.PW_CHANNEL;
  try { return await chromium.launch(opts); }
  catch (err) {
    if (!opts.channel) { try { return await chromium.launch({ ...opts, channel: 'msedge' }); } catch (_) {} }
    throw err;
  }
})();
for (const j of jobs) {
  const page = await browser.newPage({ viewport: { width: j.width, height: j.height }, deviceScaleFactor: 1 });
  await page.goto(url);
  await page.waitForFunction(() => !!window.__cloth);
  await page.evaluate(({ preset, steps }) => {
    const c = window.__cloth;
    c.setAuto(false); c.pause(); c.setPreset(preset); c.reset(); c.step(steps);
  }, j);
  await page.waitForTimeout(250);
  await page.screenshot({ path: path.join(outDir, j.file), fullPage: false });
  console.log('shot', j.file);
  await page.close();
}
await browser.close();

