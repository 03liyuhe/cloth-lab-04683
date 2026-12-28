# Changelog

## delivery v1 — commit 6bc2b85

- 交付四件套（37 个文件）：01_request / 02_assets / 03_reference / 04_rubric / 05_provenance，全部通过 16/16 自动验收，平台预检已读仓库、5 条验收标准 matched。

## supplementary — 本提交（不改动 6bc2b85 任何文件）

- 新增 docs/acceptance_traceability.md：5 条验收标准逐条对照 + 约束/边界条件 + 已知限制 + 复核最小步骤。
- 新增 docs/changelog.md（本文件）。
- 勘误说明：02_assets/docs/physics_spec.md §5 的 Q05 行写「3623 步/s」为早期采样值；正式交付 v1 的 run_output.txt 记录为 3350.1 步/s（同为 Node 24 + Edge 159），两者都远超 55 步/s 阈值，以 run_output.txt 为准。
- checksums.txt 仍对应 delivery v1（commit 6bc2b85）的 35 个核心文件，未变化。