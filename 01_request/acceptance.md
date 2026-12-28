# 验收标准：织物工坊 · Verlet 布料物理仿真实验台

本文件把平台验收标准（AC1–AC5）拆成可判定的验收条目，并给出验证方式。总表与 `04_rubric/rubric.md`、`03_reference/verify/verify.mjs` 一一对应。

## 0. 平台验收标准 → 本仓库交付对照

| 平台标准 | 本仓库对应 |
|---|---|
| 1. 一道完整的「布料模拟·Visual Coding 物理与工程仿真·专家」题：原始需求、输入素材、参考成品、rubric 四部分齐全，放一个目录/仓库 | `01_request/` `02_assets/` `03_reference/` `04_rubric/` `05_provenance/` 五目录同仓；根 `README.md` 有目录地图 |
| 2. 参考成品能在干净环境启动运行，与原始需求逐条对应，达可交付水准 | 纯静态零依赖，`python -m http.server 8080` 即开；`03_reference/verify/verify.mjs` 16 项全部 PASS（见 `run_output.txt`）；逐条需求见下表 `需求编号` |
| 3. rubric 对视觉、功能、定量结果各有可判定（是/否）的达标条件 | `04_rubric/rubric.md` 34 条是/否项分五组；每条含观察点、判定方法、对应需求；`checklist.csv` 可直接打钩 |
| 4. 附素材来源与授权说明（覆盖训练并允许改写） | `05_provenance/source.md` + `LICENSES`：全部自研合成，CC0-1.0（数据/文档）+ MIT（代码），明确覆盖 AI 训练与评测，允许改写 |
| 5. 属指定场景与题型，不与其他单重复 | 见同仓 `docs/duplication_check.md` ：全量比对 107 条 Visual Coding 数据看板单及本批布料/物理仿真单，主题词与交付结构无重叠 |

## 1. 参考成品验收项（自动可测，对应 `verify.mjs` 的 T01–T16）

| 编号 | 验收内容 | 通过条件 | verify 编号 |
|---|---|---|---|
| A-01 | 页面可加载、接口可用 | `window.__cloth` 存在、`version === "1.0.0"`、canvas 尺寸 >0 | T01 |
| A-02 | 四预设结构 | 质点/约束数：flag 2560/5016、curtain 1564/3048、bridge 456/830、parachute 1440/2802 | T02 |
| A-03 | 预设切换 | 点击「窗帘」后标题为窗帘、aria-selected=true、引擎 preset=curtain | T03 |
| A-04 | 静止稳定 | 重力 0 / 风 0 / 阻尼 1，60 步最大位移 < 0.5px | T04、Q01 |
| A-05 | 重力精度 | 取消全部钉点，重力 1000，1s 位移相对误差 < 2%（理论 500px） | T05、Q02 |
| A-06 | 拖拽收敛 | 旗帜默认布局，阻尼 0.99，拖 5 号点 (+50,+35)，600 步后 10 步平均位移 < 1.0px | T06、Q03 |
| A-07 | 撕裂 | `tearing=true`、`tearRatio=1.02`、g=2500、w=900，120 步后 broken>0 且 alive<constraints | T07、Q04 |
| A-08 | 风场变化 | wind>0 时前后两次采样 windNow 差 > 0.5 | T08 |
| A-09 | 暂停/单步 | 点暂停→按钮文字「继续」、状态「已暂停」；点单步→steps +1 | T09 |
| A-10 | 快捷键 | 按 4 切到降落伞；r 重置为 0 步；空格切换运行状态 | T10 |
| A-11 | 滑杆 | 把重力滑杆设为 800 后 `getParams().gravity===800` 且读数 `#val-gravity` 文本为 800 | T11 |
| A-12 | 显示开关 | 取消勾选热力图 → `getStats().toggles.heatmap===false`，再勾选恢复 true | T12 |
| A-13 | 390 宽适配 | scrollWidth ≤ innerWidth+1 且 canvas 宽度 > 300 | T13、Q-13 |
| A-14 | 可访问名称 | 7 个按钮、6 个滑杆全部有可访问名称 | T14 |
| A-15 | 性能 | `__cloth.perf(600).fps ≥ 55` | T15、Q05 |
| A-16 | 零报错 | 整个流程无 `pageerror` / `console.error` | T16 |

## 2. 定量与体验判据（手动评审用）

- **Q06**：四预设约束数满足公式 `(cols−1)×rows + cols×(rows−1)`，且与 `02_assets/presets/*.json` 一致。
- **Q07**：右侧「应力」条宽度 = `clamp(maxStrain / 0.12) × 100%`（允许 ±2 个百分点）。
- **V-01–V-07**：见 `04_rubric/rubric.md` 视觉组；对照 `02_assets/mock/*.png` 三档参考图。
- **E-01–E-05**：交互边界组（视口、极值、快速操作、越界拖拽、乱序点击）。
- **A-01–A-05（无障碍）**：见 rubric 无障碍组。

## 3. 评分规则（rubric 用法）

1. 34 条逐条判「是 / 否」，每条权重相等；建议总分 =「是」的条数 / 34。
2. **Blocking（一票否决）**：A-01、A-04、A-05、A-16 任一为「否」则该实现不合格。
3. 通过线建议：≥ 30/34 且 Blocking 全过。
4. 数据与命令须可在离线环境复跑：见 `03_reference/README.md`「验证」一节。

