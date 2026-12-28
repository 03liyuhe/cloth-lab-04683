// 织物工坊 — 自动化验收脚本 (verify.mjs)
// 用法: node verify/verify.mjs   （需先 npm i -D playwright 并 npx playwright install chromium 或使用系统 Edge）
// 环境: Node 18+, Playwright 1.4x, 浏览器 Chromium/Edge
import { chromium } from 'playwright';
import { pathToFileURL, fileURLToPath } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
const url = pathToFileURL(path.resolve(here, '..', 'index.html')).href;

const results = [];
function check(id, name, ok, detail) {
  results.push({ id, name, ok: !!ok, detail: detail === undefined ? '' : String(detail) });
  console.log((ok ? 'PASS' : 'FAIL') + ' [' + id + '] ' + name + (detail !== undefined ? ' — ' + detail : ''));
}

async function launchBrowser() {
  const opts = { headless: true };
  if (process.env.PW_CHANNEL) opts.channel = process.env.PW_CHANNEL;
  try { return await chromium.launch(opts); }
  catch (err) {
    if (!opts.channel) { try { return await chromium.launch({ ...opts, channel: 'msedge' }); } catch (_) {} }
    throw err;
  }
}
const browser = await launchBrowser();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const pageErrors = [];
page.on('pageerror', (e) => pageErrors.push(String(e && e.message || e)));
page.on('console', (m) => { if (m.type() === 'error') pageErrors.push('console: ' + m.text()); });

await page.goto(url);
await page.waitForFunction(() => !!window.__cloth, null, { timeout: 15000 });

// T01 启动
{
  const r = await page.evaluate(() => {
    const c = window.__cloth;
    c.setAuto(false); c.pause();
    const canvas = document.getElementById('stage');
    return { version: c.version, hasCanvas: !!canvas && canvas.clientWidth > 0 && canvas.clientHeight > 0 };
  });
  check('T01', '页面可加载且 window.__cloth 控制接口可用', r.version === '1.0.0' && r.hasCanvas, 'version=' + r.version + ' canvas=' + r.hasCanvas);
}

// T02 四个预设的质点/约束数量
{
  const r = await page.evaluate(() => {
    const c = window.__cloth; const want = { flag: [2560, 5016], curtain: [1564, 3048], bridge: [456, 830], parachute: [1440, 2802] };
    const out = {};
    for (const id of Object.keys(want)) {
      c.setPreset(id); const s = c.getStats();
      out[id] = { p: s.particles, k: s.constraints, ok: s.particles === want[id][0] && s.constraints === want[id][1] };
    }
    return out;
  });
  check('T02', '四个预设的质点/约束数量正确（2560/5016, 1564/3048, 456/830, 1440/2802）', Object.values(r).every((x) => x.ok), JSON.stringify(r));
}

// T03 场景切换 UI 联动
{
  await page.click('.preset[data-preset="curtain"]');
  const r = await page.evaluate(() => ({
    name: document.getElementById('sceneName').textContent.trim(),
    sel: document.querySelector('.preset[data-preset="curtain"]').getAttribute('aria-selected'),
    preset: window.__cloth.getStats().preset,
  }));
  check('T03', '点击预设「窗帘」后标题/选中态/引擎一致', r.name === '窗帘' && r.sel === 'true' && r.preset === 'curtain', JSON.stringify(r));
}

// T04 静止稳定性
{
  const r = await page.evaluate(() => {
    const c = window.__cloth;
    c.setPreset('flag');
    c.setParams({ gravity: 0, wind: 0, friction: 1, iterations: 4, tearing: false });
    c.reset();
    const a = c.getPositions(); c.step(60); const b = c.getPositions();
    let max = 0;
    for (let i = 0; i < a.x.length; i++) max = Math.max(max, Math.hypot(b.x[i] - a.x[i], b.y[i] - a.y[i]));
    return { maxDisp: max };
  });
  check('T04', '静止布料（重力 0、风 0）60 步最大位移 < 0.5px', r.maxDisp < 0.5, 'maxDisp=' + r.maxDisp.toFixed(4) + 'px');
}

// T05 重力位移精度
{
  const r = await page.evaluate(() => {
    const c = window.__cloth;
    c.setPreset('flag');
    c.setParams({ gravity: 1000, wind: 0, friction: 1, iterations: 4, tearing: false });
    c.reset(); c.unpinAll();
    const a = c.getPositions();
    const mean0 = a.y.reduce((s, v) => s + v, 0) / a.y.length;
    c.step(60);
    const b = c.getPositions();
    const mean1 = b.y.reduce((s, v) => s + v, 0) / b.y.length;
    const dy = mean1 - mean0;
    const expected = 0.5 * 1000 * 1 * 1; // 0.5*g*t^2, t=1s = 500px
    return { dy, expected, errPct: Math.abs(dy - expected) / expected * 100 };
  });
  check('T05', '重力 1000 px/s² 自由落体 1s 位移误差 < 2%（理论 500px）', r.errPct < 2, 'dy=' + r.dy.toFixed(2) + 'px err=' + r.errPct.toFixed(2) + '%');
}

// T06 钉点拖拽后收敛
{
  const r = await page.evaluate(() => {
    const c = window.__cloth;
    c.setPreset('flag');
    c.setParams({ gravity: 240, wind: 0, friction: 0.99, iterations: 4, tearing: false });
    c.reset(); c.step(30);
    const p0 = c.getPositions(); const tx = p0.x[5] + 50, ty = p0.y[5] + 35;
    c.dragPin(5, tx, ty);
    c.step(600);
    const a = c.getPositions(); c.step(10); const b = c.getPositions();
    let mean = 0, max = 0;
    for (let i = 0; i < a.x.length; i++) { const d = Math.hypot(b.x[i] - a.x[i], b.y[i] - a.y[i]); mean += d; if (d > max) max = d; }
    mean /= a.x.length;
    const s = c.getStats(); const now = c.getPositions();
    return { mean, max, pinned: s.pinned, dragOk: Math.hypot(now.x[5] - tx, now.y[5] - ty) < 0.01 };
  });
  check('T06', '钉点拖拽 (+50,+35) 600 步后收敛：后续 10 步平均位移 < 1.0px，钉点被固定', r.mean < 1.0 && r.dragOk && r.pinned === 41, 'mean=' + r.mean.toFixed(3) + 'px max=' + r.max.toFixed(2) + 'px dragOk=' + r.dragOk + ' pinned=' + r.pinned);
}

// T07 撕裂阈值
{
  const r = await page.evaluate(() => {
    const c = window.__cloth;
    c.setPreset('flag');
    c.setParams({ gravity: 2500, wind: 900, friction: 0.996, iterations: 4, tearing: true, tearRatio: 1.02 });
    c.reset(); c.step(120);
    const s = c.getStats();
    return { broken: s.broken, alive: s.aliveConstraints, total: s.constraints };
  });
  check('T07', '撕裂开启 + 阈值 1.02 + 强载荷下产生断裂且 alive < constraints', r.broken > 0 && r.alive < r.total, JSON.stringify(r));
}

// T08 风场随时间变化
{
  const r = await page.evaluate(() => {
    const c = window.__cloth;
    c.setPreset('flag');
    c.setParams({ gravity: 240, wind: 400, windFreq: 0.8, friction: 0.996, iterations: 4, tearing: false });
    c.reset(); c.step(10); const w1 = c.getStats().windNow; c.step(12); const w2 = c.getStats().windNow;
    return { w1, w2, diff: Math.abs(w2 - w1) };
  });
  check('T08', '风场随模拟时间变化（两次采样 windNow 差 > 0.5）', r.diff > 0.5, 'w1=' + r.w1.toFixed(1) + ' w2=' + r.w2.toFixed(1) + ' diff=' + r.diff.toFixed(1));
}

// T09 暂停 / 单步
{
  await page.evaluate(() => { const c = window.__cloth; c.setPreset('flag'); c.setAuto(false); c.resume(); c.pause(); });
  const label1 = await page.locator('#btn-pause-label').textContent();
  const st1 = await page.locator('#statusText').textContent();
  await page.click('#btn-step');
  const after = await page.evaluate(() => ({ steps: window.__cloth.getStats().steps, running: window.__cloth.isRunning() }));
  check('T09', '暂停按钮切换为「继续」、状态显示「已暂停」，单步使 steps +1', label1.trim() === '继续' && st1.trim() === '已暂停' && after.steps === 1 && !after.running, 'label=' + label1 + ' status=' + st1 + ' steps=' + after.steps);
}

// T10 键盘快捷键
{
  await page.evaluate(() => document.activeElement && document.activeElement.blur && document.activeElement.blur());
  await page.keyboard.press('4');
  const p4 = await page.evaluate(() => window.__cloth.getStats().preset);
  await page.keyboard.press('r');
  await page.keyboard.press(' ');
  const r = await page.evaluate(() => ({ running: window.__cloth.isRunning(), steps: window.__cloth.getStats().steps, time: window.__cloth.getStats().simTime }));
  check('T10', '快捷键：4 切到降落伞，r 重置，空格切换运行（当前恢复运行）', p4 === 'parachute' && r.running === true && r.steps === 0, JSON.stringify({ p4, ...r }));
}

// T11 滑杆写入参数
{
  const r = await page.evaluate(() => {
    const g = document.getElementById('ctrl-gravity');
    g.value = '800'; g.dispatchEvent(new Event('input', { bubbles: true }));
    const c = window.__cloth; c.setAuto(false); c.pause();
    return { gravity: c.getParams().gravity, label: document.getElementById('val-gravity').textContent.trim() };
  });
  check('T11', '滑杆「重力」设为 800 后参数与读数同步', r.gravity === 800 && r.label === '800', JSON.stringify(r));
}

// T12 显示开关
{
  await page.locator('#tgl-heatmap').uncheck();
  const off = await page.evaluate(() => window.__cloth.getToggles().heatmap);
  await page.locator('#tgl-heatmap').check();
  const on = await page.evaluate(() => window.__cloth.getToggles().heatmap);
  check('T12', '应力热力图开关可关闭并恢复', off === false && on === true, 'off=' + off + ' on=' + on);
}

// T13 手机视口 390px 无横向滚动
{
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(300);
  const r = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth, canvasW: document.getElementById('stage').clientWidth }));
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.waitForTimeout(200);
  check('T13', '390px 视口无横向滚动条且画布可见', r.sw <= r.iw + 1 && r.canvasW > 200, JSON.stringify(r));
}

// T14 无障碍语义
{
  const r = await page.evaluate(() => {
    const btns = [...document.querySelectorAll('button')];
    const ranges = [...document.querySelectorAll('input[type=range]')];
    const unnamedBtn = btns.filter((b) => !(b.getAttribute('aria-label') || b.textContent.trim()));
    const unnamedRange = ranges.filter((x) => !x.getAttribute('aria-label'));
    return { btnCount: btns.length, rangeCount: ranges.length, unnamedBtn: unnamedBtn.length, unnamedRange: unnamedRange.length };
  });
  check('T14', '所有按钮/滑杆具备可访问名称（aria-label 或文本）', r.btnCount >= 6 && r.rangeCount === 6 && r.unnamedBtn === 0 && r.unnamedRange === 0, JSON.stringify(r));
}

// T15 性能：600 步纯物理耗时
{
  const r = await page.evaluate(() => {
    const c = window.__cloth; c.setPreset('flag'); c.reset();
    const p = c.perf(600); return { steps: p.steps, fps: p.fps, ms: p.ms };
  });
  check('T15', '600 步物理无渲染性能 ≥ 55 步/秒（相当于 60fps 下 3 倍余量）', r.fps >= 55, 'steps=' + r.steps + ' fps=' + r.fps.toFixed(1) + ' ms=' + r.ms.toFixed(1));
}

// T16 无页面错误
{
  check('T16', '运行期间无 JS 错误/console.error', pageErrors.length === 0, pageErrors.length ? pageErrors.join(' | ').slice(0, 300) : '0 errors');
}

await browser.close();
const passed = results.filter((r) => r.ok).length;
const failed = results.length - passed;
console.log('');
console.log('RESULT ' + passed + ' PASS / ' + failed + ' FAIL (total ' + results.length + ')');
process.exit(failed ? 1 : 0);

