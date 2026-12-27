// Preserve the original section order, anchors, typography and copy controls.
// Only the renderer-specific steps differ from the upstream quick start.
export function setupDocs(load, save, labels) {
  const guides = load('guides'),
    guide = guides.find((g) => g.slug === 'getting-started')
  const cli = 'node vendor/astryx-vue3/cli/bin/syntrofic.mjs'
  const prose = (text, zh) => {
    labels[text] = zh
    return { type: 'prose', text }
  }
  const code = (lang, code, label) => ({ type: 'code', lang, code, label })
  const sh = (s) => code('bash', s)
  function set(anchor, en, zh, ...blocks) {
    const section = guide.sections.find((s) => s.anchor === anchor)
    if (!section) throw Error('Upstream section changed ' + anchor)
    labels[en] = zh
    section.title = en
    section.content = blocks
  }
  const archive = `tag=v0.7.21
base="https://github.com/syntrofic/astryx-vue3/releases/download/$tag"
file="astryx-vue3-$tag.tar.gz"
curl -fL "$base/$file" -o "$file"
curl -fL "$base/SHA256SUMS" -o SHA256SUMS
shasum -a 256 -c SHA256SUMS && mkdir -p vendor && tar -xzf "$file" -C vendor`
  guide.description = 'Add Astryx to your Vue 3 project and start building.'
  labels[guide.description] = '在 Vue 3 项目中接入 Astryx，开始构建第一个界面。'
  set(
    'quick-start-with-ai',
    'Quick Start with AI',
    '用 AI 快速开始',
    prose(
      'Paste this into your AI coding tool and let it handle the setup.',
      '把下面的指令粘贴到编程助手中，完成项目配置。'
    ),
    code(
      'text',
      'Set up Astryx Vue 3 v0.7.21 in this Vue 3.5 project. Download astryx-vue3-v0.7.21.tar.gz and SHA256SUMS from github.com/syntrofic/astryx-vue3/releases, verify the archive and extract it into vendor/. Run node vendor/astryx-vue3/link.mjs, then node vendor/astryx-vue3/cli/bin/syntrofic.mjs init.',
      'Set up the design system'
    ),
    prose(
      'Then give it a look. Choose a theme and add a button to try it.',
      '接下来，选一套主题并添加一个按钮，看看实际效果。'
    ),
    code(
      'text',
      'Import the reset and styles from @syntrofic/core and the fonts and CSS from @syntrofic/theme-neutral. Wrap the Vue app in Theme with neutralTheme and mode="system". Render a primary Button with a reactive click count.',
      'Give it a look'
    )
  )
  Object.assign(labels, { 'Set up the design system': '配置设计系统', 'Give it a look': '试用主题' })
  set(
    'install',
    'Install',
    '安装',
    prose(
      'Use Node.js 22 or later and Vue 3.5. Run these commands from the folder containing your package.json.',
      '准备 Node.js 22 或更高版本和 Vue 3.5，在包含 package.json 的项目根目录执行以下命令。'
    ),
    prose(
      'Download the Vue archive and its checksum from GitHub Releases. Extract into an empty vendor/astryx-vue3 directory.',
      '从 GitHub Releases 下载 Vue 发行包及其校验文件，将发行包解压到空的 vendor/astryx-vue3 目录。'
    ),
    sh(archive),
    prose(
      'Link the bundled modules into your project. This keeps the Vue runtime you already use.',
      '将发行包中的模块链接到当前项目，复用项目已有的 Vue 运行时。'
    ),
    sh('node vendor/astryx-vue3/link.mjs')
  )
  set(
    'upgrade',
    'Upgrade',
    '升级',
    prose(
      'Verify the new archive in a separate directory. Replace the entire vendor/astryx-vue3 directory, then relink and check the installation.',
      '在独立目录校验新版归档，整体替换 vendor/astryx-vue3 目录，再重新链接并检查安装。'
    ),
    sh('node vendor/astryx-vue3/link.mjs\n' + cli + ' doctor'),
    prose(
      'Run the link command again whenever you recreate node_modules.',
      '每次重建 node_modules 后，都要重新执行链接命令。'
    )
  )
  set(
    'install-once-use-everywhere',
    'Install once, use everywhere',
    '一次接入，在整个项目中使用',
    prose(
      'The same archive contains Core, seven themes, the CLI and extension modules. For existing @astryxdesign imports in a Vue project, enable the additional aliases.',
      '同一发行包包含核心库、七套主题、命令行工具和扩展模块。如果 Vue 项目使用 @astryxdesign 导入路径，可以同时启用别名。'
    ),
    sh('node vendor/astryx-vue3/link.mjs --astryx'),
    prose(
      'Both sets of imports now resolve to the same Vue modules.',
      '两个命名空间都会指向同一份 Vue 模块。'
    )
  )
  set(
    'add-base-css-and-a-theme',
    'Add base CSS and a theme',
    '引入基础样式和主题',
    prose(
      'Load the base styles once in main.ts. Import the font before the theme stylesheet.',
      '在 main.ts 中引入一次基础样式。先加载字体，再加载主题样式。'
    ),
    code(
      'ts',
      `import '@syntrofic/core/reset.css'
import '@syntrofic/core/styles.css'
import '@syntrofic/theme-neutral/fonts.css'
import '@syntrofic/theme-neutral/theme.css'`
    ),
    prose(
      'Wrap your root view in App.vue. System mode follows the device appearance.',
      '在 App.vue 的根视图外包裹 Theme。system 模式跟随系统外观。'
    ),
    code(
      'vue',
      `<script setup lang="ts">
import { Theme } from '@syntrofic/core'
import { neutralTheme } from '@syntrofic/theme-neutral/built'
import Welcome from './Welcome.vue'
</script>

<template>
  <Theme :theme="neutralTheme" mode="system">
    <Welcome />
  </Theme>
</template>`
    ),
    prose('To lock the appearance, set mode to light or dark.', '将 mode 设为 light 或 dark 可以固定外观。')
  )
  set(
    'add-your-first-component',
    'Add your first component',
    '添加第一个组件',
    prose(
      'Create Welcome.vue beside App.vue. Each click updates the label through a Vue ref.',
      '在 App.vue 旁创建 Welcome.vue。每次点击按钮，Vue 都会根据 ref 的当前值更新标签。'
    ),
    code(
      'vue',
      `<script setup lang="ts">
import { ref } from 'vue'
import { Button } from '@syntrofic/core/Button'
const count = ref(0)
</script>

<template>
  <Button :label="'Count ' + count" variant="primary" @click="count++" />
</template>`
    )
  )
  set(
    'customize-with-stylex',
    'Customize with CSS',
    '自定义 CSS 样式',
    prose(
      'Use the theme variables in a scoped style block. The spacing follows the active theme.',
      '在组件的局部样式中使用主题变量，让间距随当前主题变化。'
    ),
    code(
      'css',
      `.actions {
  display: flex;
  gap: var(--spacing-3);
  padding: var(--spacing-4);
  color: var(--color-text-primary);
}`
    )
  )
  set(
    'example-apps',
    'Example Apps',
    '示例应用',
    prose(
      'Open the bundled browser example with a local HTTP server.',
      '启动本地 HTTP 服务，打开发行包内的浏览器示例。'
    ),
    sh('cd vendor/astryx-vue3\npython3 -m http.server 8080 --bind 127.0.0.1'),
    prose(
      'Visit http://127.0.0.1:8080/browser.html and click the button to see the counter change.',
      '打开 http://127.0.0.1:8080/browser.html，点击按钮观察计数变化。'
    )
  )
  set(
    'explore-the-cli',
    'Explore the CLI',
    '探索命令行工具',
    prose(
      'Look up a component, its events and its slots from the project root.',
      '在项目根目录查询组件的属性、事件和插槽。'
    ),
    sh(cli + ' component Button --detail full'),
    prose('Search by purpose or open the source of a page template.', '按用途搜索，或查看页面模板源码。'),
    sh(cli + ' search "confirmation dialog"\n' + cli + ' template login-card')
  )
  save('guides', guides)
}
