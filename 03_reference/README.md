# 参考成品 · 织物工坊 Weave Lab

零依赖、纯静态的 Verlet 布料物理仿真实验台。打开 `index.html` 即可运行，无需构建、无需联网、无第三方 JS/CSS/字体。

## 快速开始

方式 A（推荐，任意静态服务器）：

    cd 03_reference
    python -m http.server 8080
    # 浏览器打开 http://localhost:8080

方式 B：直接用 Chrome / Edge / Firefox / Safari 打开 `03_reference/index.html`（file:// 亦可完整运行）。

浏览器矩阵：Chrome / Edge 最近两个版本（已实测 Edge 159）、Firefox 最近两个版本、Safari 16+。

## 目录结构

    index.html            页面结构（顶部预设栏 / 左参数面板 / 中仿真舞台 / 右遥测面板 / 底部状态栏）
    css/style.css         设计 token 与布局（1440 三栏 / 1024 紧凑三栏 / <768 单列）
    js/presets.js         4 个预设场景定义（与 02_assets/presets/*.json 一致）
    js/cloth.js           Verlet 积分布料引擎（无 DOM 依赖，确定性）
    js/app.js             渲染器、交互、遥测与 window.__cloth 验收接口
    screenshots/          1440 / 1024 / 390 三档截图（由 verify/capture.mjs 以固定状态生成）
    verify/verify.mjs     Playwright 自动验收脚本（16 项）
    verify/run_output.txt 本机真实运行的原始输出（含环境与版本）
    verify/env.txt        运行环境记录
    verify/package.json   devDependency: playwright
    verify/capture.mjs    参考截图生成脚本

## 交互一览

- 顶部预设：旗帜 / 窗帘 / 绳索桥 / 降落伞（键盘 1–4）。
- 左侧参数：重力 0–1500、风力 -600–600、阻尼 0.90–1.00、约束迭代 1–10、撕裂阈值 1.02–2.50、时间倍率 0.25–2.00。
- 画布：左键按住任意质点拖动 → 自动成钉点并跟随；Shift+点击 或 右键 → 解除钉点；悬停质点高亮。
- 播放：暂停/继续（空格）、单步（S）、重置（R）、清空钉点。
- 显示开关：应力热力图 / 约束线 / 质点 / 风场箭头。
- 右侧遥测：FPS、步骤、质点、约束、存活约束、断裂、最大应变、步耗时、应力条。

## window.__cloth 验收接口

| 成员 | 说明 |
|---|---|
| `version` | 固定 "1.0.0" |
| `setPreset(id)` | 切换预设：flag / curtain / bridge / parachute（同时恢复该预设默认参数） |
| `setParams(obj)` | 合并设置 gravity / wind / windFreq / friction / iterations / tearRatio / tearing / timeScale；立即生效 |
| `getParams()` | 返回当前参数副本 |
| `reset()` | 用当前预设与参数重建布料（步数、断裂清零） |
| `step(n=1)` | 同步推进 n 个确定性步（dt=1/60），不依赖 rAF |
| `perf(n=600)` | 连续推进 n 步并返回 {steps, ms, fps}（不含渲染） |
| `pause() / resume() / isRunning()` | 暂停 / 继续 / 读取运行态 |
| `setAuto(bool)` | 关闭后 rAF 不再自动步进（截图与验收用） |
| `dragPin(i,x,y)` | 把 i 号质点设为钉点并移动到 (x,y) 世界坐标 |
| `pin(i) / unpin(i) / unpinAll()` | 设置/解除钉点 |
| `getPositions()` | {x, y, pinned}（Float64Array → 普通数组） |
| `getStats()` | {preset, particles, pinned, constraints, aliveConstraints, broken, steps, simTime, maxStrain, avgStrain, windNow, fps, lastStepMs, running, auto, params, toggles} |

## 自动验收

    cd 03_reference/verify
    npm install
    npx playwright install chromium   # 或使用系统浏览器：PW_CHANNEL=msedge
    node verify.mjs

脚本从 `../index.html` 加载页面，自动断言 16 项并打印 PASS/FAIL 列表与汇总；全部通过退出码 0。

本机真实运行结果（2026-12-28，Windows 10.0.19045，Node 24.19.0，Playwright 1.61.1，Edge 159）：

- PASS 16 / FAIL 0，详见 `verify/run_output.txt`。

## 设计要点

- 物理：Verlet 积分（dt=1/60，1 次积分 + iterations 次 Gauss-Seidel 结构约束求解）；水平+垂直结构约束；钉点只移动自由端。
- 风场：`windNow = wind × (0.62 + 0.28·sin(2π·windFreq·t) + 0.10·sin(5.3t + 1.7))`，作用于每个自由质点的水平加速度。
- 撕裂：每步在约束求解前检测，若边长 > rest × tearRatio 则永久断开该约束（broken +1）。
- 应力：单条约束应变 = (d / rest − 1)，热力图 0% → 12% 映射到 24 级 teal → lime → amber → orange → rose 色阶。
- 渲染：每帧把 4–5 千条约束按颜色分桶为 24 个 Path2D，粒子用 Path2D 小方块，钉点单独描绘；DPR 上限 2。

