# IconNext 一致性报告

依据 Astryx Lab 0.1.9 `packages/lab/src/IconNext/IconNext.tsx`（132 行）及字形渲染器移植至 `packages/lab/src/IconNext/` 和 `packages/lab/src/topoicon/`。公开签名通过 API 审计。

两条语义图标 fixtures 与 Core 的 SSR 结果对照。挂载测试覆盖 SVG 组件、字形变体及回退、字重、标签、缓存和根元素。Vue 的 `el` 指向内层 Icon 暴露的节点。Core 的视觉工具不扫描 Lab，未逐一比对每个字形、网格和字重组合的像素。
