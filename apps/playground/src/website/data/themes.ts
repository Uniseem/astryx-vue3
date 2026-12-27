/**
 * 官网 Themes 页数据：6 套官方发行主题（CSS 已逐字节 vendor 进 packages/theme-*）。
 *
 * 每套主题的 theme.css 选择器是 `@scope ([data-astryx-theme="<slug>"])`，
 * 因此页面里只需要让 `<Theme :theme="{name, __built:true}">` 输出对应 slug，
 * 主题覆盖就会生效（与官方站点用法一致）。
 *
 * 主题字体（Figtree/Outfit/Fustat/…）不经 theme 包的 `fonts.css` 注册——那些
 * npm 静态实例是给下游应用消费者的，与上游官网实际渲染的 Google Fonts 版本
 * 度量不同。官网面的字体由 `../siteFonts.ts` 按上游形态条件化注册，storybook
 * 面保持零 webfont（对齐上游 storybook bundle）。
 *
 * 包的子路径没有在 playground 的 vite alias 里注册（只有 core 与 theme-neutral），
 * 所以这里用相对路径 import 各 theme 包的 CSS 与元信息 —— 不新增依赖、不改共享文件。
 */
import '../../../../../packages/theme-butter/src/theme.css';
import '../../../../../packages/theme-gothic/src/theme.css';
import '../../../../../packages/theme-matcha/src/theme.css';
import '@syntrofic/theme-neutral/theme.css';
import '../../../../../packages/theme-stone/src/theme.css';
import '../../../../../packages/theme-y2k/src/theme.css';

import {
  themeColorModes as neutralModes,
  themeDescription as neutralDescription,
  themeDisplayName as neutralDisplayName,
  themeName as neutralName,
} from '../../../../../packages/theme-neutral/src/index.ts';
import {neutralTheme} from '../../../../../packages/theme-neutral/src/built.js';
import {stoneTheme} from '../../../../../packages/theme-stone/src/built.js';
import {gothicTheme} from '../../../../../packages/theme-gothic/src/built.js';
import {matchaTheme} from '../../../../../packages/theme-matcha/src/built.js';
import {y2kTheme} from '../../../../../packages/theme-y2k/src/built.js';
import {butterTheme} from '../../../../../packages/theme-butter/src/built.js';
import {
  themeColorModes as butterModes,
  themeDescription as butterDescription,
  themeDisplayName as butterDisplayName,
  themeName as butterName,
} from '../../../../../packages/theme-butter/src/index.ts';
import {
  themeColorModes as stoneModes,
  themeDescription as stoneDescription,
  themeDisplayName as stoneDisplayName,
  themeName as stoneName,
} from '../../../../../packages/theme-stone/src/index.ts';
import {
  themeColorModes as matchaModes,
  themeDescription as matchaDescription,
  themeDisplayName as matchaDisplayName,
  themeName as matchaName,
} from '../../../../../packages/theme-matcha/src/index.ts';
import {
  themeColorModes as gothicModes,
  themeDescription as gothicDescription,
  themeDisplayName as gothicDisplayName,
  themeName as gothicName,
} from '../../../../../packages/theme-gothic/src/index.ts';
import {
  themeColorModes as y2kModes,
  themeDescription as y2kDescription,
  themeDisplayName as y2kDisplayName,
  themeName as y2kName,
} from '../../../../../packages/theme-y2k/src/index.ts';

export interface SiteTheme {
  name: string;
  displayName: string;
  description: string;
  colorModes: readonly string[];
  /** 主题卡片预览用的背景/前景色（取自官方主题展示） */
  swatch: string;
  swatchFg: string;
}

// Gallery order mirrors upstream themeExplorerData.ts THEME_ORDER.
export const SITE_THEMES: SiteTheme[] = [
  {
    name: neutralName,
    displayName: neutralDisplayName,
    description: neutralDescription,
    colorModes: neutralModes,
    swatch: '#f3efe7',
    swatchFg: '#1c1a17',
  },
  {
    name: stoneName,
    displayName: stoneDisplayName,
    description: stoneDescription,
    colorModes: stoneModes,
    swatch: '#d9d9d6',
    swatchFg: '#2c2c2a',
  },
  {
    name: gothicName,
    displayName: gothicDisplayName,
    description: gothicDescription,
    colorModes: gothicModes,
    swatch: '#1a1a1f',
    swatchFg: '#efe9df',
  },
  {
    name: matchaName,
    displayName: matchaDisplayName,
    description: matchaDescription,
    colorModes: matchaModes,
    swatch: '#d8e8c8',
    swatchFg: '#24401a',
  },
  {
    name: y2kName,
    displayName: y2kDisplayName,
    description: y2kDescription,
    colorModes: y2kModes,
    swatch: '#cfe8ff',
    swatchFg: '#1d2b6b',
  },
  {
    name: butterName,
    displayName: butterDisplayName,
    description: butterDescription,
    colorModes: butterModes,
    swatch: '#fbe7a2',
    swatchFg: '#4a3410',
  },
];

/**
 * 站点主题的 built 主题对象（与上游 storybook preview.tsx 用法一致：
 * `<Theme theme={neutralTheme}>`）。**不得**用 `{name, tokens: {}}` 空壳——
 * 视觉层靠 scoped CSS 生效，但 JS 面 `useTheme().token()`/`resolveThemeTokens`
 * 需要 tokens 数据（实证：probe theme AllAxes 的 token 读数曾因此回退默认值）。
 */
export const SITE_THEME_OBJECTS: Record<string, typeof neutralTheme> = {
  neutral: neutralTheme,
  stone: stoneTheme,
  gothic: gothicTheme,
  matcha: matchaTheme,
  y2k: y2kTheme,
  butter: butterTheme,
};
