# Syntrofic Rich Text

`@syntrofic/richtext` 使用 Lexical 0.52.0。编辑器、只读查看器、格式工具栏和自动链接插件与 Vue Core 主题共用同一套令牌。

```vue
<script setup lang="ts">
import {
  RichTextEditor, RichTextEditorAutoLinkPlugin, RichTextEditorToolbar, markdownToEditorStateJSON,
} from '@syntrofic/richtext';

const initial = markdownToEditorStateJSON('## Notes\n\nStart writing here.');
</script>

<template>
  <RichTextEditor label="Notes" :default-value="initial">
    <template #toolbar><RichTextEditorToolbar /></template>
    <template #plugins><RichTextEditorAutoLinkPlugin /></template>
  </RichTextEditor>
</template>
```

`defaultValue` 在编辑器初始化时读取一次。`onChange` 接收 Lexical 状态和编辑器。模板 ref 暴露 `focus()`、`clear()`、`getEditorState()`、`getMarkdown()`、`getHTML()` 和 `getEditor()`。`RichTextView` 用于显示序列化的 Lexical 文档。

选中文字后显示格式按钮，可在 `#plugins` 中加入 `<RichTextEditorSelectionToolbar />`。加入 `<RichTextEditorLinkPopoverPlugin />` 后，光标停在链接内时可修改地址或移除链接。`Alt+F10` 将焦点移入当前浮层。

`plugins` 属性可以接收 VNode 或具名对象。编辑器按 `history`、`list`、`link`、`table`、`tabIndentation`、`markdownShortcuts` 的顺序装载内置插件，再按声明顺序追加其他插件。查看器仅内置 `table`。传入 `h(Fragment)` 可以关闭该位置的插件。例如 `{link: h(Fragment), table: h(RichTextEditorTablePlugin, {hasCellMerge: false})}` 关闭链接并禁止合并表格单元格。`h` 和 `Fragment` 从 `vue` 导入。

`RichTextView` 的模板 ref 通过 `el` 暴露根元素，也支持传入 `containerRef`。解析失败时，两者指向显示备用内容的根元素。

Markdown 语法扩展可由 `createRichTextExtension(plugin)` 创建，或直接写成 `{name: plugin.name, plugin}`。`plugin` 必须由 Core 的 `createMarkdownPlugin` 创建。编辑器、只读视图和 Markdown 导入都会拒绝重复插件及声明了 `transform` 的插件。

自动链接插件的 `matchers` 会替换默认匹配器。可展开 `DEFAULT_LINK_MATCHERS` 保留网址和邮件识别。自定义匹配器返回的相对路径以及使用 http、https、mailto 或 tel 的地址可生成链接，其他协议保留原文本。

只需要 Markdown 与 Lexical 状态转换时，可从 `@syntrofic/richtext/markdown` 导入。工作区源码随组件加载样式，构建样式入口为 `@syntrofic/richtext/richtext.css`。
