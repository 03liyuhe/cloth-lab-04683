# 织物工坊 · Verlet 布料物理仿真实验台

> 题目编号 **CLOTH-04683** ｜ 场景：**Visual Coding · 物理与工程仿真 · 布料模拟 · 专家**
> 类型：可运行的交互式基准题四件套（原始需求 + 输入素材 + 参考成品 + 验收 rubric）

零依赖、离线可跑的布料物理仿真实验台：4 个悬挂预设（旗帜 / 窗帘 / 绳索桥 / 降落伞，最多 64×40=2560 质点）、6 个实时物理参数、Verlet 积分 + Gauss-Seidel 距离约束、应力热力图与撕裂、拖拽钉点、确定性 `window.__cloth` 单步接口，以及 16 项 Playwright 自动验收。

## 目录

| 目录 | 内容 | 对应验收标准 |
|---|---|---|
| `01_request/` | 原始需求（v1/v2 两轮演进、6 条用户故事）、设计规范、验收标准 | AC1 原始需求 |
| `02_assets/` | 4 个预设场景 JSON（与引擎完全一致）、三档参考设计稿 PNG、物理规格书 docs/physics_spec.md | AC1 输入素材 |
| `03_reference/` | 可运行的纯静态参考成品（index.html + css + 4 个 JS）、README、三档截图、verify/ 自动验收脚本与真实运行记录 | AC1 参考成品、AC2 |
| `04_rubric/` | rubric.md（34 条是/否项：视觉 7 / 功能 10 / 定量 7 / 交互边界 5 / 无障碍 5）与 checklist.csv | AC3 |
| `05_provenance/` | source.md 逐项来源表 + LICENSES（代码 MIT、文档/数据 CC0，授权覆盖训练与评测并允许改写） | AC4 |
| `docs/` | duplication_check.md 去重说明、public_titles_sample.json（80 条公开任务标题样例） | AC5 |
| `tools/` | gen_presets.mjs（从引擎导出预设 JSON）、check_unique.py（主题词去重检查） | — |

## 快速开始（干净环境）

要求：Python 3（只用自带 `http.server`）或任何静态文件服务器；现代浏览器。无需 Node、无需构建、无网络请求。

    cd 03_reference
    python -m http.server 8080
    # 打开 http://localhost:8080

也可以直接双击 `03_reference/index.html`（file:// 下同样可用）。浏览器矩阵：Chromium 120+ / Edge 120+ / Firefox 121+ / Safari 17+（开发环境：Node 24.19 + Playwright 1.66.1 + Edge 159，Windows 11）。

## 自动验收

    # 方式 A（干净机器，首次）
    cd 03_reference/verify
    npm install
    npx playwright install chromium
    cd ..            # 回到 03_reference；若 playwright 在 verify/node_modules，请在 verify 目录运行
    node verify/verify.mjs
    # 方式 B（本机已装 Playwright，可回退系统 Edge）
    cd 03_reference && node verify/verify.mjs

真实运行结果（`03_reference/verify/run_output.txt`）：**16 PASS / 0 FAIL**。关键数值：

| 项 | 结果 |
|---|---|
| 静止布料 60 步最大位移 | 0.0000 px（< 0.5） |
| g=1000 自由落体 1s 位移 | 508.33 px，误差 1.67%（< 2%） |
| 拖拽 (+50,+35) 600 步后 10 步平均位移 | 0.779 px（< 1.0） |
| 撕裂（tearRatio 1.02, g 2500, w 900, 120 步） | broken 40，alive 4976 / 5016 |
| 600 步物理性能（无渲染） | 3350.1 步/秒（≥ 55） |
| 390px 视口 | scrollWidth = 390 = innerWidth，canvas 368px |

环境与命令见 `03_reference/verify/env.txt`。

## 参考成品功能速查

- **预设**：旗帜 (2560 质点/5016 约束)、窗帘 (1564/3048)、绳索桥 (456/830)、降落伞 (1440/2802)；按钮或键盘 `1–4` 切换。
- **滑杆**：重力 0–1500、风 ±600、阻尼 0.90–1.00、约束迭代 1–10、撕裂阈值 1.02–2.50、时间倍率 0.25–2.00。
- **操作**：拖拽任意质点 → 钉住并跟随；Shift+点击或右键钉点 → 解除；空格 暂停/继续；S 单步；R 重置。
- **显示**：应力热力图（应变→青→琥珀→玫红）、约束线、质点、风场箭头。
- **确定性接口**：`window.__cloth`（`setPreset / setParams / reset / pause / resume / step(n) / perf(n) / dragPin / unpin / unpinAll / getPositions / getStats / setAuto / isRunning`），详见 `03_reference/README.md`。
- **响应式**：≥1280 三栏；768–1279 三栏紧凑；<768 单列堆叠且无横向滚动。

## 验收标准对照（平台 5 条）

1. **四件套齐全、放一个目录/仓库** → `01_request/`、`02_assets/`、`03_reference/`、`04_rubric/` 齐备，根 README 给出索引。
2. **参考成品干净环境可启动、与需求逐条对应、达可交付水准** → 纯静态零依赖；`verify.mjs` 16 项自动断言全过（见真实运行记录）；需求 ID（REQ-*）在 01_request 与 rubric 间双向可追溯。
3. **rubric 视觉/功能/定量均有是/否判定** → 34 条是/否项，五组计分，Blocking 项 5 条，判定方法与证据逐条写明（04_rubric/rubric.md、checklist.csv）。
4. **素材来源与授权说明（覆盖训练并允许改写）** → 05_provenance/source.md + LICENSES（MIT + CC0 1.0）。
5. **指定场景与题型、不与其它单重复** → 布料 Verlet 仿真实验台；docs/duplication_check.md + tools/check_unique.py（80 条公开标题主题词重叠 0）。

## 许可

- 代码（03_reference、tools/gen_presets.mjs）：MIT
- 文档、预设数据、rubric、截图：CC0-1.0
- 两者均覆盖 AI 模型训练与评测并允许改写加工，详见 `05_provenance/` 与 `LICENSES`。

