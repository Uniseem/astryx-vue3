# RubyAnnotation 一致性报告

依据 Astryx Lab 0.1.9 `packages/lab/src/RubyAnnotation/RubyAnnotation.tsx`（160 行）移植至 `packages/lab/src/RubyAnnotation/`。

三条 fixtures 包含带读音和无读音的混合分段、语言与字号、自定义关闭读音。SSR 和挂载测试验证原生 `ruby`、`rp`、`rt` 及 `segmentsToText` 输出。公开签名通过 API 审计。

模板 ref 从 `el` 取根元素，读音比例使用 CSS 变量。Core 的 DOM 和样式工具不扫描 Lab，尚未验证不同字体和浏览器的读音排版。
