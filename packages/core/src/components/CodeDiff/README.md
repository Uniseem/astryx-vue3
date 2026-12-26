# CodeDiff（文件 diff 阅读器）

> 官方来源：meta/astryx [v0.7.36](https://github.com/meta/astryx/tree/v0.7.36/packages/core/src/CodeDiff)（`packages/core/src/CodeDiff/`）
> `CodeDiff.tsx`（2229 行）+ `diffTexts.ts`（563 行）+ `readUnifiedDiff.ts`（501 行）+
> `splitUnifiedDiff.ts`（79 行）+ `inlineDiff.ts`（196 行）+ `diffTypes.ts`（56 行）+ `CodeDiff.doc.mjs`。
> 一致性报告：[docs/parity/CodeDiff.md](../../../../../docs/parity/CodeDiff.md)。

只读、语法高亮的单文件 diff 视图，统一（unified）与并排（split）两种布局，面向
code review 场景：行内变更高亮（word/char）、行号点击、行下批注行、大文件/整块替换
折叠、二进制与纯改名文件提示、RTL 下代码区恒 LTR。

## 文件

| 文件 | 内容 |
| --- | --- |
| `CodeDiff.vue` | SFC：render 函数风格 `h()` 实现（逐行镜像上游 JSX 闭包）+ 全部样式 |
| `CodeDiff.types.ts` | `CodeDiffProps` / `CodeDiffSource` / `CodeDiffViewMode` / `CodeDiffChangeIndicator` / `CodeDiffInlineHighlight` |
| `codeDiffRows.ts` | 行模型纯逻辑（readInput / inferLanguage / buildCells / buildUnifiedRows / buildSplitRows / buildPieces / widestLine 等，逐函数照抄上游模块级函数） |
| `diffTexts.ts` / `readUnifiedDiff.ts` / `splitUnifiedDiff.ts` / `inlineDiff.ts` / `diffTypes.ts` | 纯 TS 模块逐字移植（含 `__tests__/patchOf.ts` 测试辅助） |
| `CodeDiff.fixtures.ts` | 34 条 fixtures（输入分支 × 枚举 props × 折叠/换行/行号分支） |
| `CodeDiff.test.ts` 等 4 个测试文件 | 上游 4 个 RTL 测试套件（约 1880 行）逐用例移植为 @vue/test-utils |
| `index.ts` | 导出组件 + 类型 + `splitUnifiedDiff`（与官方 index.ts 导出集合一致） |

## API 映射

| 官方 | Vue 版 | 说明 |
| --- | --- | --- |
| `source: {before, after, path?, oldPath?, contextLines?}` \| `{patch, path?, oldPath?}` | 同名 prop | 按**字段值** memo（同值新对象不重新 diff，与上游 useMemo 依赖数组语义一致） |
| `viewMode` / `hasLineNumbers` / `isWrapped` / `changeIndicator` / `inlineHighlight` / `hasChangeBackground` / `collapsible` / `maxHeight` / `language` / `codeLanguages` / `syntaxTheme` | 同名 props，默认值逐字 | `collapsible` 走共享 `useCollapsible`（支持受控 `isOpen`+`onOpenChange`） |
| `endContent?: ReactNode` | `endContent?: VNodeChild` prop + **`#end-content` 插槽** | 插槽优先于 prop |
| `renderLineAnnotation?: (ref) => ReactNode` | 同名 prop（返回 VNodeChild） | 每次渲染逐行调用；`isRenderable` 过滤（false/null/'' 不产生批注行） |
| `onLineNumberClick?: (ref, event) => void` | 同名 prop | Vue 模板里也可用 `@line-number-click`（onXxx prop 与监听合并） |
| `ref: Ref<HTMLDivElement>` | `elementRef?: VueRef<HTMLDivElement>` + expose `{el}` | 仓内统一惯例（Banner/Card 同） |
| `xstyle` / `className` / `style` / `data-*` / 原生事件 | props / attrs 透传 | 根元素合并 |

`splitUnifiedDiff` 与类型 `UnifiedDiffFile` 从同一子路径导出（官方 index.ts 行为）。

## DOM 契约

- 根：`class="astryx-code-diff" data-view-mode="unified|split"`（`themeProps('code-diff', {viewMode})`）。
- 头部：`astryx-code-diff-header`（稳定类，`themeProps('code-diff-header')`）+ 路径 `astryx-code-diff-path`
  （稳定类）；折叠开关 button（`aria-expanded`/`aria-controls`）+ chevron `rtlStyles.mirror`。
- unified：`<table>` + `<colgroup>`（列宽动态变量）+ `<thead>`（视觉隐藏列名）+ `<tbody>`；
  行 = gutter(old)/gutter(new)/marker/code 四格（无行号时两格）。
- split：左右两个 pane（各自 `role="group"` scroller + `role="table"` 网格，subgrid 共享行轨），
  未换行时底部有零宽 sizer 行保持两侧滚动宽度一致、横向滚动联动。
- 状态 Token（added=green/deleted=red/renamed=blue）、`+N`/`-N` 计数（aria-hidden）+
  VisuallyHidden 统计文本、变更行的 `+`/`-` 字形或 bar + VisuallyHidden "Added"/"Removed"。

## 样式落点

- 根/头部/路径的官方 stylex 声明落在**稳定契约类** `.astryx-code-diff` /
  `.astryx-code-diff-header` / `.astryx-code-diff-path` 上（与主题覆写目标一致）。
- 动态样式按 ADR-4「类 + 内联 CSS 变量」镜像 StyleX 编译形态：
  `--astryx-code-diff-column-width`（col 宽）、`--astryx-code-diff-sticky-at`（钉住偏移）、
  `--astryx-code-diff-max-height`、`--astryx-code-diff-split-rows`（grid 行数）、
  `--astryx-code-diff-pane-columns`（pane 列模板）。
- `forced-colors` / `prefers-reduced-motion` 媒体查询与 `:is()`/`:where()` 选择器逐字保留。

## 偏差

1. `endContent` 增加插槽形态（Vue 惯例，prop 仍完全可用）。
2. `ref` → `elementRef` prop + expose（仓内统一惯例）。
3. `useInsertionEffect(ensureHighlightStyles)` → `onBeforeMount`（客户端首次挂载前注入，SSR 不运行）。
4. 未换行 split 的滚动联动在 jsdom 中不可验证（scrollWidth/scrollLeft 恒 0），逻辑逐字移植。

## 验收

```bash
node_modules/.bin/vitest run packages/core/src/components/CodeDiff   # 见 docs/parity/CodeDiff.md
node node_modules/vue-tsc/bin/vue-tsc.js --noEmit -p packages/core/tsconfig.json   # 0 error（本组件文件）
pnpm parity:dom CodeDiff
pnpm parity:css CodeDiff
pnpm parity:visual CodeDiff --threshold=0 --channel=0
```
