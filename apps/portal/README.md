# Astryx Vue 3 官网

[中文](https://astryx.anylocate.cc/?lang=zh) 和 [English](https://astryx.anylocate.cc/?lang=en) 使用同一套页面。浏览器首次访问时按首选语言显示。导航栏中的语言按钮可以原地切换语言，选择保存在本机。带 lang 参数的链接优先使用指定语言。

[构建与发布说明](publish/README.md) 记录了版本、输入文件、验收命令和部署目录。站点复用 apps/playground 的 Vue 实现及上游 Astryx 0.7.36 的页面层级、示例、模板、文档和文章。Vue 接入示例使用 [v0.7.21](https://github.com/syntrofic/astryx-vue3/releases/tag/v0.7.21)。包参考、上游文章和版本历史保留原有技术背景。

## 本地准备

使用 Node.js 22 或更高版本、pnpm 11、已安装的工作区依赖和 Playwright Chromium。将 v0.7.21 发布页中的 Vue 和 React 压缩包以及 SHA256SUMS 和 REACT-SHA256SUMS 放到仓库根目录的 dist/github/v0.7.21。也可以把包含这些文件的目录作为参数传给 prepare.sh。该脚本核对摘要后将发行包解压到本目录的 .tools 中。

```sh
cd apps/portal
bash prepare.sh
bash publish/build.sh
```

整站产物位于 apps/.tools/dist。当前目录的 dist 只包含 React 对照运行页及许可文件。

## 组件对照

在 [Button](https://astryx.anylocate.cc/components/Button) 等组件页点击版本旁的双箭头，进入[同页对照](https://astryx.anylocate.cc/components/Button?tab=compare)。示例参数由 src/catalog.js 和 src/sample.js 定义。Vue 端使用工作区组件，React 端在独立窗口内加载 0.7.36 版 Core 与配套样式。两端核对消息来源和窗口，表单值双向同步，焦点、悬停和弹层状态各自独立。
