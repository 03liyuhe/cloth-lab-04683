# Changelog

## delivery v1 — commit 6bc2b85

- 交付四件套（37 个文件）：01_request / 02_assets / 03_reference / 04_rubric / 05_provenance，全部通过 16/16 自动验收，平台预检已读仓库、5 条验收标准 matched。

## supplementary — 本提交（不改动 6bc2b85 任何文件）

- 新增 docs/acceptance_traceability.md：5 条验收标准逐条对照 + 约束/边界条件 + 已知限制 + 复核最小步骤。
- 新增 docs/changelog.md（本文件）。
- 勘误说明：02_assets/docs/physics_spec.md §5 的 Q05 行写「3623 步/s」为早期采样值；正式交付 v1 的 run_output.txt 记录为 3350.1 步/s（同为 Node 24 + Edge 159），两者都远超 55 步/s 阈值，以 run_output.txt 为准。
- checksums.txt 仍对应 delivery v1（commit 6bc2b85）的 35 个核心文件，未变化。
## follow-up fix — 本提交（文档/注释级修正）

- 03_reference/js/presets.js 第 2 行注释：tools/gen_data.py → tools/gen_presets.mjs（与仓库内实际生成器一致）。
- 02_assets/docs/physics_spec.md：把早期采样数字 3623 步/s 更新为正式 run_output.txt 的 3350.1 步/s（179.1 ms / 600 步），并同步 Q05 表格行。
- checksums.txt 全量重算（覆盖仓库内除 .gitignore、checksums.txt、.github 外的全部文件，含本文件与 docs/acceptance_traceability.md）。
- 无任何运行时代码逻辑改动；verify.mjs 仍是 16 PASS / 0 FAIL。
