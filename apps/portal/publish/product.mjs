import fs from 'node:fs'
import { items } from '../src/catalog.js'
import { publishBlocks } from './blocks.mjs'
import { localizeContent } from './editorial.mjs'
import { setupDocs } from './start.mjs'
import names from './names.mjs'
import {prepareGuides} from './guides.mjs'
import {landing} from './landing.mjs'

export function product(ctx) {
  const { root, read, write, patch, edit, load, save, overlay } = ctx
  const target = 'src/website/'
  const labels = {
    ...JSON.parse(overlay('doc-headings.json')),
    ...names,
    ...Object.fromEntries(
      overlay('copy.zh.txt')
        .trim()
        .split('\n')
        .filter(Boolean)
        .map((line) => [line.slice(0, line.indexOf('|')), line.slice(line.indexOf('|') + 1)])
    ),
  }
  setupDocs(load, save, labels)
  localizeContent(load, save, labels)
  for (const [n, value] of Object.entries(labels)) if (!value) throw Error(n)
  write(target + 'labels.json', JSON.stringify(labels))
  for (const f of ['locale.ts', 'Language.vue']) write(target + f, overlay(f))
  fs.cpSync(root + '/apps/portal/publish/zh', target + 'zh', { recursive: true })
  const searchMap = Object.fromEntries(
    Object.entries({
      ...names,
      ...Object.fromEntries(
        load('guides')
          .map((doc) => [doc.title, labels[doc.title]])
          .filter((a) => a[1])
      ),
    }).map(([en, zh]) => [zh, en])
  )
  Object.assign(searchMap, {
    表单: 'Form',
    快速开始: 'Getting Started',
    搜索: 'Search',
    输入框: 'TextInput',
    弹窗: 'Dialog',
    对话框: 'Dialog',
    按钮: 'Button',
    下拉框: 'Selector',
    开关: 'Switch',
    主题: 'Theme',
    颜色: 'Color',
    代码对比: 'CodeDiff',
    导航: 'Navigation',
    登录: 'Login',
    仪表盘: 'Dashboard',
    消息: 'Chat',
    无障碍: 'Accessibility',
    卡片: 'Card',
    日期: 'DateInput',
    提示: 'Tooltip',
    滑块: 'Slider',
    头像: 'Avatar',
    进度: 'ProgressBar',
    表格: 'Table',
    复选框: 'CheckboxInput',
    下载: 'Getting Started',
    安装: 'Getting Started',
    模板: 'Templates',
  })
  write(target + 'queries.json', JSON.stringify(searchMap))
  patch(
    'search/cliSearch.ts',
    [
      'const trimmed = query.trim();',
      'const trimmed = (queries as Record<string,string>)[query.trim()] || query.trim();',
    ],
    ['import rawLinks from', "import queries from '../queries.json';\nimport rawLinks from"]
  )
  patch(
    'site/ComponentSideNav.vue',
    ['import tree from', "import labels from '../labels.json';\nimport tree from"],
    [
      'n.label.toLowerCase().includes(search)',
      "(n.label+' '+n.href+' '+((labels as Record<string,string>)[n.label]||'')).toLowerCase().includes(search)",
    ]
  )
  edit(
    'src/main.ts',
    [
      "import App from './App.vue';",
      "import App from './App.vue';\nimport {startLocale} from './website/locale';",
    ],
    ["createApp(App).mount('#app');", "createApp(App).mount('#app');\nstartLocale();"]
  )
  patch(
    'site/SiteShell.vue',
    [/    <template #banner>[\s\S]*?<template #topNav>/, '    <template #topNav>'],
    ['import {AppShell}', "import Language from '../Language.vue';\nimport {AppShell}"],
    ['<span class="site-top-actions">', '<span class="site-top-actions"><Language />']
  )
  patch(
    'site/SiteFooter.vue',
    [
      'Community Vue 3 port by Syntrofic. Not affiliated with Meta.',
      'Astryx by Meta Platforms, Inc. and affiliates',
    ],
    ['Vue 3 community port', 'Vue 3 by Syntrofic'],
    ['const LEGAL_LINKS = [', "const LEGAL_LINKS = [\n  {label:'License',href:'/licenses.txt'},"]
  )
  patch('pages/HomePage.vue', [
    /Currently in Beta · Built on[\s\S]*?<\/p>/,
    `Astryx Vue 3　Built with
          <a class="s-hero__meta-link" href="https://vuejs.org/" target="_blank" rel="noopener noreferrer"><span class="s-hero__meta-link-text">Vue 3.5+</span></a>
          and
          <a class="s-hero__meta-link" href="https://www.typescriptlang.org/" target="_blank" rel="noopener noreferrer"><span class="s-hero__meta-link-text">TypeScript</span></a>
        </p>`,
  ])
  patch(
    'pages/PlaygroundPage.vue',
    ['import {AppShell}', "import Language from '../Language.vue';\nimport {AppShell}"],
    ['<template #endContent>', '<template #endContent><Language />'],
    [
      '<h3 v-if="!isMobile" class="pg-title">Playground</h3>',
      '<h3 v-if="!isMobile" class="pg-title">Playground</h3><Language v-if="!isMobile" />',
    ]
  )
  // Do not replace the Vue provider on language changes. Updating its locale
  // preserves focus, open menus, preview state and the editor buffer.
  patch(
    'WebsiteApp.vue',
    [
      'import {Theme}',
      "import {lang} from './locale';\nimport zh from '@syntrofic/core/locales/zh-CN.generated.js';\nimport {InternationalizationProvider} from '@syntrofic/core';\nconst messages = {'zh-CN': zh};\nimport {Theme}",
    ],
    [
      '<Theme v-else :theme="astryxTheme" :mode="themeMode">',
      '<Theme v-else :theme="astryxTheme" :mode="themeMode">\n    <InternationalizationProvider :locale="lang" :messages="messages">',
    ],
    ['</ToastViewport>\n  </Theme>', '</ToastViewport></InternationalizationProvider>\n  </Theme>'],
    ["'application-name', 'Astryx'", "'application-name', 'Astryx Vue 3'"],
    [
      'An open source design system that is fully customizable and agent ready.',
      'Astryx Vue 3 is an open source design system for Vue with customizable themes, components and templates.',
    ]
  )
  patch(
    'pages/ThemesPage.vue',
    [
      /const command = computed\([\s\S]*?const playgroundHref/,
      `const command = computed(() => \`import { \${selected.value.name}Theme } from '@syntrofic/theme-\${selected.value.name}/built'\\nimport '@syntrofic/theme-\${selected.value.name}/fonts.css'\\nimport '@syntrofic/theme-\${selected.value.name}/theme.css'\`);
const ejectCommand = computed(() => \`<Theme :theme="\${selected.value.name}Theme" mode="system">\\n  <App />\\n</Theme>\`);
const playgroundHref`.replaceAll('\\$', '$'),
    ],
    [
      /Run these in a terminal in your project to install \{\{ displayName \}\} and add it to your app's themes\./g,
      'Import the theme and its styles in App.vue.',
    ],
    [/For a theme file you can edit, fork its source after the install:/g, 'Wrap the root view in Theme.'],
    [/:code="command" language="bash"/g, ':code="command" language="ts"'],
    [/:code="ejectCommand" language="bash"/g, ':code="ejectCommand" language="vue"']
  )
  prepareGuides(ctx)
  landing(ctx)
  const comparisons = Object.fromEntries(items.map((i) => [i.id, i.slug]))
  for (const file of ['Compare.vue', 'Preview.vue', 'catalog.js', 'sample.js', 'demo.css'])
    write(target + 'comparison/' + file, read(root + '/apps/portal/src/' + file))
  patch(
    'pages/ComponentDetailPage.vue',
    ['import {computed, ref, watch}', 'import {defineAsyncComponent,computed, ref, watch}'],
    [
      'const isReady = computed',
      `const Compare = defineAsyncComponent(()=>import('../comparison/Compare.vue'));
const comparisons:Record<string,string>=${JSON.stringify(comparisons)};
const canCompare=computed(()=>comp.value && Object.hasOwn(comparisons,comp.value.name));
const isReady = computed`,
    ],
    [
      'hasPlayground.value || hasAccessibilityTab.value',
      'hasPlayground.value || hasAccessibilityTab.value || canCompare.value',
    ],
    [
      "return ((requested === 'properties'",
      "return ((requested==='compare' && canCompare.value) || (requested === 'properties'",
    ],
    [
      '{{ pkg }}<template v-if="pkgVersion"> v{{ pkgVersion }}</template> · {{ comp.moduleName }}',
      `<button v-if="canCompare" type="button" class="ax-package" aria-label="Compare Vue and React" title="Compare Vue and React" @click="selectTab(activeTab==='compare'?'overview':'compare')">{{ pkg?.replace('@astryxdesign/','@syntrofic/') }} v0.7.21 <svg width="15" height="15" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" fill="none" aria-hidden="true"><path d="M4 7h16l-4-4M20 17H4l4 4"/></svg></button><template v-else>{{pkg?.replace('@astryxdesign/','@syntrofic/')}} v0.7.21</template><span translate="no">{{ comp.moduleName }}</span>`,
    ],
    [
      '<Tab value="overview" label="Overview" />',
      '<Tab value="overview" label="Overview" /><Tab v-if="activeTab===\'compare\'" value="compare" label="Vue / React" />',
    ],
    [
      '<AccessibilityPanel\n              v-else-if=',
      `<Compare v-else-if="activeTab==='compare'" :name="comp.name" />
            <AccessibilityPanel
              v-else-if=`,
    ],
    ['Canary · ', 'Canary '],
    [' · npm install', '　npm install']
  )
  patch('components/component-detail/OverviewContent.vue', [
    "from '${importFrom}'",
    "from '${importFrom.replace('@astryxdesign/','@syntrofic/')}'",
  ])
  patch(
    'components/templates/TemplatePreviewDialog.vue',
    ['import {Icon}', "import Language from '../../Language.vue';\nimport {Icon}"],
    [
      '</VStack>\n            <Button\n              variant="secondary"',
      '</VStack><Language />\n            <Button\n              variant="secondary"',
    ]
  )
  patch(
    'components/docs/PackageActions.vue',
    [
      /const steps = computed[\s\S]+?\n\}\);/,
      `const steps = computed(() => [
    {label: 'Link the Vue release',code: 'node vendor/astryx-vue3/link.mjs', lang:'bash'},
    isCli.value ? {label: 'List available components',code:'node_modules/.bin/syntrofic component --list',lang:'bash'} :
    {label:'Import a component',code: props.name.endsWith('richtext') ? "import { RichTextEditor } from '@syntrofic/richtext'" : "import { Button } from '@syntrofic/core/Button'",lang:'ts'},
  ]);`,
    ],
    [':label="`Install v${version}`"', 'label="Install Vue v0.7.21"'],
    [
      '<VStack :gap="3" align="start">',
      '<VStack :gap="3" align="start"><Button href="/docs/getting-started#install" label="Download the Vue release" />',
    ]
  )
  alignPages(patch)
  publishBlocks(ctx)
}

// Match the upstream component index and load the viewport rules for
// thumbnails before a visitor has opened the first template dialog.
function alignPages(patch) {
  patch('TemplateThumbnail.vue', [
    'import {Theme} from',
    "import './components/templates/templatePreviewSurface.css';\nimport {Theme} from",
  ])
  patch(
    'pages/ComponentsPage.vue',
    [
      '<Text type="display-1" class="components-title">',
      '<VStack :gap="2" h-align="center"><Text type="display-1" class="components-title">',
    ],
    [
      '<Text type="large" color="secondary" class="components-subtitle">',
      '<Text type="body" color="secondary" class="components-subtitle">',
    ],
    [
      '<HStack :gap="3" wrap="wrap" h-align="center">',
      '</VStack><HStack :gap="3" wrap="wrap" h-align="center">',
    ],
    ['<VStack :gap="8" class="components-sections">', '<VStack :gap="10" class="components-sections">'],
    [
      '<VStack v-for="group in groups" :key="group.key" :gap="4">',
      '<VStack v-for="group in groups" :key="group.key" :gap="10">',
    ],
    [
      '<div class="components-category-heading">',
      '<VStack :gap="4"><div class="components-category-heading">',
    ],
    ['</Grid>', '</Grid></VStack>'],
    [
      '<Text type="supporting">{{ item.displayName }}',
      '<Text type="supporting" color="secondary">{{ item.displayName }}',
    ],
    [/type="supporting" weight="semibold"/g, 'type="body" weight="bold"']
  )
  patch(
    'pages/PlaygroundPage.vue',
    ['<PaletteIcon :size="16" />\n              <span>Themes</span>', '<span>Themes</span>'],
    ['<Code2Icon :size="16" />\n              <span>Templates</span>', '<span>Templates</span>'],
    ['<div class="pg-toolbar-group">', '<div class="pg-toolbar-group pg-target">'],
    [
      '</button>\n          <button\n            type="button"\n            class="pg-icon-button"',
      '</button></div><div class="pg-toolbar-group pg-viewport">\n          <button\n            type="button"\n            class="pg-icon-button"',
    ],
    [
      '<div class="pg-toolbar-group">',
      '<div class="pg-toolbar-group pg-actions"><Language v-if="fullscreen" />',
    ]
  )
}
