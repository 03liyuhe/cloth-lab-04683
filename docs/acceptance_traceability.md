# 验收标准逐条对照与边界条件说明（补充提交）

> 订单 #13694 ·《织物工坊》Verlet 布料物理仿真实验台
> 交付版本：delivery v1，交付 commit 6bc2b85（本文件在后续补充 commit 中，不改变 6bc2b85 内已交付的四件套）
> 目的：把 5 条验收标准的逐条证据、约束条件和边界情况集中说明，便于复核。

## 1. 验收标准 1–5 逐条对照

| # | 验收标准 | 对应内容 | 证据路径（仓库内） | 复核方法 |
|---|---|---|---|---|
| 1 | 四件套齐全，放一个目录/仓库 | 01_request（原始需求+设计规范+acceptance）、02_assets（4 预设 JSON+物理规格+三档参考图）、03_reference（可运行成品+验证脚本+截图）、04_rubric（34 条 rubric+checklist.csv） | 01_request/README_zh.md、design_spec.md、acceptance.md；02_assets/presets/*.json、docs/physics_spec.md、mock/*.png；03_reference/index.html 等；04_rubric/rubric.md、checklist.csv | 根 README.md 目录导航逐项核对；37 个文件全部在仓 |
| 2 | 参考成品干净环境启动、逐条对应、可交付水准 | 纯静态零依赖；4 预设 / 6 滑杆 / 拖拽钉点 / 撕裂 / 遥测 / 三档响应式 / 无障碍；16 项自动验收全过 | 03_reference/index.html、css/style.css、js/*.js、verify/run_output.txt、screenshots/*.png | cd 03_reference && python -m http.server 8080；node verify/verify.mjs → 16 PASS / 0 FAIL |
| 3 | rubric 对视觉/功能/定量各有可判定项 | 34 条是/否项：视觉 7 + 功能 10 + 定量 7 + 交互边界 5 + 无障碍 5；每条含观察点/通过条件/判定方法/需求 ID；checklist.csv 可逐项打勾 | 04_rubric/rubric.md、04_rubric/checklist.csv | 按 rubric.md 逐条复核（≥30/34 且三组核心达标判通过） |
| 4 | 素材来源与授权说明（覆盖训练并允许改写） | 逐文件来源 + MIT（代码）+ CC0（合成数据/文档）；含 AI 训练/评测/改写授权 | 05_provenance/source.md、05_provenance/LICENSES | 阅读 source.md 表格与 LICENSES |
| 5 | 属指定场景与题型，不与其他单重复 | 布料模拟·物理与工程仿真·专家；主题词 织物工坊/Verlet/应力热力图/绳索桥/降落伞/旗帜/窗帘 与 80 条同类公开标题重叠 0 | docs/duplication_check.md、docs/public_titles_sample.json、tools/check_unique.py | python tools/check_unique.py → overlap: 0 |

## 2. 约束与边界条件

### 2.1 运行环境约束
- 参考成品：纯静态，无 CDN、无第三方 JS 库、无构建；仅需 Python 3（http.server）或任意静态服务器 + 现代浏览器（Chromium/Firefox/Safari 最近两个版本，已在 Edge 159 实测）。
- 自动验收：Node 18+（本机 v24.19.0）+ Playwright 1.66.1（03_reference/verify/package.json 已声明）；npx playwright install chromium 后 node verify.mjs 直接运行；若本机已装 Edge 而没装 Playwright 浏览器，脚本自动回退 channel: msedge（本次实测即走此路径）。
- 无网络依赖：所有数据、图片、字体均在仓库内或系统字体；验收命令可在断网环境执行。

### 2.2 数值/交互边界
- 滑杆范围：重力 0–1500；风 -600–600；阻尼 0.90–1.00；约束迭代 1–10；撕裂阈值 1.02–2.50；时间倍率 0.25–2.00。
- 高载荷边界通过 window.__cloth.setParams({...}) 直接设置（如 g=2500、wind=900、tearRatio=1.02）；见 verify T07。
- 视口边界：1440×900 / 1024×768 / 390×844；390 宽无横向滚动、画布宽 368px（T13）；DPR 上限 2。
- 固定步长 DT=1/60s；单帧最多补 4 步模拟，防止切后台回来卡死。
- 撕裂判断在每步积分后、约束求解前，按 d > rest * tearRatio 断边（确定性，无随机数）。
- 键盘边界：焦点在 input/button 上时快捷键不抢占（空格保留按钮原义）；底部提示条列出快捷键。

### 2.3 已知限制（如实声明）
- 一阶 Verlet；1s 自由落体离散位移 508.33px，理论 500px，误差 +1.67%（rubric Q02 容差 2%）。
- 布料为「质点 + 结构距离约束」（水平+垂直），不含弯曲/剪切约束与自碰撞；4 个预设均为平面/曲面网格。
- 渲染为 Canvas 2D；不使用 WebGL/后处理。
- 时间倍率仅改变每帧执行步数（上限 4 步/帧），不改变物理步长与积分精度。
- 拖拽/触摸交互在桌面浏览器鼠标已自动验收；触摸屏手势未在真机自动化（Pointer Events 统一处理）。

### 2.4 复核用最小步骤（约 3 分钟）
1) cd 03_reference && python -m http.server 8080 → 浏览器打开本机 8080 端口，体验 4 预设/滑杆/拖拽/快捷键。
2) cd verify && npm install && npx playwright install chromium && node verify.mjs → 16 PASS / 0 FAIL；对照 run_output.txt。
3) cd ../.. && python tools/check_unique.py → overlap: 0。
4) 抽查 04_rubric/checklist.csv 的 V01–V07、F01–F10、Q01–Q07。
