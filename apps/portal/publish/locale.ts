import { ref } from 'vue'

const key = 'astryx-vue-language'
const readLanguage = () => {
  const arg = new URLSearchParams(location.search).get('lang')
  if (arg === 'zh' || arg === 'zh-CN' || arg === 'en') return arg === 'en' ? 'en' : 'zh-CN'
  try {
    const saved = localStorage.getItem(key)
    if (saved === 'en' || saved === 'zh-CN') return saved
  } catch {}
  return /^zh\b/i.test(navigator.language) ? 'zh-CN' : 'en'
}
export const lang = ref<'zh-CN' | 'en'>(readLanguage())
const translations: Record<string, string> = Object.create(null)
const sources = import.meta.glob<Record<string, string>>('./zh/*.json', { import: 'default' })
const cache = new Map<string, Promise<void>>()
function load(area: string) {
  if (!cache.has(area)) {
    const loader = sources['./zh/' + area + '.json']
    if (!loader) return Promise.resolve()
    cache.set(
      area,
      loader()
        .then((data) => {
          Object.assign(translations, data)
        })
        .catch(() => {
          cache.delete(area)
        })
    )
  }
  return cache.get(area)
}

// The docs renderer mixes Vue VNodes, Markdown HTML, generated tables and
// embedded previews. Keep locale state on the original text leaves. Never
// reconstruct markup, run translated HTML or remount the live controls.
const originals = new WeakMap<Node, Map<string, { source: string; rendered: string }>>()
const props = ['aria-label', 'placeholder', 'title', 'alt']
const skip =
  'pre,code,kbd,samp,textarea,svg,script,style,noscript,template,[translate="no"],[contenteditable],.monaco-editor,.monaco-hover,.astryx-code-block,.astryx-code,.astryx-inline-code,.ax-compare .demo-area,.docs-color-value,.blog-byline__author,.cd-preview-stage,.tpl-preview-viewport,.astryx-text[data-type="code"],.astryx-text[data-type="code-block"]'
let labels: Record<string, string> = {}
const lookup = (input: string) => {
  const text = input.trim().replace(/\s+/g, ' ')
  if (!/[a-zA-Z]/.test(text) || text.length > 6000) return input
  if (
    /^(?:\s*@(?:astryxdesign|syntrofic)\/|#[A-Fa-f\d]{3,8}\b|--|\d+:\d+|var\(|(?:[\w-]+\.)?\w+\.(?:[tj]sx?|vue|css|json|md)$|[\w.\-+]+@\S+$|(?:npx|npm|pnpm|yarn|node|curl|git) )/.test(
      text
    )
  )
    return input
  if (/^[\w]+[A-Z]\w+$/.test(text) && !Object.hasOwn(labels, text)) return input
  let tr: string | undefined = Object.hasOwn(labels, text) ? labels[text] : translations[text]
  if (!Object.hasOwn(labels, text)) {
    if (/^(?:\d+ min read|[A-Z][a-z]{2} \d+, 20\d\d|Page \d+)$/.test(text)) tr = undefined
    if (tr && /--[a-z]+-[\w-]+|\b[a-z]+[A-Z][a-zA-Z]+\b|@(?:astryxdesign|syntrofic)\//.test(text)) {
      const keys =
        text.match(/--[a-z]+-[\w-]+|\b[a-z]+[A-Z][a-zA-Z]+\b|@(?:astryxdesign|syntrofic)\/[\w/-]+/g) || []
      if (keys.some((k) => !tr!.includes(k))) return input
    }
  }
  if (!tr) {
    if (/^\d+ min read$/.test(text)) tr = '阅读约 ' + text.split(' ')[0] + ' 分钟'
    else if (/^Page \d+$/.test(text)) tr = '第 ' + text.slice(5) + ' 页'
    else if (/^Copy link to /.test(text)) tr = '复制本节链接'
    else if (/^[A-Z][a-z]{2} \d+, 20\d\d$/.test(text))
      tr = new Date(text).toLocaleDateString('zh-CN', { dateStyle: 'long' })
  }
  return tr ? input.replace(/\S[\s\S]*\S|\S/, () => tr) : input
}
function localize(node: Node, attr = '') {
  const before = attr ? (node as Element).getAttribute(attr) : node.nodeValue
  if (!before) return
  let record = originals.get(node)
  const last = record?.get(attr)
  const source = last && last.rendered === before ? last.source : before
  const rendered = lang.value === 'en' ? source : lookup(source)
  if (rendered === before) return
  if (!record) originals.set(node, (record = new Map()))
  record.set(attr, { source, rendered })
  if (attr) (node as Element).setAttribute(attr, rendered)
  else node.nodeValue = rendered
}
function visit(node: Node) {
  if (node.nodeType === Node.TEXT_NODE) {
    localize(node)
    return
  }
  if (!(node instanceof HTMLElement) || node.matches(skip)) return
  for (const attr of props) if (node.hasAttribute(attr)) localize(node, attr)
  for (let child = node.firstChild; child; child = child.nextSibling) visit(child)
}
const observer = new MutationObserver((records) => {
  if (lang.value === 'en') return
  for (const r of records) {
    if (!r.target.isConnected) continue
    const parent = r.target instanceof Element ? r.target : r.target.parentElement
    if (!parent || parent.closest(skip)) continue
    if (r.type === 'attributes') localize(r.target, r.attributeName!)
    else if (r.type === 'characterData') localize(r.target)
    else for (const node of r.addedNodes) if (node.isConnected) visit(node)
  }
})
function watch() {
  observer.observe(document.body, {
    childList: true,
    subtree: true,
    characterData: true,
    attributes: true,
    attributeFilter: props,
  })
}
let latest = 0
async function apply() {
  const turn = ++latest
  const zone = location.pathname.split('/')[1] || 'home'
  if (lang.value !== 'en') {
    const [ui] = await Promise.all([import('./labels.json'), load('shared'), load(zone)])
    labels = ui.default
  }
  if (turn !== latest) return
  observer.disconnect()
  document.documentElement.lang = lang.value
  if (lang.value !== 'en' || document.documentElement.dataset.siteLocale === 'zh-CN') visit(document.body)
  if (lang.value !== 'en') watch()
  const title = document.querySelector('title')?.firstChild
  if (title) {
    const t = title.nodeValue || ''
    const [name, suffix] = t.split(' | ')
    if (suffix && name) {
      const localized = lookup(name)
      if (localized !== name) labels[t] = localized + ' | ' + suffix
    }
    localize(title)
  }
  document.documentElement.dataset.siteLocale = lang.value
}
function remember() {
  try {
    localStorage.setItem(key, lang.value)
  } catch {}
}
export function toggleLanguage() {
  lang.value = lang.value === 'en' ? 'zh-CN' : 'en'
  remember()
  const url = new URL(location.href)
  if (url.searchParams.has('lang')) {
    url.searchParams.set('lang', lang.value === 'en' ? 'en' : 'zh')
    history.replaceState(history.state, '', url)
  }
  void apply()
}
export function startLocale() {
  if (new URLSearchParams(location.search).has('lang')) remember()
  window.addEventListener('site-navigate', () => {
    const previous = lang.value
    if (new URLSearchParams(location.search).has('lang')) {
      lang.value = readLanguage()
      remember()
    }
    if (previous !== lang.value || lang.value !== 'en') void apply()
  })
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) {
      lang.value = readLanguage()
      void apply()
    }
  })
  void apply()
}
