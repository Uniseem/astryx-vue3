# CommentPin 一致性报告

对照 [Astryx v0.7.36 的 CommentPin](https://github.com/meta/astryx/tree/v0.7.36/packages/core/src/CommentPin)。Core 与 Lab 兼容入口共用实现。原生按钮以 `label` 提供可访问名称，头像与计数装饰从无障碍树隐藏。键盘焦点在高亮状态下仍有轮廓，强制颜色模式使用 `Highlight`。

九组 SSR 和首帧用例包括个人、群组、重复参与者、代理、计数溢出、禁用和高亮。CSS 提示来自 `groupedRail` 的等值写法，`calc(-1 * 2px)` 化简为 `-2px`。外部批注的定位与会话弹层由调用方控制，未纳入独立组件截图。
