# Rich Text 0.7.36 一致性报告

`packages/richtext/src/` 同步上游 `RichTextEditorSelectionToolbar.tsx`（592 行）、`RichTextEditorLinkPopoverPlugin.tsx`（670 行）和 `RichTextEditorTablePlugin.tsx`（46 行），复用 Lexical 编辑器上下文和 Core 浮层。公开签名通过 API 审计。

具名插件中的 ReactNode 对应 VNodeChild，空 Fragment 可关闭内置插件。挂载测试覆盖内置与新增插件顺序、关闭链接、选区格式、光标处的链接修改、拒绝不安全地址和保留文字移除链接。查看器也可替换表格插件。

Core 的视觉对比不扫描该包。jsdom 测试补足了 Range 几何和弹层显示，尚未覆盖跨行选区、触摸拖动和滚动表格的浏览器定位。
