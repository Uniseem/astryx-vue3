# Astryx Vue 3 生产站

## 构建输入

按[准备说明](../README.md)核验 Vue 和 React 发行归档。仓库根目录还需有以下两份构建输入。

- .tools/upstream-0.7.36 为 [Meta Astryx 0.7.36](https://github.com/meta/astryx/tree/6a81eef5d186cb73506b4210db29448b7eade9a7) 的 Git 检出，随包附有 MIT 许可。
- .tools/sync36/ref 为已有的 @astryxdesign/cli 与 @astryxdesign/core 0.7.36 参考环境。构建时对照同一版命令行工具校验搜索排序。

在 apps/portal 中运行 `bash publish/build.sh`。默认回环端口为 4287，可以通过 PORT 更改。脚本在 apps/.tools 中复制和处理 apps/playground 源码，保留开发环境。只发布 apps/.tools/dist。目录之外的构建资料和验收记录留在本地。

## 页面和语言

- upstream.xml 保存 2026 年 12 月 27 日核对的[官方站点地图](https://astryx.atmeta.com/sitemap.xml)。479 个路径包含 478 个页面和 llms.txt。更新时同步核对源码版本、页面清单和模板数。
- prepare.mjs 从指定版本生成文档、组件、模板、博客、搜索和更新记录。product.mjs 接入 Vue 安装示例、编辑器、语言切换和组件对照。render.mjs 在 Chromium 中生成初始英文 HTML，校验正文、图片和示例数量。旧中文地址只提供跳转，不加入搜索或站点地图。
- Language.vue 和 locale.ts 处理语言选择、路由变化和异步正文。copy.zh.txt、names.mjs、editorial.mjs 和 start.mjs 维护手工校订的界面、标题、导语和接入示例。doc-headings.json 收录文档章节标题，motion.zh.json 提供动效指南的中文正文。zh 目录按页面类别存储其他译文。以英文源文为索引，缺少译文时保留原文。代码、API 字段、编辑器和部分演示数据保留原始内容。
- 组件文档有 606 张示例卡和 184 个顶部演示。777 处使用 Vue，其余 13 处由 reference-recipes.mjs 从 0.7.36 版 React 模板编译。blocks.mjs 收集 Vue 示例与配套模块，在隔离的 Playground 窗口中编译。React 示例源码链接指向原版编辑器。29 组对照嵌入对应的组件页。

## 验收和上线

- 构建报告位于 apps/.tools/inspection.json 和 apps/.tools/locale-inspection.json。locales-test.mjs 只在本机检查 478 个页面的中文加载、正文、预览与页面宽度。
- check.mjs 检查导航、搜索、锚点、属性、无障碍页签、编辑器和移动布局。templates.mjs 逐个打开 57 个模板预览。recipes-test.mjs 操作 13 个 React 演示。compare-test.mjs 检查双向状态。bilingual-test.mjs 验证双语切换、中文搜索、编辑内容保留和旧地址跳转。motion-test.mjs 在正常动效和减少动态效果两种模式下检查首屏入场、自动播放、悬停暂停、触摸滑动、主题选择、七张模板、页尾展开和动效指南。将 SITE 设为 https://astryx.anylocate.cc 可在线复测这六组检查。
- 静态站包含站点地图、RSS、博客纯文本、Storybook 索引和预览窗口。动态服务端 API 未启用。Caddy 将干净路径映射到 .html，沙盒和 Storybook 使用客户端路由。公开的 /assets/ 允许隔离窗口跨域读取。
- BeroHost-DE 的站点根目录是 /srv/astryx-vue/current。将产物上传到新版本目录并核对摘要，保留上一版带哈希的资源供已打开的页面继续使用。通过临时符号链接和 mv -T 切换版本。具体配置和回滚步骤见机器管理仓库的 服务/caddy/配置/BeroHost-DE 目录。
