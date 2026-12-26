# NavItem 一致性报告

源文件是 Astryx Core 0.7.36 的 `src/NavItem/navItemStyles.stylex.ts`。Vue 在 `packages/core/src/components/NavItem/` 导出共享类名和样式。常规项使用正常字重，选中项与 TopNav 抽屉、SideNav 行统一使用半粗字重。

CSS 审计没有缺失声明。NavItem 只导出样式和尺寸类型，DOM 与截图通过相应的导航项验证。强制配色下的系统高亮尚未在实体设备单独比对。
