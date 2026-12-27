import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import fs from 'node:fs'

// A handful of upstream examples have no SFC in the Vue block registry.
// Compile the local MIT-licensed sources as a lazy island. No remote JS,
// markup evaluation or iframe resizing needed.
const files = {
  'examples/use-collapsible/side-panel-trigger': 'Collapsible/CollapsibleSidePanelTrigger',
  'examples/command-palette/ask': 'CommandPalette/CommandPaletteAsk',
  'examples/command-palette/drill-in': 'CommandPalette/CommandPaletteDrillIn',
  'examples/command-palette/filter-chips': 'CommandPalette/CommandPaletteFilterChips',
  'showcases/comment-pin/avatar-first-annotations': 'CommentPin/CommentPinShowcase',
  'examples/comment-pin/host-owned-placement': 'CommentPin/CommentPinInMargin',
  'showcases/list-input/tag-options': 'ListInput/ListInputShowcase',
  'examples/list-input/mailing-list': 'ListInput/ListInputMailingList',
  'examples/list-input/budget-allocation': 'ListInput/ListInputBudgetAllocation',
  'examples/list-input/family-member-declaration': 'ListInput/ListInputFamilyMembers',
  'showcases/selectable-card-group/plan-picker': 'SelectableCardGroup/SelectableCardGroupShowcase',
  'examples/selectable-card-group/shipping-speed': 'SelectableCardGroup/SelectableCardGroupShippingSpeed',
  'examples/use-indicator-focus-ring/custom-checkbox-ring': 'Hooks/useIndicatorFocusRingHookUsage',
}
export function addRecipes({ root, upstream, patch, write, read, overlay }) {
  const ref = resolve(root, '.tools/sync36/ref/node_modules')
  const req = createRequire(resolve(ref, 'astryx-site.cjs'))
  const babel = req('@babel/core')
  const stylex = req('@stylexjs/babel-plugin')
  const dest = 'src/website/published/'
  const imports = [],
    pairs = [],
    rules = []
  for (const [path, name] of Object.entries(files)) {
    const filename = resolve(upstream, 'packages/cli/assets/templates/blocks/components', name + '.tsx')
    const id = 'Block' + imports.length
    const compiled = babel.transformFileSync(filename, {
      configFile: false,
      babelrc: false,
      presets: [[req.resolve('@babel/preset-typescript'), { allExtensions: true, isTSX: true }]],
      plugins: [
        [stylex, { dev: false, runtimeInjection: false }],
        [req.resolve('@babel/plugin-transform-react-jsx'), { runtime: 'automatic' }],
      ],
    })
    rules.push(...(compiled.metadata.stylex || []))
    write(dest + id + '.js', compiled.code.replaceAll('@astryxdesign/template-icons', './icons.js'))
    imports.push(`import ${id} from './${id}.js'`)
    pairs.push(JSON.stringify(path) + ':' + id)
  }
  // The upstream template icon namespace is an abstract adapter. Resolve it
  // through the Lucide runtime already used by the neutral theme.
  write(
    dest + 'icons.js',
    "export {Sparkles as SparklesIcon, Eye as EyeIcon, UserPlus as UserAddIcon} from 'lucide-react'"
  )
  write(dest + 'registry.js', imports.join('\n') + '\nexport const recipes={' + pairs.join(',') + '}')
  const core = read(resolve(ref, '@astryxdesign/core/dist/astryx.css'))
  // Only declare fresh defaults in the examples. Retain the generated
  // utility classes outside the wrapper for popovers rendered in portals.
  write(
    dest + 'examples.css',
    core.replaceAll(':root, .x', '[data-official-example], .x') + '\n' + stylex.processStylexRules(rules)
  )
  write(dest + 'ReferenceMount.vue', overlay('ReferenceMount.vue'))
  fs.symlinkSync(ref, dest + 'node_modules')
  const name = 'components/component-detail/LiveExamplePreview.vue'
  patch(
    name,
    ['import {computed, shallowRef', 'import {defineAsyncComponent, computed, shallowRef'],
    [
      'const revokeLoading =',
      `const references = new Set<string>(${JSON.stringify(Object.keys(files))});
const ReferenceMount = defineAsyncComponent(() => import('../../published/ReferenceMount.vue'));
const revokeLoading =`,
    ],
    [
      '<template>\n  <AlertDialog\n    v-if=',
      `<template>
  <ReferenceMount v-if="registryItemPath && references.has(registryItemPath)" :path="registryItemPath" :key="registryItemPath" />
  <AlertDialog
    v-else-if=`,
    ]
  )
  const html = 'src/website/data/example-blocks/'
  const live =
    read('src/website/components/component-detail/liveExampleRegistry.ts') + read('src/website/' + name)
  for (const file of fs.readdirSync(html)) {
    const spec = JSON.parse(read(html + file))
    const title = '/components/' + spec.component + '<'
    if (!overlay('upstream.xml').includes(title)) continue
    for (const example of [spec.showcase, ...spec.examples])
      if (example && (!example.registryItemPath || !live.includes(example.registryItemPath)))
        throw Error('Unregistered example in ' + file)
  }
}
