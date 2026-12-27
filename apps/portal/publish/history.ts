// Public routes, including development #/ links shared before publication.
function readPath(): string {
  if (typeof window === 'undefined') return '/'
  const { hash, search, pathname } = window.location
  if (/^#\/(?!\/)/.test(hash)) return hash.slice(1)
  const manager = new URLSearchParams(search).get('path')
  if (/\/iframe\.html$/.test(pathname) || (manager && /^\/(story|docs)\/[a-z0-9-]+$/.test(manager))) {
    return '/storybook/link' + search + hash
  }
  return (pathname.replace(/\/index\.html$/, '').replace(/\/+$/, '') || '/') + search + hash
}
function resolveRedirect(value: string) {
  const redirect = templatesSlugRedirect(value) ?? themesSlugRedirect(value) ?? docsRootRedirect(value)
  if (!redirect) return value
  const locale = new URL(value, 'https://astryx.anylocate.cc').searchParams.get('lang')
  if (!locale || !['zh', 'zh-CN', 'en'].includes(locale)) return redirect
  return redirect + (redirect.includes('?') ? '&' : '?') + 'lang=' + locale
}
function readLocation() {
  const pathname = readPath()
  const resolved = resolveRedirect(pathname)
  if (typeof window !== 'undefined' && (resolved !== pathname || location.hash.startsWith('#/'))) {
    const target = new URL(resolved, location.origin)
    if (target.origin === location.origin) history.replaceState(history.state, '', target)
  }
  return resolved
}
export const currentPath = ref(readLocation())
const repeatedNavigation = ref(0)
function syncLocation() {
  currentPath.value = readLocation()
  window.dispatchEvent(new Event('site-navigate'))
}
export function navigate(path: string, { replace = false } = {}): void {
  if (typeof window === 'undefined') return
  const target = new URL(resolveRedirect(path.replace(/^#\//, '/')), location.href)
  if (target.origin !== location.origin) return
  if (target.href === location.href) repeatedNavigation.value++
  else if (replace) history.replaceState(history.state, '', target)
  else history.pushState(null, '', target)
  syncLocation()
}
if (typeof window !== 'undefined') {
  window.addEventListener('popstate', syncLocation)
  window.addEventListener('hashchange', syncLocation)
  // Upgrade authored links too, including lazy examples and Markdown. Native
  // open-in-new-tab, copy link, and the context menu see the public URL.
  const upgrade = (node: Element) => {
    const href = node.getAttribute('href')
    if (
      href &&
      /^\/(admin|analytics|articles|dashboard|documents|help|products|projects|settings|team)(?:\/|$)/.test(
        href
      ) &&
      node.closest('.cd-overview-prose')
    ) {
      node.setAttribute('data-sample-destination', href)
      node.setAttribute('href', location.pathname + location.search + location.hash)
      return
    }
    if (href && /^#\/(?!\/)/.test(href)) node.setAttribute('href', href.slice(1))
  }
  new MutationObserver((records) => {
    for (const record of records) {
      if (record.type === 'attributes') upgrade(record.target as Element)
      else
        record.addedNodes.forEach((node) => {
          if (!(node instanceof Element)) return
          if (node.localName === 'a') upgrade(node)
          if (node.childElementCount) node.querySelectorAll('a[href^="#/"],a[href^="/"]').forEach(upgrade)
        })
    }
  }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['href'] })
  document.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button || e.ctrlKey || e.altKey || e.shiftKey || e.metaKey) return
    const a = e.target instanceof Element ? e.target.closest<HTMLAnchorElement>('a[href]') : null
    if (
      !a ||
      a.hasAttribute('download') ||
      (a.target && a.target !== '_self') ||
      a.origin !== location.origin
    )
      return
    const href = a.getAttribute('href')!.replace(/^#\//, '/')
    if (
      !/^\/(?:$|(?:docs|blog|community|themes|templates|components|playground|changelog|sandbox|storybook|theme-preview)(?:[/?#]|$))/.test(
        href
      )
    )
      return
    if (/\.(?:txt|json|xml|html|png|webp|svg|jpg|pdf)(?:$|[?#])|^\/playground\/preview/.test(href)) return
    e.preventDefault()
    navigate(href)
  })
}
