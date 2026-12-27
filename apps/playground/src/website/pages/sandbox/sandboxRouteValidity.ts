// Adapted from Astryx v0.7.17 Sandbox catalog, © Meta Platforms, Inc. and affiliates (MIT).
/**
 * Sandbox 路由有效性判定：上游 sandbox 是独立 Vite SPA，未注册的路径根本到不了
 * 应用层——主站 zone 直接渲染整站通用 404（live 实证 /sandbox/pages/diffviewer-perf/
 * 与 /sandbox/<junk>/ 均为 chrome 内 404 + Did-you-mean）。本模块集中回答
 * 「这个 slug 是不是已注册场景」，供 WebsiteApp 在 chrome 内分发 404。
 */
import {sandboxTemplatePreviewId} from '../../router';
import {getPortedTemplate} from '../../data/portedTemplates';
import catalog from './catalog.generated.json';
import {motionLabLocalPage} from './motionLab/motionLabNavigation';
import {getSandboxBlock} from './sandboxBlocks';
import {sandboxLabs} from './sandboxLabs';

const STATIC_ROUTES = new Set(['', 'templates', 'pages/perf-scenes', 'pages/scroll-edge-taps']);
const CATEGORY_SLUGS = new Set(catalog.map(group => group.slug));

export function isRegisteredSandboxScene(docSlug: string | undefined): boolean {
  const slug = docSlug?.split('?', 1)[0]?.replace(/\/$/, '') ?? '';
  if (STATIC_ROUTES.has(slug) || CATEGORY_SLUGS.has(slug)) return true;
  if (sandboxLabs[slug] != null) return true;
  if (motionLabLocalPage(slug) != null) return true;
  // 模板/区块预览路由（templates/<id>）：正则命中只是形态，必须有对应实现才算注册。
  const previewId = sandboxTemplatePreviewId(slug);
  if (previewId == null) return false;
  return getPortedTemplate(previewId) != null || getSandboxBlock(previewId) != null;
}
