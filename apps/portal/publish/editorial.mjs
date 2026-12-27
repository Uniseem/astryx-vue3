export function localizeContent(load, save, labels) {
  const templates =
    'AI 聊天对话|AI 聊天首页|分析看板|基础登录页|画布编辑器|卡片网格|居中首屏|支付表单|分步结账|经典画廊|可折叠表格|对比表格|联系表单|课程详情|数据看板|弹窗向导|文档目录|设计文档|技术文档|管理概览|文件管理器|筛选表格|表单向导|漏斗与群组分析|画廊首屏|分组表格|集成开发环境|收件箱表格|事件控制台|内嵌向导|看板|卡片登录页|分栏登录页|单点登录|消息框架|混合画廊|订单详情|页面编辑器|项目组合看板|商品详情|商品画廊|项目进度看板|可搜索表格|服务监控看板|设置对话框|设置表单|设置面板|应用导航|侧栏画廊|侧边导航|基础表格|主题展示|顶部导航|树形表格|双列表单|纵向向导|工作项详情'.split(
      '|'
    )
  const meta = load('templateRegistry').templateMetadata
  if (meta.length !== templates.length || meta[0].slug !== 'ai-chat') throw Error('Check template names')
  meta.forEach((t, i) => {
    labels[t.name] = templates[i]
    labels['Preview ' + t.name] = '预览' + templates[i]
  })
  const articles = `
Astryx 开源半年回顾|开源半年，Astryx 收获了 3.7 万颗 GitHub 星标、1460 万次 npm 下载和 86 万名网站访客。看看社区如何用它构建自己的产品。
让人和智能体一起参与大规模设计|回顾 Meta 八年来建设共享设计系统的历程，以及它如何适应人与智能体共同开发的新方式。
自动化审查如何帮助 Astryx 团队评估智能体的代码提交|团队尝试了三种 AI 审查方案。前两次失败后，他们找到了一种可行的方法，并开始用规格说明判断实现是否正确。
在 v0 中使用 Astryx|v0 新增了 Astryx 设计系统技能，构建页面时可以直接查阅指南、组件、示例和模板。
旧金山见面会回顾，设计系统还有价值吗？|11 月 12 日，我们在旧金山与社区一起讨论了如何为人和智能体构建设计系统。
相约 Meta 旧金山，共同构建设计系统|11 月 12 日，来 Meta 旧金山办公室见见 Astryx 背后的团队。
用 Astryx RichText 为表单添加富文本字段|基于 Lexical 的富文本字段现已发布稳定版。它支持标签，沿用 Astryx 主题，并可无损读写 Markdown。
Astryx v0.7.0 改进移动体验和输入控件|回顾表单、移动交互、Markdown、数据展示、命令行集成和迁移工具的更新。
Astryx v0.6.0 带来响应式主题和自适应组件|本次更新包含响应式主题规则、自适应选择器、Neutral 主题调整、六个新模板和通往 v1 的路线图。
Astryx v0.5.0 新增 30 种语言和底部面板|统一的弹层关闭机制让 Escape 键按顺序生效，核心库也加入了底部面板和多语言支持。
Astryx 支持多语言了|国际化与从右到左的布局如何落地，以及团队如何选择首批支持的语言。
谁需要 Figma 组件库？|认识 Astryx 的 Figma 组件库，了解它如何从源码生成并保持同步。
体验测试|了解 Astryx 团队如何通过实际试用做出设计决策。
Astryx 开源一个月|回顾第一个月的进展，看看团队接下来的计划。
给善于模仿的 AI 准备好示例|我们在命令行工具中提供统一入口，让编程助手可以直接查到经过验证的使用示例。
让命令行工具在幕后工作|了解 Astryx CLI 的设计思路，看看团队如何把文档放在首位。
Astryx v0.1.3 改进表格、键盘导航与无障碍体验|表格插件可以提供上下文菜单，键盘导航和辅助技术支持也得到改进。
Astryx 的工作原理|深入了解 Astryx 要解决的问题和背后的实现方式。
认识 Meta 的开源设计系统 Astryx|开源、可定制的 Astryx 将设计规范、组件和 AI 编程工具连接起来。
`
    .trim()
    .split('\n')
  const posts = load('blog').posts
  if (articles.length !== posts.length || posts[0].slug !== 'astryx-in-6-months')
    throw Error('Check blog index')
  posts.forEach((post, i) => {
    const [title, desc] = articles[i].split('|')
    labels[post.title] = title
    labels[post.description] = desc
  })
  const intros = `
authoring|编写扩展包，向 Astryx 项目添加组件、模板、主题、文档和迁移脚本，查阅各文件的字段说明。
browser-support|了解各浏览器支持的功能，以及较早版本浏览器中的显示和交互差异。
calendars|为日期控件设置日历系统，了解日期的显示、输入与存储方式。
cli-component-lookups|在命令行中查询组件、属性、使用示例和相关接口。
cli-experimental-export-pages|将多个页面及其资源导出到一个可离线打开的 HTML 文件中。
cli-experimental-icon-set-files|查看图标集文件中的字段、类型和命名规则。
cli-experimental-icon-sets|为组件库注册图标集，并在项目中按名称查询和使用图标。
cli-experimental-share-a-page|将一个页面打包成可以分享的文件，让其他人直接预览。
cli-host-entry|配置命令行工具调用宿主应用的入口。
cli-skill-places|管理项目和本机的 Astryx 指南，让编程助手找到相应的文档。
color|用于背景、文本、图标、边框和状态指示器的语义颜色变量。
elevation|用阴影表达卡片、菜单和弹出层之间的层级关系。
global|在本机配置命令行工具，以便在不同项目中查阅 Astryx 文档。
icons|查看内置图标名称、尺寸和配色，了解如何替换主题中的图标。
illustrations|为引导步骤和空状态选择合适的插图。
internationalization|配置语言、翻译文本、日历和书写方向，让控件适应不同地区。
is-my-code-good|检查项目中的组件用法、主题、交互和无障碍设置。
layout|用堆叠、网格和页面布局组件安排内容，适配不同屏幕宽度。
migration|了解跨版本的接口变化和迁移步骤。
motion|用时长和缓动曲线控制动画与过渡，并响应系统的“减少动态效果”偏好。
principles|了解 Astryx 的设计理念和组件协作方式。
shape|用圆角变量区分控件、卡片和页面容器。
spacing|使用统一的间距刻度设置内边距和元素之间的距离。
styling|通过组件属性、主题变量和局部样式控制外观。
styling-libraries|在使用其他样式库的项目中接入 Astryx。
styling-overview|了解何时使用组件属性、主题和局部样式。
theme|为应用设置主题，切换明暗模式，或在现有主题上扩展自己的样式。
tokens|按类别查看设计变量及其在当前主题下的值。
typography|选择合适的标题、正文和辅助文字样式，统一字号、字重和行高。
use-integrations|查找并使用项目已安装的扩展包。
visualization|在图表中应用主题颜色，处理分类数据、连续数据和明暗模式。
working-with-ai|在编辑器和命令行中为编程助手提供组件文档与示例。
`
  const guides = load('guides')
  for (const pair of intros.trim().split('\n')) {
    const [slug, s] = pair.split('|')
    labels[guides.find((g) => g.slug === slug).description] = s
  }
  const theme = guides.find((g) => g.slug === 'theme').sections[0].content
  const snippets = [
    `import '@syntrofic/theme-neutral/fonts.css'
import '@syntrofic/theme-neutral/theme.css'`,
    `<script setup lang="ts">
import { Theme } from '@syntrofic/core'
import { neutralTheme } from '@syntrofic/theme-neutral/built'
import Home from './Home.vue'
</script>

<template>
  <Theme :theme="neutralTheme" mode="system"><Home /></Theme>
</template>`,
    `<script setup lang="ts">
import { shallowRef } from 'vue'
import { Button, Theme } from '@syntrofic/core'
import { neutralTheme } from '@syntrofic/theme-neutral/built'
import { matchaTheme } from '@syntrofic/theme-matcha/built'
import '@syntrofic/theme-neutral/fonts.css'
import '@syntrofic/theme-neutral/theme.css'
import '@syntrofic/theme-matcha/fonts.css'
import '@syntrofic/theme-matcha/theme.css'
const active = shallowRef(neutralTheme)
</script>

<template>
  <Theme :theme="active">
    <Button label="Neutral" @click="active = neutralTheme" />
    <Button label="Matcha" @click="active = matchaTheme" />
  </Theme>
</template>`,
  ]
  snippets.forEach((code, i) => Object.assign(theme[i], { code, lang: i === 0 ? 'ts' : 'vue' }))
  theme[3].text =
    'The Vue archive includes each theme. Import the CSS and fonts for every theme your application uses.'
  labels[theme[3].text] = 'Vue 发行包已经包含各套主题。为项目用到的每套主题分别引入样式和字体。'
  save('guides', guides)
}
