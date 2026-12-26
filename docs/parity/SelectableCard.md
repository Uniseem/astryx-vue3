# SelectableCard 一致性报告

**0.7.36 复核**　默认指示器取自主题。renderIndicator 接收选中状态、禁用状态和含 inputType、defaultIndicator 的第二个参数。返回 null 时移除指示器与间距。SelectableCardIndicatorState 跟踪鼠标和笔悬停、控件焦点及组内位置。可编辑标签支持 labelField 或 #label-field，测试覆盖焦点切换、密码、禁用与计数条。

官方来源为 @astryxdesign/core 0.7.36 的 src/SelectableCard/SelectableCard.tsx 和 SelectableCardIndicatorState.tsx。Vue 实现位于 packages/core/src/components/SelectableCard/。39 条 DOM 和首帧截图用例通过，28 项 CSS 声明检查通过。可执行的指示器回调与插槽由单测覆盖。

## 已登记偏差

1. **`onChange` → 事件**：官方 `onChange(isSelected)` 受控回调按 ADR-5 映射为
   `emit('change', isSelected)`，并额外提供 `update:isSelected`（支持 `v-model:is-selected`）。
   React 迁移写法 `:onChange` 在 Vue 中同样可用（声明 emits 后即事件监听属性）。
   载荷/调用时机与官方一致。
2. **`useClickableContainer` 组件内副本**（`selectableContainer.ts`）：共享 `composables/useClickableContainer.ts` 已落地；副本待切换（G15 代码复用债，无行为差异）。
   `isLayerSurface` 以 `data-astryx-layer-root` 近似（同 ClickableCard）。
3. **`pressOverlay.css` 独立文件**：理由同 ClickableCard（`animation-name` 不在工具声明集）。
4. 自定义指示器的 children 回调也可用默认作用域插槽提供。
5. **选中环用属性选择器而非运行时 switch**：官方 `selectedStyleForVariant(variant)` 在运行时
   选 StyleX 类；Vue 版用 `[data-selected='true'][data-variant='…']` 选择器（`data-selected`
   本就是官方反射契约），并用 `.astryx-card.astryx-selectable-card`（0,3,0/0,4,0）压过 Card 的
   `[data-variant='default']` 边框规则，不依赖样式表加载顺序。`selectedUnknown` 的
   `--selectable-card-ring-color` 杠杆逐字符保留。
6. **组内 radio 上下文**：官方 React context（`internal/selectable-card`）→ Vue
   `provide`/`inject`（`selectableCardInput.ts`，内部、不从 index 导出，保持官方公开导出集合）。
   SelectableCardGroup 向成员提供单选或多选上下文，独立卡片使用 checkbox。
7. **内部类**：`astryx-selectable-card--disabled` / `__sr-only`（归一化忽略）；稳定契约是
   `astryx-card` + `astryx-selectable-card` + `data-variant` / `data-elevation` /
   `data-selected` / `data-astryx-pressable`（逐字符一致，39 条 fixtures 验证）。
8. **`xstyle` 语义**：ADR-5 全局偏差；**`ref`**：`defineExpose({el})`。

## 未覆盖 / 后续

- **组内 radio 完整行为**：官方 Lab `SelectableCardGroup` 未移植；注入接口、radio 分支、
  只选中不取消的逻辑已实现并单测。组件提供方待 Lab 批次。
- **L5 视觉**：选中环与海拔阴影叠加、真实浏览器中的过渡曲线与触摸按压释放动画。
- **`onClickCapture` 兼容路径**：官方注释说明这是「到下一个 minor 为止」的兼容路径
  （浮层根在冒泡前停止点击）。单测用 `stopPropagation` 模拟真实 Layer；不 stopPropagation 的
  自定义浮层会出现消费方 `onClick` 双调用（捕获 + 冒泡），与官方注释场景一致。
- **AT / 键盘**：checkbox/radio 的朗读与 Space 原生切换需真实浏览器；单测覆盖处理器层
  （Space 不重复接线、Enter 额外切换、IME composing 忽略、禁用时吞键）。

## 备注（供 Lead / 工具链）

- 与 ClickableCard 同源的 `content` ⚠️ 与组件内 hook 副本策略一致，建议工具与共享 composables
  各修一处后统一迁移。
- fixtures 的 `onChange` 无法 JSON 序列化 → 受控回调由单测覆盖；fixtures 中 `isSelected`
  通过 props 直接受控（不需要父组件状态即可 SSR）。
