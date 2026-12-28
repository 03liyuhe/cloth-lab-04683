# 验收 Rubric：织物工坊 · Verlet 布料物理仿真实验台

**适用题目**：CLOTH-04683 ｜「布料模拟 · Visual Coding 物理与工程仿真 · 专家」
**用法**：逐条判「是 / 否」，每条等权；「是」记 1 分。共 **34 条**（视觉 7 / 功能 10 / 定量 7 / 交互边界 5 / 无障碍 5）。
**推荐通过线**：≥ 30 / 34，且 Blocking 项（V-07、F-01、Q-01、Q-02、E-04）全部为「是」。
**平台标准映射**：AC1（四件套齐全）→ V-04/F-01/Q-06；AC2（干净环境可运行、逐条对应）→ F-01–F-10、Q-01–Q-07；AC3（视觉/功能/定量可判定）→ 本表五组；AC4 → `05_provenance/source.md`；AC5 → `docs/duplication_check.md`。
**自动化对照**：`03_reference/verify/verify.mjs` 覆盖其中 16 条（V-05、F-01–F-04、F-10、Q-01–Q-05、E-01、E-02 部分、A-01、A-04）；其余为人工判定，判定方法列在表内。

## 一、视觉还原（V01–V07）

| ID | 判定项（是/否） | 通过条件 | 对应需求 | 判定方法 |
|---|---|---|---|---|
| V-01 | 深色主题 token 正确 | 页面背景 #070B14、面板 #101827、强调色 #2DD4BF 出现在实际样式；非默认白底 | REQ-N01 | DevTools 取 computed style 或截图取色 |
| V-02 | 1440×900 三栏比例 | 左栏 280±24px、右栏 320±24px、中间画布区 ≥720px；三栏完整可见 | REQ-F01 | 截图量测 / getBoundingClientRect |
| V-03 | 四个预设标签与选中态 | 顶部有 旗帜/窗帘/绳索桥/降落伞 四个标签，当前选中标签有青色描边且 aria-selected="true" | REQ-F02、REQ-F06 | 目测 + DOM 属性 |
| V-04 | 舞台网格与提示条 | 画布绘制 50px 世界网格；底部有操作提示条；舞台无横向溢出 | REQ-F01、REQ-N01 | 截图 + 检查 DOM 文本 |
| V-05 | 质点/钉点样式与数量 | 自由质点小方块/点；钉点为琥珀色圆环；静止初始时钉点数 = 预设值（flag 40 / curtain 10 / bridge 16 / parachute 48） | REQ-F05、REQ-N01 | 目测 + `getStats().pinned` |
| V-06 | 应力热力图色彩映射 | 开热力图时约束线按应变着色（静止=青绿，高应变=琥珀/橙/玫红）；关热力图全部线同一颜色 | REQ-F08、REQ-N01 | 静止截图 + 运行 2s 截图对比 |
| V-07 | 三档截图无破版（Blocking） | 1440×900 / 1024×768 / 390×844 无文字重叠、无控件截断、无横向滚动条；与 `02_assets/mock` 布局一致（允许 ≤8px 偏差） | REQ-N02 | 对照三张参考图 + 滚动条检查 |

## 二、功能正确（F01–F10）

| ID | 判定项（是/否） | 通过条件 | 对应需求 | 判定方法 |
|---|---|---|---|---|
| F-01 | 加载即可用（Blocking） | 控制台无报错；`window.__cloth.version === "1.0.0"`；画布有非零尺寸 | REQ-F09 | verify T01 |
| F-02 | 四预设质点/约束数正确 | flag 2560/5016、curtain 1564/3048、bridge 456/830、parachute 1440/2802 | REQ-F02、REQ-F03 | verify T02 |
| F-03 | 预设切换与 UI 一致 | 点击/按键切换后：场景标题、说明、滑杆默认值、stats chips 与引擎 `preset` 完全一致 | REQ-F02 | verify T03 + 界面检查 |
| F-04 | 滑杆即时生效 | 把重力设为 800 后 `getParams().gravity===800`、`#val-gravity` 显示 800；风、撕裂阈值同理 | REQ-F04 | verify T11（另两个手测/脚本） |
| F-05 | 暂停/继续 | 点「暂停」→ running=false、按钮文字变「继续」、状态显示「已暂停」；再点恢复运行 | REQ-F06 | verify T09 |
| F-06 | 单步 | 暂停状态下点「单步」→ steps 增 1、simTime 增 1/60 s；画面更新一帧 | REQ-F06 | verify T09 |
| F-07 | 重置 | 任意运行/拖动后点「重置」→ steps=0、simTime=0、broken=0、钉点恢复预设位置、质点回到初始坐标 | REQ-F06 | 手测：运行 2s → 重置 → 读 stats |
| F-08 | 拖动质点成钉点 | 画布按住任意质点拖动 50px 以上 → 该点 pinned=1，其坐标跟随指针到松手位置 | REQ-F05 | verify T06 的 dragPin + 手测指针拖动 |
| F-09 | 解除钉点 | Shift+点击或右键点击钉点 → 该点 pinned 变 0，并随重力下落；普通点击不解除 | REQ-F05 | 手测或 `unpin()` 接口验证 |
| F-10 | 四个显示开关 | 应力热力图、约束线、质点、风场箭头 4 个复选框可独立开关，`getStats().toggles` 对应翻转 | REQ-F08 | verify T12 + 逐项目测 |

## 三、定量指标（Q01–Q07）

| ID | 判定项（是/否） | 通过条件 | 对应需求 | 判定方法 |
|---|---|---|---|---|
| Q-01 | 静止稳定（Blocking） | 旗帜、重力 0、风 0、阻尼 1.0，60 步后全部质点最大位移 < 0.5px（实测 0.0000） | REQ-P02 | verify T04 |
| Q-02 | 自由落体精度（Blocking） | 旗帜、取消全部钉点、重力 1000，60 步质心下落 508.33px，对 500px 相对误差 1.67% < 2% | REQ-P02 | verify T05 |
| Q-03 | 拖拽后收敛 | 旗帜、阻尼 0.99、`dragPin(5, +50, +35)`，600 步后后续 10 步平均位移 0.779px < 1.0px | REQ-P02 | verify T06 |
| Q-04 | 撕裂 | `tearing=true`、`tearRatio=1.02`、g=2500、w=900，120 步后 broken=40>0，alive=4976<5016 | REQ-F03、REQ-P02 | verify T07 |
| Q-05 | 模拟性能 | `perf(600).fps ≥ 55`（10 秒仿真 1 秒内跑完）；本机实测 3350.1 步/s | REQ-P01 | verify T15 |
| Q-06 | 约束数公式 | 四预设均满足 constraints = (cols−1)·rows + cols·(rows−1)，并与 02_assets/presets/*.json 一致 | REQ-F03 | 计算 + 对照 presets JSON |
| Q-07 | 应力条与最大应变一致 | 应力条显示宽度 = clamp(maxStrain / 0.12) × 100%（±2 个百分点）；数值与「最大应变」卡片一致 | REQ-F07、REQ-N01 | 手测或 evaluate 读取宽度比 |

## 四、交互边界（E01–E05）

| ID | 判定项（是/否） | 通过条件 | 对应需求 | 判定方法 |
|---|---|---|---|---|
| E-01 | 390 宽不横向滚动 | 390×844 下 documentElement.scrollWidth ≤ innerWidth+1，画布宽 368px 可见，参数区可滚动到达 | REQ-N02 | verify T13 |
| E-02 | 1024 宽可用 | 1024×768 下无横向滚动，三栏/预设/按钮均可点击 | REQ-N02 | 截图 + 控制台检查 |
| E-03 | 极值参数无 NaN | g=0/1500、wind=±600、iterations=1/10、tearRatio=1.02/2.5、friction=0.9/1.0 下 120 步后 `getPositions()` 全为有限数 | REQ-F04、REQ-P03 | evaluate 遍历检查 Number.isFinite |
| E-04 | 快速乱序操作不崩（Blocking） | 连点预设 20 次、切开关 20 次、随机拖动 30 次，控制台 0 error，页面仍响应、steps 继续增长 | REQ-P03 | 人工/脚本压测 |
| E-05 | 拖出边界外可恢复 | 把质点拖出画布外松开：不抛错、不卡死；点「重置」后恢复初始坐标 | REQ-F05 | 手测 |

## 五、无障碍（A01–A05）

| ID | 判定项（是/否） | 通过条件 | 对应需求 | 判定方法 |
|---|---|---|---|---|
| A-01 | 控件都有可访问名称 | 7 个按钮、6 个滑杆全部有可见文本或 aria-label（unnamed = 0） | REQ-N03 | verify T14 |
| A-02 | 键盘可达且焦点可见 | Tab 可依次到达 ≥12 个可聚焦控件；:focus-visible 有 2px 青色 outline（计算样式非 none） | REQ-N03 | 键盘手测 + computed style |
| A-03 | 快捷键可用且有提示 | 1–4 切预设、Space 暂停/继续、S 单步、R 重置均生效；底部提示条写明 | REQ-F06、REQ-N03 | verify T10 + 读提示条 |
| A-04 | 滑杆有 aria-label 与当前值 | 6 个 range 均有 aria-label，并带 `val-xxx` 当前值文本，读屏可获取 | REQ-N03 | verify T14 + DOM 检查 |
| A-05 | 不单靠颜色传递状态 | 运行状态、FPS、步骤、最大应变/应力都有文字或数值；状态胶囊 aria-live="polite" | REQ-N03 | DOM 检查 aria-live + 目测 |

## 附：Blocking 与评分

- **Blocking（任一否 → 不合格）**：V-07、F-01、Q-01、Q-02、E-04。
- **通过线**：是 ≥ 30/34 且 Blocking 全过；否则退回补交。
- 每条判定需附证据：截图/命令输出/DOM 读数；`verify/run_output.txt` 可直接作为 V-05、F-01–F-04、F-10、Q-01–Q-05、Q-07、E-01、A-01、A-04 的证据。

