/**
 * 文档内联代码链接 —— 移植自上游 apps/docsite 的 codeLinkifiers.ts。
 *
 * `linkifyCode` 在行内代码 chip 渲染时运行：整个 span 恰为组件名/`<Name>` 或
 * `astryx docs <topic>` 命令时，chip 包成指向对应页面的链接。上游文档没有
 * 裸组件名自动链接层：作者在数据里手写反引号或 markdown 链接，散文原样渲染。
 */
import {SITE_DOCS, DOC_REDIRECTS} from '../../data/docCatalog';
import registry from '../../data/componentRegistry.generated.json';

/** 全部已建档组件与 hook 名（上游 `Object.values(components).flat().map(c => c.name)`）。 */
export const COMPONENT_NAMES: string[] = (
  Object.values(registry.components).flat() as {name: string}[]
).map(c => c.name);

const KNOWN_COMPONENTS = new Set(COMPONENT_NAMES);

/** 上游 KNOWN_TOPICS：32 个 canonical 页面 slug（包文档不在 docTopics 内）。 */
const KNOWN_TOPICS = new Set(
  SITE_DOCS.filter(doc => !doc.upstream).map(doc => doc.slug),
);

/**
 * 代码 span → 站内上游路径（`/docs/x`、`/components/Y`），不认识返回 null。
 * 逐条移植上游 codeLinkifiers.ts 的 docTopic 与 componentName。
 */
function docTopicLinkifier(code: string): string | null {
  const match =
    /^(?:npx (?:@astryxdesign\/cli(?:@\S+)?|astryx)|astryx) docs(?:\s+([a-z][\w-]*(?:\/[a-z][\w-]*)*))?(?:\s.*)?$/.exec(
      code,
    );
  if (!match) {
    return null;
  }
  const topic = match[1];
  if (topic == null) {
    return '/docs';
  }
  // docs-tree guide 的 slug 以 "-" 代替 "/"：自己的页面或到命名空间页 section 的重定向。
  const slug = topic.replaceAll('/', '-');
  if (KNOWN_TOPICS.has(slug)) {
    return `/docs/${slug}`;
  }
  return DOC_REDIRECTS[slug] ?? null;
}

function componentNameLinkifier(code: string): string | null {
  const jsx = /^<([A-Z][A-Za-z\d]*)\s*\/?>$/.exec(code);
  const name = jsx != null ? jsx[1] : code;
  if (KNOWN_COMPONENTS.has(name)) {
    return `/components/${name}`;
  }
  if (name.startsWith('XDS') && KNOWN_COMPONENTS.has(name.slice(3))) {
    return `/components/${name.slice(3)}`;
  }
  return null;
}

const LINKIFIERS = [docTopicLinkifier, componentNameLinkifier];

/** Resolve an inline code span to an upstream docs href, or null to leave it alone. */
export function linkifyCode(code: string): string | null {
  const text = code.trim();
  for (const linkify of LINKIFIERS) {
    const href = linkify(text);
    if (href != null) {
      return href;
    }
  }
  return null;
}

/**
 * 把上游站内绝对路径改写成我们 hash 路由的 href：
 * `/docs/x` → `#/docs/x`，`/components/Y` → `#/components/Y`，`/changelog` → `#/changelog`，
 * `/templates`、`/themes`、`/blog`、`/playground`、`/community` 同理；
 * 站外（http/mailto）与已经 hash 化的 href 原样返回。
 */
export function toSiteHref(href: string): string {
  if (/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(href)) {
    return href;
  }
  if (href.startsWith('#/')) {
    return href;
  }
  if (href.startsWith('/')) {
    return `#${href}`;
  }
  return href;
}
