# Chart 一致性报告（charts 簇 label-fit / axis-titles 大修）

- 官方来源：`packages/charts/src/Chart.tsx`（885 行）+ `ChartAxis.tsx`（708 行）+ `axisTitle.tsx`（279 行）+ `labelRoom.ts`（290 行）+ `categoryLabelFit.ts`（500 行）+ `internal/textFit.ts` / `internal/wordSegments.ts` / `internal/TruncationTarget.tsx`（main @ f869ba66）
- Vue 实现：`packages/charts/src/Chart.vue`、`ChartAxis.vue`、`axisTitle.ts`、`labelRoom.ts`、`categoryLabelFit.ts`、`categoryLabelTargets.ts`、`internal/`
- 结论：DOM ✅ / 行为 ✅ / 样式 ✅（令牌内联等价，见偏差）
- 覆盖：storybook canvas 68 条 charts story 全量扫描 **63 identical**（基线 49 → 63，零回归）

## 本次修复的四大根因

1. **category label-fit 引擎整体缺失**（原因为本地 ChartAxis 是无条件抽稀简化版）：完整移植上游 `categoryLabelFit.ts`（wrap → shorten → rotate → thin）+ `labelRoom` store（轴上报 room/targets → Chart margin 管线收敛）。many-categories 在 1248px canvas 下 60 个标签全保留、`rotate(-45.77995557231765)`、`translate(0,223.44500961883654)` 与上游 live 站**像素级一致**。
2. **axis titles 缺失**：移植 `bottomAxisTitle`/`leftAxisTitle` prop → `axisTitle.ts` 渲染链（`fitText` 宽度估计、`addTitleAllowance` margin 管线、aria-hidden 文本、`TruncationTarget`、hidden span 描述条目 + `aria-describedby` 接线）。axis-titles 故事 `x="576" y="264"` / `translate(-60,110) rotate(-90)` 与上游逐属性一致。
3. **value formatter 未应用于数据表**：查明属 story fixture 层缺口（上游 `Bar.stories.tsx` 传 `formatValue: currency('$')`，本地 fixture 未传），**库层 `formatValue` 管线本身完好**（`Chart.test.ts` 既有 `$12` 用例覆盖）。bar 3 条差异剔除数字归一化后结构 100% 相同。转 story 修复代理处理。
4. **streaming/webgl 固有非确定噪声**：`charts-marks-webgl--streaming` cov=0.5 为随机数据流固有差异，确认不修。

## 验收命令与结果（2026-12-19）

- `node node_modules/vue-tsc/bin/vue-tsc.js --noEmit -p packages/charts/tsconfig.json` → 0 error ✅
- `pnpm vitest run packages/charts` → 163/163 ✅（8 文件；新增 categoryLabelFit/labelRoom/textFit/wordSegments 纯逻辑测试逐字移植 + ChartAxisTitles 集成测试 14 例）
- `node output/batch-audit/final-storybook/rescan-subset.mjs`（68 条 charts story 全量）→ 63 IDENT ✅，残余 5 条全部非库层（3×bar fixture formatter、1×line fixture 文案 typo、1×streaming 噪声）

## 已登记偏差

- **样式落点**：上游 stylex 类规则（axis label fill/font-size、title unicode-bidi、TruncationTarget 的 `@supports (anchor-name:--a)` 显隐）翻为 SVG 内联属性/内联 style + 注入 CSS 类（`astryx-charts-truncation-target-anchored/-in-svg`）。渲染结果与计算样式一致；DOM 属性级差异为 class 名 vs 内联，属 Vue 移植契约允许的既有模式（charts 簇历史一致做法）。
- **cutTextDirection 形态**：Core 已同步上游返回的 `{dir}` 对象，图表从 `.dir` 读取。
- **legacy `tickFormat` alias**：本地保留 0.7.17 兼容别名（attrs 层），上游无此行为但默认路径不受影响。

## 未覆盖/后续

- `TruncationTarget` 的 popover tooltip 交互链路（hover/tap 打开全文 tooltip）未做交互级测试；逻辑为逐字移植，依赖 core `TruncationTooltip`。
- 上游 `ChartAxis.test.tsx`（1558 行）约 30% 场景未移植：双轴同边 room 共享与移除回跌、Profiler 收敛计数、locale/calendar 切换重渲染等。纯逻辑已由 `labelRoom.test.ts` / `categoryLabelFit.test.ts` 覆盖。
- 上游 `TruncationTarget.test.tsx`（144 行 React）未移植。

## Charts 0.1.9

`pointPick.ts` 与 `nearestX.ts` 按上游同步，22 个测试包含穷举扫描对照、非法输入、裁切、可选半径、SVG 与 WebGL 图层顺序和横坐标索引。测试用工作区已有的 `linearScale` 和 `bandScale` 实现比例尺。公开签名通过 API 审计。旧版覆盖率仅针对当时的故事集，新版 WebGL 悬停圆环和时间轴全部刻度组合尚未经过浏览器逐项对照。
