# NavHeadingMenuItem 一致性报告

## Astryx 0.7.36

4 个静态样例的 DOM 及逐像素对比通过。带提示的状态点位于菜单项内部时不额外进入 Tab 顺序。

## 早期移植记录

- 官方来源为 `@astryxdesign/core@0.7.17` 的 `src/NavMenu/NavHeadingMenuItem.tsx`。
- Vue 条目按宿主尺寸使用对应 padding，通过共享 Link 选择器渲染链接，并用 Text 渲染单行文案与辅助描述。条目支持自定义图标、标签、描述和 CSS 覆盖。
- 禁用后移除链接目的地并保留可程序化聚焦的菜单项。链接启用状态导致元素类型替换时使用共享焦点交接；指针选中由菜单 press 控制，链接本身不启用拖动。
