# TransferList 一致性报告

对照 [Astryx v0.7.36 的 TransferList](https://github.com/meta/astryx/tree/v0.7.36/packages/core/src/TransferList)。Core 与 Lab 兼容入口都提供 `TransferList` 和 `TransferListSelector`。受控值是选项键数组，选择、移除和排序通过事件传回父组件。`option` 插槽接收选项和所在列表。

主组件九组、选择器七组用例通过 DOM 与首帧对照。CSS 检查中的动态宽度通过 `--astryx-transfer-list-width` 写入，弹层的最大尺寸再按官方 `contentCap` 限制在安全区和软键盘之外。折叠屏安全区和实体键盘操作仍需设备验收。
