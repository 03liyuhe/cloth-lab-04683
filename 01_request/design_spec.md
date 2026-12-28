# 设计规范：织物工坊 · Verlet 布料物理仿真实验台

本文件给出参考成品采用的视觉与交互规格，既可作为参考答案，也是 rubric 中「视觉还原」「交互边界」的判定依据。允许实现采用不同技术栈，只要满足同样的可观察行为与数值。

## 1. 设计基调

- 关键词：深夜实验室、仪表盘、织机、精密感。
- 深色底 + 低饱和蓝灰文字 + 单一青色强调（#2DD4BF）；应力热力色阶是页面上唯一的高饱和彩色来源。
- 无照片、无外链字体；图标为内联 SVG 线稿。

## 2. 设计 Token

| Token | 值 | 用途 |
|---|---|---|
| `--bg` | `#070B14` | 页面底色 |
| `--bg-2` | `#0B1220` | 舞台外框 / 容器深底 |
| `--panel` | `#101827` | 卡片面板 |
| `--panel-2` | `#0B1322` | 读数小卡 / 内嵌块 |
| `--line` | `rgba(148,163,184,0.16)` | 1px 描边与分隔线 |
| `--line-soft` | `rgba(148,163,184,0.09)` | 分隔线弱化 |
| `--text` | `#E6EDF7` | 主文字 |
| `--muted` | `#8394B0` | 次级说明 |
| `--accent` | `#2DD4BF` | 强调 / 选中态 / 滑杆 |
| `--accent-2` | `#38BDF8` | 次强调（约束线基色） |
| `--warn` | `#F59E0B` | 钉点、提示、高应变前段 |
| `--danger` | `#FB7185` | 高应变末端、告警 |
| `--font-sans` | `"Segoe UI", "Microsoft YaHei", system-ui, sans-serif` | 正文 |
| `--font-mono` | `"Cascadia Code", "SFMono-Regular", Consolas, monospace` | 读数、标签、代码 |

**应力热力色标（0%→12%+，24 档）**：`#2DD4BF → #5EEAD4 → #A3E635 → #FACC15 → #FB923C → #FB7185`。
**钉点色**：`#FBBF24` 外环 + `#FEF3C7` 内芯；自由质点：`#BAE6FD`。

## 3. 布局与栅格

- 页面：`padding: 14px 16px 18px`；内容最大宽度 1680px，居中。
- 顶栏高 52px：左为 36×36 圆角织机图标 + 标题「织物工坊 / WEAVE LAB · Verlet 布料物理仿真实验台」；中为预设标签条；右为运行状态胶囊 + FPS 胶囊。
- 主区：`display:grid; grid-template-columns: 280px minmax(0,1fr) 320px; gap: 14px`。
  - 1440×900 下，画布卡片约 772×700；画布本身按 1000×760 世界等比缩放居中，上下/左右留暗角。
  - ≤1180px：左右列宽降为 244px / 280px；≤900px：改为单列（预设条可横向滚动），画布高度 56vw（最低 320px）；≤600px：单列，控件全宽。
- 卡片：`background: #101827`、1px `--line` 描边、圆角 16px、内边距 14px；分区标题 12px 加粗，右侧小字英文标签（`PARAMETERS / TELEMETRY / VIEW / SCENE / CONTROLS`），字距 0.12em，颜色 `--muted`。

## 4. 舞台（Canvas）

- 世界坐标 **1000×760**，等比缩放居中（`scale = min(cw/1000, ch/760)`）。
- 世界背景：深色径向渐变（中心略亮）+ 每 50px 一条的网格线（`rgba(148,163,184,0.06)`，1 世界像素）。
- 绘制顺序：背景 → 网格 → 风场箭头（若开）→ 布料约束线（应力着色或单色）→ 质点 → 钉点 → 拖拽高亮环。
- **应力着色**：对每条存活约束计算 `strain = clamp((d/rest − 1) / 0.12)`，按 24 档取色。默认单色约束线为 `rgba(125,211,252,0.42)`、线宽 1.1。
- 舞台左上覆盖场景标题与副标题；右上覆盖 3 个统计胶囊（质点 / 约束 / 断裂），实时更新；底部一条提示条：「拖拽质点：钉住并拉动 · Shift+点击：解除钉点 · 空格：暂停/继续」。

## 5. 预设场景（与 `02_assets/presets/*.json` 完全一致）

| id | 名称 | 网格 cols×rows | 质点数 | 约束数 | 排布 | 钉点规则 | 默认参数（重力/风/风频/阻尼/迭代/撕裂阈值） |
|---|---|---|---|---|---|---|---|
| `flag` | 旗帜 | 64×40 | 2560 | 5016 | x0=168, y0=150, 间距 11.2 | 最左列 40 点 | 240 / 330 / 0.55 / 0.996 / 4 / 1.80 |
| `curtain` | 窗帘 | 46×34 | 1564 | 3048 | x0=200, y0=120, 间距 14.0 | 顶行 + 每 6 列一个 10 点 | 420 / 40 / 0.30 / 0.992 / 4 / 2.20 |
| `bridge` | 绳索桥 | 76×6 | 456 | 830 | x0=116, y0=250, 间距 10.4 | 首尾两列共 16 点 | 640 / 0 / 0 / 0.995 / 6 / 2.60 |
| `parachute` | 降落伞 | 48×30 | 1440 | 2802 | x0=222, y0=165, 间距 12.5，Ø 拱高 72 | 顶行 48 点，沿拱形排列 | 360 / 60 / 0.40 / 0.994 / 4 / 1.70 |

约束数公式：`(cols−1)×rows + cols×(rows−1)`。

## 6. 控件与交互规格

### 6.1 参数滑杆（左侧，6 个）

| 控件 id | 名称 | 范围 | 步长 | 默认（由预设决定） | 显示格式 |
|---|---|---|---|---|---|
| `ctrl-gravity` | 重力 | 0–1500 px/s² | 10 | 见预设 | 整数 |
| `ctrl-wind` | 风力 | −600–600 px/s² | 10 | 见预设 | 整数（负号保留） |
| `ctrl-friction` | 阻尼 | 0.900–1.000 | 0.001 | 见预设 | 三位小数 |
| `ctrl-iterations` | 约束迭代 | 1–10 次 | 1 | 见预设 | 整数 |
| `ctrl-tear` | 撕裂阈值 | 1.02–2.50 × | 0.01 | 见预设 | 两位小数 |
| `ctrl-timescale` | 时间倍率 | 0.25–2.00 × | 0.05 | 1.00 | 两位小数 + `×` |

每个滑杆：左侧名称 + 右侧青色当前数值（`id="val-xxx"`）；滑轨下有四段刻度小字（最小 / 中值 / 最大）。`input` 事件立即写入状态并作用到下一次物理步。

### 6.2 开关与按钮（左侧）

- 显示开关 4 个（`input[type=checkbox]`，`accent-color: var(--accent)`）：应力热力图（`tgl-heatmap`，默认开）、约束线（`tgl-constraints`，默认开）、质点（`tgl-particles`，默认开）、风场箭头（`tgl-wind`，默认开）。
- 按钮 3 个：`暂停/继续`（`btn-pause`，aria-pressed 同步）、`单步`（`btn-step`）、`重置`（`btn-reset`）。暂停后按钮文字变「继续」。

### 6.3 画布指针

- 命中半径 22 世界像素；悬停质点出现 5px 描边高亮环。
- 按下拖动：把该质点设为钉点，位置跟手（同时把 `px,py` 重置到新位置避免速度尖峰）；松开结束。
- Shift+点击或右键点击钉点：解除钉（`pointerdown` 时判断）。空白区域拖动不产生操作。

### 6.4 键盘

- `Space`：暂停/继续（焦点在输入控件上时不拦截）；`S`：单步；`R`：重置；`1–4`：切换四个预设。
- 顶部预设按钮为 `role="tablist"`/`role="tab"` 语义，带 `aria-selected` 与 `tabindex` roving；支持左右方向键切换。

### 6.5 右侧遥测面板

- 2 列读数卡：FPS、步骤、质点、约束、存活约束、断裂、最大应变（%）、步耗时（ms）。
- 「应力」条：`clamp(maxStrain/0.12)×100%` 宽度，右端显示百分比数字（如 `0.0%`）。
- 「场景说明」卡：当前预设的中文描述。
- 「操作方式」卡：4 行说明（拖拽 / Shift·右键 / 快捷键 / 1–4）。
- 最底部一行等宽小字：`VERLET · DT = 1/60 s` 与 `WINDOW.__CLOTH 确定性接口`（鼠标悬停显示 interface 列表，title 属性）。

## 7. 确定性接口（`window.__cloth`，v1.0.0）

所有接口同步执行、无随机：

| 方法 | 说明 |
|---|---|
| `setPreset(id)` | 切换预设并重置参数为预设默认，返回预设对象摘要 |
| `setParams(obj)` | 合并参数（gravity/wind/windFreq/friction/iterations/tearRatio/tearing/timeScale），即时生效 |
| `getParams()` | 当前参数快照 |
| `reset()` | 按当前预设重建布料（钉点恢复初始），steps 与断裂清零 |
| `pause() / resume()` | 暂停 / 继续自动步进 |
| `setAuto(bool)` | 关闭自动步进（用于测试逐帧控制） |
| `isRunning()` | 当前是否运行 |
| `step(n=1)` | 立即执行 n 个物理步并返回 stats |
| `getPositions()` | `{x:number[], y:number[], pinned:number[]}` |
| `unpin(index) / pin(index) / unpinAll()` | 解除/设置钉点 |
| `dragPin(index, x, y)` | 把某质点设为钉点并移到世界坐标 (x, y) |
| `perf(n)` | 连续执行 n 步，返回 `{steps, ms, fps}` |
| `getStats()` | `{preset, particles, pinned, constraints, aliveConstraints, broken, steps, simTime, maxStrain, avgStrain, windNow, fps, lastStepMs, running, auto, toggles, params}` |

## 8. 无障碍

- 所有按钮有可见文本或 `aria-label`；6 个滑杆有 `aria-label` 并带当前值文本 `val-xxx`。
- `:focus-visible` 显示 2px 青色外描边（`outline: 2px solid var(--accent); outline-offset: 2px`），不因鼠标点击出现。
- 主状态胶囊使用 `aria-live="polite"`；运行状态同时有文字（运行中/已暂停/手动）与颜色点。
- 文字与背景对比度：正文 `#E6EDF7` on `#101827` ≥ 12:1；次级文字 ≥ 5:1。

