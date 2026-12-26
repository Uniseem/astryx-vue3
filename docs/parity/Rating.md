# Rating 一致性报告

依据 Astryx Lab 0.1.9 `packages/lab/src/Rating/Rating.tsx`（501 行）移植至 `packages/lab/src/Rating/`。

四条 fixtures 覆盖空值、小尺寸可清空、只读小数及禁用。另测了焦点移动、方向键提交、重复点击、非法数值、上下界和自定义标签。公开签名通过 API 审计。

Vue 在 `change` 之外提供 `update:value`，模板 ref 从 `el` 取根元素。分数裁切与悬停用 CSS 变量实现。Core 的 DOM 和样式工具不扫描 Lab，尚未验证真实触屏拖动、强制配色和 RTL 像素。
