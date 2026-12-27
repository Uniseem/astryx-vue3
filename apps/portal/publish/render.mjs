// Render with Chromium so the same Vue components, examples and code highlighter
// build both the initial HTML and the interactive version. No external content
// is requested by the renderer. Render in a clean browser for each path.
import { items } from '../src/catalog.js'
import { chromium } from 'playwright'
import fs from 'node:fs'
import { waitForExamples } from './wait-for-examples.mjs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createHash } from 'node:crypto'
const here = dirname(fileURLToPath(import.meta.url))
process.chdir(resolve(here, '../../.tools'))
const read = (x) => fs.readFileSync(x, 'utf8'),
  save = (f, x) => {
    fs.mkdirSync(dirname(f), { recursive: true })
    fs.writeFileSync(f, x)
  }
const data = (x) => JSON.parse(read('src/website/data/' + x + '.generated.json'))
const prod = 'https://astryx.anylocate.cc',
  host = process.env.SITE || 'http://127.0.0.1:4287'
const urls = (xml) => [...xml.matchAll(/<loc>([^<]+)/g)].map((m) => new URL(m[1]).pathname)
const original = urls(read(here + '/upstream.xml'))
const sitemap = read('dist/sitemap.xml'),
  routes = urls(sitemap)
if (routes.length !== original.length || original.length !== 479 || original.some((x) => !routes.includes(x)))
  throw Error('Different upstream routes')
const shell = read(fs.existsSync('dist/app.html') ? 'dist/app.html' : 'dist/index.html')
save('dist/app.html', shell)
// Keep upstream's agent entry point and distinguish the CLI for each runtime.
save('dist/llms.txt', [
  '# Astryx Vue 3',
  '',
  'Vue 3.5 and TypeScript port of the Astryx design system. The Vue release is v0.7.21.',
  'Upstream documentation and release history use Astryx 0.7.36. Use the Vue examples',
  'for .vue files, @syntrofic imports, event bindings, and slots.',
  '',
  'Installation and themes: '+prod+'/docs/getting-started',
  'Components: '+prod+'/components',
  'Templates: '+prod+'/templates',
  'Source and releases: https://github.com/syntrofic/astryx-vue3',
  '',
  'After extracting the Vue archive under vendor/, run these commands in the project root.',
  '    node vendor/astryx-vue3/link.mjs',
  '    node vendor/astryx-vue3/cli/bin/syntrofic.mjs search "confirmation dialog"',
  '    node vendor/astryx-vue3/cli/bin/syntrofic.mjs component Button --detail full',
  '',
  '## Upstream React and StyleX reference',
  '',
  read('dist/llms.txt').split('\n').slice(2).join('\n'),
].join('\n'))
const names = fs.readdirSync('dist/assets')
const browser = await chromium.launch({ args: ['--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'] })
const ctx = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  colorScheme: 'light',
  reducedMotion: 'reduce',
})
const titles = data('officialTitles'),
  index = JSON.parse(read('dist/sitemap-pages.json'))
const esc = (s) =>
  String(s).replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
const font = names.find((x) => /^figtree-vf-latin-(?!ext-).*woff2$/.test(x))
const report = [],
  failed = [],
  links = new Set()
function asset(css) {
  const f = 'assets/page-' + createHash('sha256').update(css).digest('hex').slice(0, 16) + '.css'
  if (!fs.existsSync('dist/' + f)) save('dist/' + f, css)
  return '/' + f
}
function html(path, state) {
  const canonical = prod + (path === '/docs' ? '/docs/getting-started' : path)
  const title = path.startsWith('/templates/') ? state.title : titles[path] || state.title
  const chunk = names.find(
    (x) => x.toLowerCase().startsWith(path.split('/')[1].toLowerCase() + 'page-') && x.endsWith('.js')
  )
  const preload = chunk ? '<link rel="modulepreload" href="/assets/' + chunk + '" crossorigin>' : ''
  const extra = state.css.filter((x) => !shell.includes(x))
  const css = extra.map((u) => '<link rel="stylesheet" crossorigin href="' + esc(u) + '">').join('')
  const theme = state.theme
    ? '<link rel="stylesheet" data-prerender-style href="' + asset(state.theme) + '">'
    : ''
  const meta = `<link rel="canonical" href="${esc(canonical)}"><meta name="description" content="${esc(
    state.description
  )}"><meta property="og:title" content="${esc(title)}"><meta property="og:url" content="${esc(
    canonical
  )}"><meta property="og:description" content="${esc(
    state.description
  )}"><meta property="og:image" content="${prod}/images/Astryx-Banner.png"><link rel="preload" as="font" type="font/woff2" href="/assets/${font}" crossorigin>`
  return shell
    .replace(/<meta\s+name="description"[^>]+>/, () => meta + preload)
    .replace(/<title>[^<]+<\/title>/, () => '<title>' + esc(title) + '</title>')
    .replace('</head>', () => css + theme + '</head>')
    .replace('<div id="app"></div>', () => '<div id="app">' + state.content.replaceAll(host, prod) + '</div>')
}
function emit(path, state) {
  const file = path === '/' ? 'dist/index.html' : 'dist' + path + '.html'
  save(file, html(path, state))
}
const templates = original.filter((path) => path.startsWith('/templates/'))
const pending = original.filter((path) => path != '/llms.txt' && !templates.includes(path))
let gallery
async function render(path) {
  const p = await ctx.newPage(),
    errors = []
  p.on('pageerror', (err) => errors.push(err.message.slice(0, 130)))
  p.on('response', (r) => {
    if (r.url().startsWith(host) && r.status() >= 400) errors.push(r.status() + ' ' + r.url())
  })
  try {
    await p.goto(host + path, { waitUntil: 'domcontentloaded', timeout: 45000 })
    await p.waitForFunction(
      (path) => {
        if (path === '/playground') return !!document.querySelector('iframe')
        const main = document.querySelector('main.site-main')
        if (!main || main.innerText.trim().length < 10) return false
        if (path.startsWith('/changelog')) return !!main.querySelector('.astryx-markdown, h2')
        if (path.startsWith('/components/')) return !!main.querySelector('.cd-overview-prose')
        return true
      },
      path,
      { timeout: 14000 }
    )
    await waitForExamples(p, path)
    await p.waitForTimeout(path.startsWith('/components/') ? 225 : 140)
    const state = await p.evaluate(() => {
      const main = document.querySelector('main.site-main') || document.querySelector('#app')
      const copy = document.querySelector('#app').cloneNode(true)
      copy.querySelectorAll('script,iframe,object,embed,style,link,template').forEach((n) => n.remove())
      // Start motion-enabled first paints at the same pose as the mounting Vue tree.
      copy.querySelector('.s-hero__floating-cards')?.setAttribute('data-entering', 'waiting')
      const walker = document.createTreeWalker(copy, NodeFilter.SHOW_COMMENT),
        comments = []
      while (walker.nextNode()) comments.push(walker.currentNode)
      comments.forEach((n) => n.remove())
      const text = main.innerText.trim()
      const css = Array.from(document.querySelectorAll('link[rel="stylesheet"]'), (x) => new URL(x.href))
        .filter((u) => u.origin === location.origin && u.pathname.startsWith('/assets/'))
        .map((u) => u.pathname)
      return {
        text: text.slice(0, 98),
        size: text.length,
        content: copy.innerHTML,
        css,
        theme: [
          ...document.head.querySelectorAll(
            'style[data-astryx-theme],style[data-astryx-theme-prose],style[data-astryx-highlight-styles]'
          ),
        ]
          .map((x) => x.textContent)
          .join('\n'),
        title: document.title,
        description: document.querySelector('meta[name="description"]')?.content || '',
        links: Array.from(main.querySelectorAll('a[href^="/"]'), (x) => x.getAttribute('href')).filter(
          (x) => x.length < 200
        ),
        width: document.body.scrollWidth,
        err: !!document.querySelector('.site-main--not-found,.cd-not-found') || /^404\b/.test(text),
        examples: main.querySelectorAll('.cd-example-card').length,
        images: [...main.querySelectorAll('img[src^="/"]')].map((x) => x.getAttribute('src')),
      }
    })
    if (state.err || !state.description || errors.length)
      throw Error(JSON.stringify([state.text, errors]).slice(0, 320))
    const examples = 'src/website/data/example-blocks/' + path.slice('/components/'.length) + '.json'
    if (
      path.startsWith('/components/') &&
      fs.existsSync(examples) &&
      JSON.parse(read(examples)).examples.length !== state.examples
    )
      throw Error('Example count mismatch')
    if (path === '/playground' || state.content.length > 4400000) {
      const items = index
        .filter((x) => x.path.startsWith(path + '/'))
        .map((x) => '<li><a href="' + esc(x.path) + '">' + esc(x.title) + '</a></li>')
        .join('')
      state.content =
        '<main><h1>' +
        esc(state.title) +
        '</h1><p>' +
        esc(state.description) +
        '</p><ul>' +
        items +
        '</ul></main>'
    }
    if (path === '/templates') gallery = state
    emit(path, state)
    for (const l of state.links) links.add(l)
    report.push({
      path,
      title: state.title,
      text: state.text,
      chars: state.size,
      examples: state.examples,
      width: state.width,
      missingImages: state.images.filter((x) => !fs.existsSync('dist' + x.split('?')[0])),
    })
    if (report.length % 25 === 0) console.log(report.length, 'rendered', path)
  } catch (e) {
    failed.push(path)
    console.error(path, e.message.slice(0, 350))
  } finally {
    await p.close()
  }
}
await Promise.all(
  Array.from({ length: 5 }, async () => {
    while (pending.length) await render(pending.shift())
  })
)
await browser.close()
save('inspection.json', JSON.stringify({ failed, report, links: [...links].sort() }, null, 2))
if (failed.length) throw Error(failed.length + ' failed render checks')
for (const path of templates) {
  const name = index.find((x) => x.path === path)?.title || path
  const desc = data('templateRegistry').templateMetadata.find((t) => t.slug === path.slice(11)).description
  emit(path, {
    ...gallery,
    title: name + ' | Astryx Vue 3',
    description: desc,
    content:
      '<main><h1>' +
      esc(name) +
      '</h1><p>' +
      esc(desc) +
      '</p><p><a href="/templates?preview=' +
      path.slice(11) +
      '">Open preview</a></p></main>',
  })
}
const redirects = data('docRedirects')
for (const [key, url] of Object.entries(redirects)) {
  if (!/^\/docs\/[\w-]+(?:#.*)?$/.test(url)) throw Error(url)
  if (!original.includes('/docs/' + key)) save('dist/docs/' + key + '.html', shell)
}
for (const path of Object.keys(titles)) if (!routes.includes(path)) save('dist' + path + '.html', shell)
for (const path of ['/docs/charts', '/docs/lab', '/docs/vega', '/sandbox', '/theme-preview'])
  save('dist' + path + '.html', shell)
for (const id of ['neutral', 'chocolate', 'stone', 'butter', 'matcha', 'y2k', 'gothic'])
  save('dist/themes/' + id + '.html', shell)
save('dist/404.html', shell.replace('</head>', '<meta name="robots" content="noindex"></head>'))
for (const name of fs.readdirSync('../portal/dist')) {
  if (['index.html', '404.html', 'sitemap.xml', 'robots.txt'].includes(name)) continue
  fs.cpSync('../portal/dist/' + name, 'dist/' + name, { recursive: true })
}
for (const path of [
  '/components',
  '/themes',
  '/blog',
  '/docs',
  '/templates',
  '/community',
  '/changelog',
  '/playground',
])
  save('dist' + path + '/index.html', read('dist' + path + '.html'))
// Old bookmarks resolve to the canonical Vue site. These files contain
// redirects only and are deliberately excluded from the sitemap and search.
function redirect(path, to) {
  const html =
    '<html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex"><meta http-equiv="refresh" content="0;url=' +
    esc(to) +
    '"><link rel="canonical" href="' +
    prod +
    esc(to.split('?')[0]) +
    '"><title>Astryx Vue 3</title></head><body><a href="' +
    esc(to) +
    '">Astryx Vue 3</a></body></html>'
  save('dist' + path + 'index.html', html)
}
redirect('/zh/', '/?lang=zh')
for (const key of ['components', 'themes']) redirect('/zh/' + key + '/', '/' + key + '?lang=zh')
for (const [key, slug] of Object.entries({
  '': 'getting-started',
  forms: 'layout',
  styles: 'styling',
  migration: 'migration',
  cli: 'cli',
  versions: 'getting-started#upgrade',
}))
  redirect('/guide/' + (key ? key + '/' : ''), '/docs/' + slug)
for (const it of items) {
  redirect('/components/' + it.slug + '/', '/components/' + it.id)
  redirect('/compare/' + it.slug + '/', '/components/' + it.id + '?tab=compare')
}
redirect('/compare/', '/components/Button?tab=compare')
for (const id of ['neutral', 'chocolate', 'stone', 'butter', 'matcha', 'y2k', 'gothic'])
  redirect('/themes/' + id + '/', '/themes?theme=' + id)
console.log({
  rendered: report.length,
  templates: templates.length,
  examples: report.reduce((v, x) => v + x.examples, 0),
  officialRoutes: routes.length,
  links: links.size,
  failures: failed.length,
})
