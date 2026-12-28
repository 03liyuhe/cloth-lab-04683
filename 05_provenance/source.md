# 来源与授权说明（Provenance）

**题目**：CLOTH-04683 ｜ 织物工坊 · Verlet 布料物理仿真实验台（Visual Coding 物理与工程仿真 · 布料模拟 · 专家）
**结论**：本仓库全部内容为**原创、自研、合成**，不含任何第三方受版权保护的素材，不含真实生产数据、个人隐私或有效凭证；授权覆盖 AI 模型训练与评测，并允许改写加工。

## 1. 逐项来源表

| 类别 | 位置 | 来源 | 授权 |
|---|---|---|---|
| 需求文档、设计规范、验收标准、rubric | 01_request/、04_rubric/ | 本项目原创撰写 | CC0-1.0（可自由使用、改写、标注、再分发） |
| 物理规格、参考成品 README | 02_assets/docs/、03_reference/README.md | 本项目原创撰写 | CC0-1.0 |
| 前端代码（HTML / CSS / 原生 JS） | 03_reference/ | 本项目原创编写，未引入第三方 JS 库、CSS 框架、图标库、字体文件 | MIT（见 LICENSES） |
| 预设场景参数 | 02_assets/presets/*.json | 由 tools/gen_presets.mjs 从 03_reference/js/presets.js 确定性导出 | CC0-1.0 |
| 参考截图 | 03_reference/screenshots/、02_assets/mock/ | 由 03_reference/verify/capture.mjs 从参考成品本机渲染生成 | CC0-1.0 |
| 验收脚本与运行记录 | 03_reference/verify/ | 本项目原创编写；运行记录来自本机真实执行 | MIT |
| 去重比对样例 | docs/public_titles_sample.json | 2026-12-28 经 ClawHunt 公开接口 GET /api/v1/bids/queue 读取的公开任务标题摘录（80 条，仅用于说明无重复） | 公开事实数据，仅作引用 |

## 2. 不存在的外部素材 / 数据

- **无图片/纹理/模型/Sound 素材**：所有画面（网格、布料、质点、风箭头、图标）均在运行时由 Canvas 2D 或内联 SVG 绘制；无 PNG/JPG/GLB/MP3 外部资产（除本仓库自身生成的三张截图）。
- **无字体文件**：使用系统字体栈（Segoe UI / Microsoft YaHei / Cascadia Code / Consolas），不打包字体。
- **无第三方 CDN**：离线可用，页面不发起任何外部请求。
- **无真实数据/隐私/凭证**：预设参数为物理常数与经验数值；无任何人名、邮箱、设备号、IP、密钥。

## 3. 授权声明（覆盖训练与评测）

本项目全部内容按仓库根目录 `LICENSES` 授权：代码部分 MIT；文档、数据、截图与 rubric CC0-1.0。上述授权**覆盖 AI 模型训练与评测用途，并允许改写、加工、再分发与商用**，无需署名。若需署名可写 "Cloth Lab 04683"。

## 4. 无重复说明

去重比对方法、比对范围与结果见 `docs/duplication_check.md`，可运行 `python tools/check_unique.py` 复现。

