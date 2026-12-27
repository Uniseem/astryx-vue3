import { resolve, dirname, relative } from 'node:path'
import fs from 'node:fs'
import ts from 'typescript'
import { parse } from 'vue/compiler-sfc'
import { createHash } from 'node:crypto'

// A Vue block may import a sibling or a shared template helper. Export just
// its own dependency graph for the existing Playground virtual file system.
export function publishBlocks({ patch, read, write, overlay }) {
  const source = resolve('src'),
    path = 'src/website/components/component-detail/'
  const registry = read(path + 'liveExampleRegistry.ts'),
    eager = read(path + 'LiveExamplePreview.vue')
  const paths = Object.fromEntries(
    [...registry.matchAll(/['"]((?:examples|showcases)\/[^'" ]+)['"]: \(\) => import\(['"](.+?)['"]\)/g)].map(
      (x) => [x[1], x[2]]
    )
  )
  const names = Object.fromEntries(
    [...eager.matchAll(/import (\w+) from '(.+?.vue)'/g)].map((x) => [x[1], x[2]])
  )
  for (const [, k, v] of eager.matchAll(/'((?:examples|showcases)\/[^']+)': (\w+)/g))
    if (names[v]) paths[k] = names[v]
  const dir = 'src/website/data/example-blocks/'
  const sources = {}
  const external = new Set()
  const misses = new Set()
  function exportSource(file, id) {
    const files = Object.create(null)
    const visit = (file) => {
      const key = relative(source, file)
      if (key in files) return
      if (!/^(?:templates|website)\//.test(key) || key.split('/').includes('node_modules')) throw Error(key)
      files[key] = ''
      let body = read(file)
        .replace(/^(?:<!-- Copyright [^\n]+ -->\s*|\/\/ Copyright [^\n]+\n)/, '')
        .replace(
          /^\/\/ (?:Copyright \(c\) Meta Platforms, Inc. and affiliates\.|Adapted from Astryx CLI [^\n]+)\n/gm,
          ''
        )
      body = body.replace(
        /import (\w+) from ['"](\.[^'"\n]+?\.(?:png|jpe?g|svg|webp|avif|gif))['"];?/g,
        (_, name, p) => {
          const image = resolve(dirname(file), p)
          if (!image.startsWith(source + '/')) throw Error(p)
          const asset =
            '/assets/preview-' +
            createHash('sha256').update(fs.readFileSync(image)).digest('hex').slice(0, 16) +
            '.' +
            image.split('.').pop()
          write('public' + asset, fs.readFileSync(image))
          return 'const ' + name + " = '" + asset + "';"
        }
      )
      body = body
        .replaceAll(
          '../../../../../packages/core/src/composables/useMediaQuery',
          '@syntrofic/core/composables'
        )
        .replace(
          /(?:\.\.\/)+packages\/(theme-[a-z0-9]+)\/src\/(index\.ts|built\.js|theme\.css)/g,
          (_, pkg, sub) =>
            '@syntrofic/' + pkg + (sub === 'index.ts' ? '' : sub === 'built.js' ? '/built' : '/theme.css')
        )
      files[key] = body
      const sfc = file.endsWith('.vue') ? parse(body).descriptor : null
      const script = sfc ? [sfc.script?.content, sfc.scriptSetup?.content].join('\n') : body
      const ast = ts.createSourceFile(key, script, ts.ScriptTarget.Latest, false, ts.ScriptKind.TS)
      for (const statement of ast.statements) {
        if (!ts.isImportDeclaration(statement) && !ts.isExportDeclaration(statement)) continue
        const spec = statement.moduleSpecifier?.text
        if (!spec) continue
        if (!spec.startsWith('.')) {
          if (!spec.startsWith('@syntrofic/') && spec !== 'vue') external.add(spec)
          continue
        }
        if (/\.(?:css|png|webp|jpe?g|svg)$/.test(spec)) continue
        const target = resolve(dirname(file), spec)
        const dep = ['', '.ts', '.vue', '/index.ts', '.js']
          .map((ext) => target + ext)
          .find((x) => fs.statSync(x, { throwIfNoEntry: false })?.isFile())
        if (!dep || !dep.startsWith(source + '/')) {
          misses.add(spec)
          continue
        }
        visit(dep)
      }
    }
    visit(file)
    const entry = relative(source, file),
      text = files[entry]
    delete files[entry]
    if (Object.keys(files).length) {
      const data = JSON.stringify({ entry, files })
      const route =
        '/assets/companions-' + createHash('sha256').update(data).digest('hex').slice(0, 16) + '.json'
      write('public' + route, data)
      sources[id] = route
    }
    return text
  }
  let total = 0
  const react = []
  for (const name of fs.readdirSync(dir)) {
    const desc = JSON.parse(read(dir + name))
    if (!overlay('upstream.xml').includes('/components/' + desc.component + '<')) continue
    for (const e of desc.examples || []) {
      if (!paths[e.registryItemPath]) {
        react.push(e.registryItemPath)
        continue
      }
      e.vue = true
      e.source = exportSource(resolve(path, paths[e.registryItemPath]), e.registryItemPath)
      total++
    }
    write(dir + name, JSON.stringify(desc))
  }
  for (const [, slug, file] of read('src/website/data/portedTemplates.ts').matchAll(
    /^  '?([\w-]+)'?: portedTemplate\('[^']*', '([^']+)'/gm
  ))
    exportSource(resolve('src/templates', file), 'templates/' + slug)
  exportSource(resolve('src/website/components/themes/ThemeShowcaseStore.vue'), 'theme-demo')
  console.log(
    'Vue code',
    total,
    'React source',
    react.length,
    'multi-file entries',
    Object.keys(sources).length,
    'modules',
    [...external].slice(0, 12),
    'unresolved',
    [...misses].slice(0, 8)
  )
  if (misses.size) throw Error('Unresolved dependencies ' + [...misses].join(', '))
  if (total !== 596) throw Error(react.join(','))
  write('src/website/playground/companions.json', JSON.stringify(sources))
  patch('data/componentLibrary.ts', [
    'export interface PrerenderedExample {',
    'export interface PrerenderedExample {\n  vue?: boolean;',
  ])
  patch(
    'components/component-detail/ExampleBlock.vue',
    [
      'props.entry.source ? `https://astryx.atmeta.com',
      "props.entry.vue ? '/playground?example='+encodeURIComponent(props.entry.registryItemPath!)+ '#code='+compressCode(props.entry.source) : props.entry.source ? `https://astryx.atmeta.com",
    ],
    [
      'label="Open in React Playground"',
      ":label=\"entry.vue ? 'Open in Playground' : 'Open in React Playground'\"",
    ],
    ['language="tsx"', ":language=\"entry.vue ? 'vue' : 'tsx'\""]
  )
  patch('components/templates/templateComponents.ts', [
    /  const module = await import\('\.\.\/\.\.\/data\/templateRegistry[\s\S]+?\?\? null;/,
    '  return (await PORTED_TEMPLATES[slug]?.loadSource()) ?? null;',
  ])
  patch(
    'components/templates/TemplateSourceView.vue',
    ['language="tsx"', 'language="vue"'],
    ['page.tsx', 'Page.vue']
  )
  patch('components/templates/TemplatePreviewDialog.vue', [
    'npx @astryxdesign/cli template ${current.value.slug} ./src/app/${current.value.slug}',
    'node_modules/.bin/syntrofic template ${current.value.slug}',
  ])
  patch('playground/previewScope.ts', [
    'for (const [path, module] of Object.entries(componentModules))',
    `const builtThemes=import.meta.glob<Record<string,unknown>>('../../../../../packages/theme-*/src/built.js',{eager:true});
for(const [key,mod] of Object.entries(builtThemes))scope['@syntrofic/'+key.split('/').at(-3)+'/built']=mod;
for (const [path, module] of Object.entries(componentModules))`,
  ])
  patch('playground/vueRunner.ts', [
    "const mainPath = '__playground__/playground.vue';",
    "const mainPath = this.files.__entry || '__playground__/playground.vue';",
  ])
  patch(
    'pages/PlaygroundPage.vue',
    [
      'function postCode(value: string) {',
      `import companions from '../playground/companions.json';
let entry = initialQuery.get('example') || (templateParam ? 'templates/'+templateParam : themeParam ? 'theme-demo' : '');
const filesCache = new Map<string, Promise<Record<string,string>>>();
let sequence = 0;
async function postCode(value: string) {
  const turn=++sequence;
  const route=(companions as Record<string,string>)[entry];
  let files: Record<string,string> = {};
  if(typeof route==='string'){
    if(!filesCache.has(route)) filesCache.set(route,fetch(route).then(r=>r.json()).then(data=>({...data.files,__entry:data.entry})))
    try { files=await filesCache.get(route)! } catch { filesCache.delete(route); if(turn===sequence) markError('Could not load the example files.');return }
  }
  if(turn!==sequence)return;`,
    ],
    ["post({type: 'preview-code', code:", "post({type: 'preview-code', files, code:"],
    [
      'code.value = await template.loadSource();',
      "const next=await template.loadSource(); entry='templates/'+id; code.value=next;",
    ],
    [
      "url.searchParams.delete('template');",
      "if(entry)url.searchParams.set('example',entry);url.searchParams.delete('template');",
    ]
  )
}
