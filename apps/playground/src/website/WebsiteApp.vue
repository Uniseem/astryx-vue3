<script setup lang="ts">
/**
 * 官网根组件：主题（官方 astryx 品牌主题）+ Toast 宿主 + hash 路由 + 页头/页脚。
 */
import {computed, defineAsyncComponent, onMounted, onUnmounted, ref, watch} from 'vue';
import {Theme} from '@syntrofic/core/theme';
import {ToastViewport} from '@syntrofic/core/Toast';
import {useRoute} from './router';
import {isRegisteredSandboxScene} from './pages/sandbox/sandboxRouteValidity';
import officialTitles from './data/officialTitles.generated.json';
import componentRegistryData from './data/componentRegistry.generated.json';
import {findComponentEntry} from './data/componentLibrary';
import {BLOG_POSTS} from './data/blog';
import {getSiteDocument, PACKAGE_DOCS} from './data/docCatalog';
import docRedirectsJson from './data/docRedirects.generated.json';
import {astryxTheme} from './theme';
import SiteShell from './site/SiteShell.vue';
import SiteFooter from './site/SiteFooter.vue';
import HomePage from './pages/HomePage.vue';
import './website.css';
import './upstream-static.css';

// 非首页按路由懒加载：7 套主题 CSS 与 174 个组件预览只在对应页面加载，
// 避免首屏 bundle 过大（官方站点同样是按路由分包）。
const ComponentsPage = defineAsyncComponent(() => import('./pages/ComponentsPage.vue'));
const TemplatesPage = defineAsyncComponent(() => import('./pages/TemplatesPage.vue'));
const ThemesPage = defineAsyncComponent(() => import('./pages/ThemesPage.vue'));
const DocsPage = defineAsyncComponent(() => import('./pages/DocsPage.vue'));
const BlogPage = defineAsyncComponent(() => import('./pages/BlogPage.vue'));
const ChangelogPage = defineAsyncComponent(() => import('./pages/ChangelogPage.vue'));
const PlaygroundPage = defineAsyncComponent(() => import('./pages/PlaygroundPage.vue'));
const StorybookPage = defineAsyncComponent(() => import('./pages/storybook/StorybookPage.vue'));
const StorybookLinkPage = defineAsyncComponent(() => import('./pages/storybook/StorybookLinkPage.vue'));
const SandboxPage = defineAsyncComponent(() => import('./pages/sandbox/SandboxPage.vue'));
const CommunityPage = defineAsyncComponent(() => import('./pages/CommunityPage.vue'));
const NotFoundPage = defineAsyncComponent(() => import('./pages/NotFoundPage.vue'));
const ThemeEditorAppPreview = defineAsyncComponent(() => import('./pages/themeEditor/ThemeEditorAppPreview.vue'));

const {route, path: currentPath} = useRoute();

// Upstream parity: a missing dynamic segment (unknown component/blog/docs
// slug) renders the GLOBAL not-found page — no docs/components chrome, no
// sidebar. Reclassify the route to `not-found` so SiteShell never mounts the
// section shell for it; the leaf pages' own fallbacks only apply when the
// route is genuinely theirs.
const effectiveRoute = computed(() => {
  const r = route.value;
  if (r.page === 'components' && r.componentName && !findComponentEntry(r.componentName)) {
    return {...r, page: 'not-found' as const};
  }
  if (r.page === 'blog' && r.docSlug && !BLOG_POSTS.some(post => post.slug === r.docSlug)) {
    return {...r, page: 'not-found' as const};
  }
  if (r.page === 'docs' && r.docSlug && !resolvesToDocsPage(r.docSlug)) {
    return {...r, page: 'not-found' as const};
  }
  return r;
});

const DOC_REDIRECTS = docRedirectsJson as Record<string, string>;

/** Mirror of DocsPage's slug resolution: guides, package stubs, or redirects. */
function resolvesToDocsPage(slug: string): boolean {
  if (getSiteDocument(slug)) return true;
  if (DOC_REDIRECTS[slug]) return true;
  return PACKAGE_DOCS.some(
    pkg => pkg.slug === `packages/${slug}` || pkg.package === `@astryxdesign/${slug}`,
  );
}

// Per-route document.title, taken from the official page titles ("Button · Astryx").
const TITLES = officialTitles as Record<string, string>;
const pageTitle = (raw: string): string => {
  const pathname = (raw.split('#', 1)[0] ?? '').split('?', 1)[0]?.replace(/\/+$/, '') || '/';
  const direct = TITLES[pathname];
  if (direct) return direct;
  // Upstream sandbox is a Vite SPA with a static <title>Astryx Sandbox</title>;
  // every scene underneath inherits it. Unregistered sandbox paths never reach
  // the zone upstream — the main site answers its own 404 title instead.
  if (pathname.startsWith('/sandbox')) {
    const sandboxSlug = pathname.slice('/sandbox'.length).replace(/^\//, '');
    return isRegisteredSandboxScene(sandboxSlug) ? 'Astryx Sandbox' : 'Astryx Design System';
  }
  // Upstream storybook is an independent Storybook SPA whose static shell
  // title is "Storybook".
  if (pathname.startsWith('/storybook')) return 'Storybook';
  // The preview runner document carries no title override upstream — the root
  // default "Astryx Design System" shows through.
  if (pathname === '/playground/preview') return 'Astryx Design System';
  if (pathname === '/docs') return TITLES['/docs/getting-started'] ?? 'Astryx';
  if (pathname === '/') return 'Astryx Design System';
  // Upstream 404 title semantics, probed live against astryx.atmeta.com:
  // a notFound() thrown one segment under a static-params dynamic route
  // inherits that segment's parent layout title — /blog/<unknown> renders
  // "Blog · Astryx", /components/<unknown> "Components · Astryx" and
  // /templates/<unknown> "Templates · Astryx". The changelog leaf keeps its
  // generateMetadata title whenever the slug matches a paginated package
  // whose numbering starts at page 1 (cli/core/richtext) and the page number
  // is numeric — even when the page does not exist (/changelog/cli/99 shows
  // the 404 body under the cli page-99 title). Every other miss — deeper
  // nesting, unknown packages, missing page-1 packages, sections without a
  // dynamic segment — falls through to the root default "Astryx Design
  // System" and never spells "Page not found".
  const segments = pathname.split('/').filter(Boolean);
  if (segments.length === 2) {
    const parentTitle = TITLES[`/${segments[0]}`];
    if (parentTitle && (segments[0] === 'blog' || segments[0] === 'components' || segments[0] === 'templates')) {
      return parentTitle;
    }
  }
  // `page >= 2`: numeric page 1 never exists as a static param upstream (page
  // 1 is the bare `/changelog/<pkg>` slug), so /changelog/cli/1 falls through
  // to the root default while /changelog/cli/99 inherits the leaf metadata
  // title — both probed live.
  if (segments.length === 3 && segments[0] === 'changelog' && /^\d+$/.test(segments[2]) && Number(segments[2]) >= 2) {
    // Packages whose changelog pagination starts at page 1 publish numeric
    // routes from page 2 up (/1 never exists — page 1 is the bare slug). A
    // numeric miss under such a package inherits the leaf's generateMetadata
    // title; non-paginated packages (no /2 key) fall through to the root
    // default like upstream.
    const page2Key = `/changelog/${segments[1]}/2`;
    if (TITLES[page2Key]) {
      return `What's New: @astryxdesign/${segments[1]}, page ${segments[2]} · Astryx`;
    }
  }
  return 'Astryx Design System';
};
watch(currentPath, next => { if (typeof document !== 'undefined') document.title = pageTitle(next); }, {immediate: true});

/* ------------------------------------------------------------ meta mirroring
 * Upstream is SSR'd Next.js and ships per-route <meta> in the initial HTML;
 * this port is a CSR SPA, so the same tags are mirrored into document.head on
 * every navigation. The values replicate upstream's generateMetadata output
 * exactly (probed live against astryx.atmeta.com):
 *  - detail pages (/components/<name>, /blog/<slug>, /docs/<slug>) are
 *    og:type "article" with the entry's own description and canonical og:url
 *  - indexes, section roots and changelog pages are og:type "website"
 *  - /templates/<slug> SSRs the upstream error shell with no meta at all —
 *    the hash-routed preview overlay here simply keeps the templates index
 *    metadata, matching what a reader of the upstream page actually sees
 *  - not-found routes carry only <meta name="robots" content="noindex"> and
 *    no description/og/twitter tags upstream, so all of them are removed
 */
const OG_IMAGE = 'https://astryx.atmeta.com/images/Astryx-Banner.png';
const DEFAULT_DESCRIPTION = 'An open source design system that is fully customizable and agent ready.';
const INDEX_DESCRIPTIONS: Record<string, string> = {
  '/components': 'Browse every Astryx component with copy-ready examples for each variant, state, and pattern.',
  '/blog': 'Notes on building Astryx — releases, guides, stories, and perspectives on designing a system for humans and agents.',
  '/templates': 'Ready-to-use page templates to kickstart your project: dashboards, settings, forms, AI chat, and more.',
  '/themes': 'Browse and preview every Astryx theme and see how design tokens, type, and components restyle across the gallery.',
  '/community': 'Join the Astryx community: contribute on GitHub, follow updates, and meet the people building the design system.',
  '/changelog': 'Release notes and version history for Astryx packages and components.',
  '/playground': 'Interactive code playground for Astryx components',
};

function upsertMeta(selector: string, attrs: Record<string, string>): void {
  let el = document.head.querySelector<HTMLMetaElement>(selector);
  if (!el) {
    el = document.createElement('meta');
    document.head.appendChild(el);
  }
  for (const [name, value] of Object.entries(attrs)) el.setAttribute(name, value);
}

function removeMeta(selector: string): void {
  document.head.querySelector(selector)?.remove();
}

function setNamedMeta(kind: 'name' | 'property', key: string, content: string | undefined): void {
  const selector = `meta[${kind}="${key}"]`;
  if (content == null) removeMeta(selector);
  else upsertMeta(selector, {[kind]: key, content});
}

function componentMetaDescription(name: string): string | undefined {
  for (const entries of Object.values((componentRegistryData as {components: Record<string, Array<{name: string; description?: string}>>}).components)) {
    const found = entries.find(entry => entry.name === name);
    if (found) return found.description;
  }
  return undefined;
}

function mirrorMeta(raw: string): void {
  const pathname = (raw.split('#', 1)[0] ?? '').split('?', 1)[0]?.replace(/\/+$/, '') || '/';
  const title = pageTitle(raw);
  const segments = pathname.split('/').filter(Boolean);
  const notFound = effectiveRoute.value.page === 'not-found'
    || (segments.length > 0 && !TITLES[pathname] && pathname !== '/' && !pathname.startsWith('/sandbox') && !pathname.startsWith('/storybook') && pathname !== '/playground/preview');

  if (notFound) {
    // Upstream 404 SSR: robots noindex only, every other meta removed.
    upsertMeta('meta[name="robots"]', {name: 'robots', content: 'noindex'});
    for (const key of ['description', 'twitter:card', 'twitter:title', 'twitter:description', 'twitter:image']) setNamedMeta('name', key, undefined);
    for (const key of ['og:title', 'og:description', 'og:url', 'og:image', 'og:type', 'og:site_name']) setNamedMeta('property', key, undefined);
    return;
  }
  removeMeta('meta[name="robots"]');

  let description = INDEX_DESCRIPTIONS[pathname] ?? DEFAULT_DESCRIPTION;
  let type = 'website';
  const canonicalPath = pathname === '/' ? '' : pathname;

  if (segments[0] === 'components' && segments.length === 2) {
    description = componentMetaDescription(segments[1]) ?? description;
    type = 'article';
  } else if (segments[0] === 'blog' && segments.length === 2) {
    description = BLOG_POSTS.find(post => post.slug === segments[1])?.description ?? description;
    type = 'article';
  } else if (segments[0] === 'docs') {
    // `/docs` itself renders the getting-started page upstream, inheriting its
    // title (handled in pageTitle) and its metadata description.
    const doc = getSiteDocument(segments.slice(1).join('/') || segments[1] || '') ?? (segments.length === 1 ? getSiteDocument('getting-started') : undefined);
    if (doc?.description) description = doc.description;
    type = 'article';
  } else if (segments[0] === 'changelog' && segments.length >= 2) {
    description = `Release notes and version history for @astryxdesign/${segments[1]}.`;
  }

  setNamedMeta('name', 'application-name', 'Astryx');
  setNamedMeta('name', 'description', description);
  setNamedMeta('name', 'twitter:card', 'summary_large_image');
  setNamedMeta('name', 'twitter:title', title);
  setNamedMeta('name', 'twitter:description', description);
  setNamedMeta('name', 'twitter:image', OG_IMAGE);
  setNamedMeta('property', 'og:title', title);
  setNamedMeta('property', 'og:description', description);
  setNamedMeta('property', 'og:url', `https://astryx.atmeta.com${canonicalPath}`);
  setNamedMeta('property', 'og:image', OG_IMAGE);
  setNamedMeta('property', 'og:type', type);
  // Only the home page carries og:site_name upstream.
  setNamedMeta('property', 'og:site_name', pathname === '/' ? 'Astryx' : undefined);
}
watch(currentPath, next => { if (typeof document !== 'undefined') mirrorMeta(next); }, {immediate: true});

const PAGES = {
  home: HomePage,
  components: ComponentsPage,
  templates: TemplatesPage,
  themes: ThemesPage,
  docs: DocsPage,
  blog: BlogPage,
  changelog: ChangelogPage,
  playground: PlaygroundPage,
  storybook: StorybookPage,
  sandbox: SandboxPage,
  community: CommunityPage,
  'not-found': NotFoundPage,
  'theme-preview': ThemeEditorAppPreview,
} as const;

const currentPage = computed(() => PAGES[effectiveRoute.value.page] ?? HomePage);
const isSandbox = computed(() => effectiveRoute.value.page === 'sandbox');
const isSandboxSceneRegistered = computed(() => isRegisteredSandboxScene(route.value.docSlug));

// Upstream providers.tsx: first paint stays `system`; after mount the concrete
// mode follows the OS until the reader manually toggles it. No persistence.
type ConcreteMode = 'light' | 'dark';
type RawThemeMode = 'system' | ConcreteMode;
const OS_DARK_SCHEME = '(prefers-color-scheme: dark)';
const themeMode = ref<RawThemeMode>('system');
const osMode = ref<ConcreteMode>('light');
const isManual = ref(false);
const mode = computed<ConcreteMode>(() => themeMode.value === 'system' ? osMode.value : themeMode.value);

const readOsMode = (): ConcreteMode =>
  typeof window !== 'undefined' && window.matchMedia(OS_DARK_SCHEME).matches ? 'dark' : 'light';

const toggleTheme = () => {
  const shown = themeMode.value === 'system' ? readOsMode() : themeMode.value;
  isManual.value = true;
  themeMode.value = shown === 'dark' ? 'light' : 'dark';
};

let schemeListener: ((event: MediaQueryListEvent) => void) | null = null;
let schemeMedia: MediaQueryList | null = null;

watch(
  () => route.value,
  next => {
    if (typeof window === 'undefined') return;
    document.documentElement.style.scrollBehavior = next.storyCanvas || isSandbox.value || next.page === 'theme-preview' ? 'auto' : 'smooth';
    if (next.section == null) window.scrollTo({top: 0});
  },
);

onMounted(() => {
  document.documentElement.style.scrollBehavior = route.value.storyCanvas || isSandbox.value || route.value.page === 'theme-preview' ? 'auto' : 'smooth';
  schemeMedia = window.matchMedia(OS_DARK_SCHEME);
  const sync = () => {
    osMode.value = schemeMedia?.matches ? 'dark' : 'light';
    if (!isManual.value) themeMode.value = osMode.value;
  };
  schemeListener = sync;
  sync();
  schemeMedia.addEventListener('change', sync);
});

onUnmounted(() => {
  if (schemeMedia && schemeListener) schemeMedia.removeEventListener('change', schemeListener);
});
</script>

<template>
  <SandboxPage v-if="isSandbox && isSandboxSceneRegistered" :doc-slug="route.docSlug" />
  <!-- 上游 sandbox 是独立 zone：未注册路径根本到不了应用层，主站直接渲染
       chrome 内的通用 404（live 实证 /sandbox/pages/diffviewer-perf/）。 -->
  <Theme v-else-if="isSandbox" :theme="astryxTheme" :mode="themeMode">
    <SiteShell page="not-found" :mode="mode" :theme-mode="themeMode" @toggle-theme="toggleTheme">
      <div class="site site-main--not-found">
        <main class="site-main site-main--not-found">
          <NotFoundPage />
        </main>
        <SiteFooter />
      </div>
    </SiteShell>
  </Theme>
  <ThemeEditorAppPreview v-else-if="route.page === 'theme-preview'" :doc-slug="route.docSlug" :site-mode="mode" />
  <StorybookLinkPage v-else-if="route.storyLink !== undefined" :key="route.storyLink" :settings="route.storyLink" :section="route.section" />
  <ToastViewport v-else-if="route.storyCanvas">
    <StorybookPage :key="`${route.docSlug}?${route.storyCanvas.settings ?? ''}`"
      :doc-slug="route.docSlug" :standalone="route.storyCanvas" />
  </ToastViewport>
  <Theme v-else :theme="astryxTheme" :mode="themeMode">
    <ToastViewport>
      <!-- Official /playground is a full-bleed AppShell (no site TopNav). The
           page owns that shell so desktop chrome can match official. -->
      <!-- Upstream /playground/preview is the isolated preview runner document:
           hit directly without an attested channel it renders an empty shell
           (no nav, no editor, no visible text). The real runner lives outside
           the hash SPA at /playground/preview (see upstreamServerEndpoints),
           so the hash variant mirrors that empty surface instead of mounting
           the editor. -->
      <div v-if="route.page === 'playground' && route.docSlug === 'preview'" />
      <PlaygroundPage v-else-if="route.page === 'playground'" :mode="mode" />
      <SiteShell v-else :page="effectiveRoute.page" :mode="mode" :theme-mode="themeMode" @toggle-theme="toggleTheme">
        <div class="site" :class="`site-main--${effectiveRoute.page}`">
          <main class="site-main" :class="`site-main--${effectiveRoute.page}`">
            <component :is="currentPage" :doc-slug="route.docSlug"
              v-bind="effectiveRoute.page === 'blog' ? {mode} : effectiveRoute.page === 'storybook' ? {initialSettings: route.storySettings} : {}" />
          </main>
          <SiteFooter />
        </div>
      </SiteShell>
    </ToastViewport>
  </Theme>
</template>
