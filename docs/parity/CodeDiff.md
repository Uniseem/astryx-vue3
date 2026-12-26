# CodeDiff 一致性报告

对照 [Astryx v0.7.36 的 CodeDiff](https://github.com/meta/astryx/tree/v0.7.36/packages/core/src/CodeDiff)。Vue 实现位于 `packages/core/src/components/CodeDiff`。原 Lab `DiffViewer` 已由 Core `CodeDiff` 取代。34 个序列化用例通过 DOM 与首帧对照，包含统一与并排视图、补丁输入、变更标记、折叠与长行换行。CSS 检查中动态列宽、行数、高度、固定列偏移采用 CSS 自定义属性。移除行标记的渐变使用相同的令牌和色标，静态比较会报告换行差异。

## 逐条结构对照（上游 JSX → Vue h()）

| 上游 | Vue | 状态 |
| --- | --- | --- |
| `themeProps('code-diff', {viewMode})` 根 + mergeProps(xstyle/className/style/props) | 同（`data-view-mode` 始终输出，含默认值 unified） | ✅ |
| `themeProps('code-diff-header')` / `themeProps('code-diff-path')` | 同，头部/路径稳定类 | ✅ |
| 折叠按钮 aria-expanded/aria-controls + chevron `rtlStyles.mirror` + Icon xstyle 旋转 | 同（chevron Icon 的旋转类合并进 Icon 根，与官方 stylex xstyle 语义一致） | ✅ |
| 状态 Token（added/deleted/renamed）+ `+N`/`−N` 计数 aria-hidden + VisuallyHidden 统计 | 同 | ✅ |
| unified `<table>` + colgroup + thead 视觉隐藏列 + tbody | 同（列宽/钉住偏移/最大高度走「类+内联变量」，ADR-4） | ✅ |
| split 双 pane（role=group scroller + role=table subgrid）、sizer 行、隐藏副本头/折叠控件、滚动联动 echo 抑制 | 同（逻辑逐字；jsdom 滚动几何不可验证） | ✅ |
| 行内变更：token span（`astryx-token-*`）+ changed run span（tint 两层渐变） | 同（buildPieces 逐字） | ✅ |
| 空行 U+200B 占位 | 同 | ✅ |
| 大文件折叠（>2000 变更行）+ 替换块折叠（isReplacedBlock）+ 批注行强制展开 | 同（file/block 折叠按 DiffFile 对象同一性挂档；source 按字段值 memo） | ✅ |
| 二进制/无内容变更消息 | 同 | ✅ |

## 样式声明对照（stylex.create → @layer astryx-base）

全部 50 个 style key 逐条翻译：root/header/headerDivider/toggle/chevron/chevronIcon/
chevronExpanded/path/stats/statAdded/statRemoved/endContent/viewport/message/table/
tableScroll/tableWrapped/gutter/gutterAdded/gutterRemoved/gutterButton/marker/bar/barAdded/
barRemoved/barWhenForced/sticky/markerAdded/markerRemoved/ltr/code/codeWrapped/added/removed/
change/changeAdded/changeRemoved/filler/hunk/fold/foldContent/hunkTextSticky/split/pane/
paneOld/paneNew/paneTable/paneTableScroll/paneTableWrapped/paneRow/paneSpan/invisible/sizer/
columnHeader/annotation + annotationStyles.content + dynamicStyles×5。
落点约定：根/头部/路径声明在稳定契约类（`.astryx-code-diff[-header][-path]`）上；
动态样式「类 + 内联 CSS 变量」（`--astryx-code-diff-*`）；`forced-colors`、
`prefers-reduced-motion`、`:is()`/`:where()` 逐字保留。

## 已登记偏差

1. **`endContent` 增加 `#end-content` 插槽形态**（Vue 惯例；prop 行为不变）。
2. **`ref` → `elementRef` prop + expose `{el}`**（仓内统一惯例，Banner/Card 同）。
3. **`useInsertionEffect` → `onBeforeMount`**：SSR 不注入；客户端首次挂载前注入
   `ensureHighlightStyles`（与上游 before-layout 等价；且 token span 颜色在
   `codeblock-extra.css` 已静态化，SSR 首帧无色差）。
4. **语言推断的内建表**随上游同提交移植进 `CodeBlock/grammar.ts`
   （`BUILT_IN_EXTENSION_LANGUAGES` + `builtInLanguageForExtension`，逐字）。
5. **`useCollapsible` 共享实现**：上游 CodeDiff 消费同一 hook，本仓 `Collapsible/useCollapsible.ts`
   已移植；`collapsible` prop 以 getter 传入保持响应式（官方每次渲染读值，语义等价）。
6. i18n 英文/31 locale 目录已按上游 locales json 补全 `@astryx.codeDiff.*`（22 key），
   同时删除随 DiffViewer 消亡的 `@astryx.diffViewer.*`（上游 f869→c753 删除）。

## 未覆盖/后续

- split pane 横向滚动联动、sticky 钉住、overscroll contain 的运行时行为在 jsdom 不可验证
  （scroll 几何恒 0）；逻辑逐字移植，交互态验证属 L5 交互层后续工作。
- 上游 3 个 playwright a11y 规格（`__tests__/*.a11y.chromium.spec.ts`）未移植
  （部分断言已由组件测试覆盖）。
- 大文件（>2000 变更行）路径在测试中有覆盖（source.test 上游 30s 用例）。
