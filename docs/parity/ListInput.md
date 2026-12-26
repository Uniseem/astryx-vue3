# ListInput 一致性报告

对照 [Astryx v0.7.36](https://github.com/meta/astryx/tree/v0.7.36/packages/core/src/ListInput) 的 `ListInput.tsx`。Vue 实现在 `packages/core/src/components/ListInput`，Lab 保留重导出。

## 结构与行为

`Field` 提供标签和说明，`role="group"` 与有序列表通过 `aria-labelledby` 引用同一标签。每行按稳定键定位。自定义列通过 `renderInput` 接收标签、状态和 `updateItem`。受控增删改、最大条数、排序把手与不可移动项使用独立测试。

## 验收与差异

五组可序列化的空列表、隐藏标签、禁用、加载和达到上限用例通过 DOM 与首帧比较。带函数的行由 SSR 与挂载测试覆盖。CSS 检查的 `contentOnly` 分支在上游 `showRemoveColumn = true` 时不可达。`dynamicStyles.fields` 的列宽由自定义属性传给网格，窄容器改用单列。真机拖放、读屏播报和输入法组合输入仍需设备验收。
