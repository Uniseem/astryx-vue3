# SelectableCardGroup 一致性报告

官方来源为 @astryxdesign/core 0.7.36 的 src/SelectableCardGroup/SelectableCardGroup.tsx。Vue 实现位于 packages/core/src/components/SelectableCardGroup/。

组根节点反映禁用状态，向成员提供组内位置和选择状态。单选、允许取消的单选和多选分别使用原生单选按钮和复选框，已禁用成员不提交。自定义指示器的位置依据同名成员的 DOM 顺序计算，隐藏表单值不参与排序。

七条 DOM 和首帧截图用例覆盖三种模式、空值、表单、禁用和竖向布局，两项 CSS 检查通过。单测另外验证成员调序后的位置和单选键盘焦点。自定义渲染函数由单测覆盖，未放入 JSON 用例。
