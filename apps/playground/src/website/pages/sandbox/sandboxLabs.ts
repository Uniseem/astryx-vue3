// Adapted from Astryx v0.7.17 Sandbox catalog, © Meta Platforms, Inc. and affiliates (MIT).
// labs 注册表共享给路由有效性判定（WebsiteApp 的 sandbox 404 分发）与 SandboxPage。
import {defineAsyncComponent, type Component} from 'vue';

const navigationMenus = defineAsyncComponent(() => import('./NavigationMenus.vue'));
const themePalette = defineAsyncComponent(() => import('./ThemePalette.vue'));
const perfScenes = defineAsyncComponent(() => import('./PerfScenes.vue'));
const scrollEdgeTaps = defineAsyncComponent(() => import('./ScrollEdgeTaps.vue'));
const motionLab = defineAsyncComponent(() => import('./motionLab/MotionLabShell.vue'));

export const motionLabComponent = motionLab;
export const perfScenesComponent = perfScenes;
export const scrollEdgeTapsComponent = scrollEdgeTaps;

export const sandboxLabs: Readonly<Partial<Record<string, Component>>> = {
  'pages/alert-dialog-cases': defineAsyncComponent(() => import('./AlertDialogCases.vue')),
  'pages/animated-layout-perf': defineAsyncComponent(() => import('./AnimatedLayoutPerf.vue')),
  'pages/bottom-sheet-pull': defineAsyncComponent(() => import('./BottomSheetPull.vue')),
  'pages/chat-layout': defineAsyncComponent(() => import('./ChatLayoutCases.vue')),
  'pages/codeblock-perf': defineAsyncComponent(() => import('./CodeBlockPerf.vue')),
  'pages/color-studio': defineAsyncComponent(() => import('./ColorStudio.vue')),
  'pages/component-scores': defineAsyncComponent(() => import('./ComponentScores.vue')),
  'pages/dictation-lab': defineAsyncComponent(() => import('./DictationLab.vue')),
  'pages/code-diff-perf': defineAsyncComponent(() => import('./CodeDiffPerf.vue')),
  'pages/doc-discover': defineAsyncComponent(() => import('./DocDiscover.vue')),
  'pages/doc-docs': defineAsyncComponent(() => import('./DocDocs.vue')),
  'pages/doc-home': defineAsyncComponent(() => import('./DocHome.vue')),
  'pages/doc-preview': defineAsyncComponent(() => import('./Foundations.vue')),
  'pages/documentation': defineAsyncComponent(() => import('./DocumentationDemo.vue')),
  'pages/example': defineAsyncComponent(() => import('./ComponentOverview.vue')),
  'pages/example-cards': defineAsyncComponent(() => import('./CardExamples.vue')),
  'pages/layout-dsl': defineAsyncComponent(() => import('./LayoutDsl.vue')),
  'pages/markdown-perf': defineAsyncComponent(() => import('./MarkdownPerf.vue')),
  'pages/list-reorder-cases': defineAsyncComponent(() => import('./ListReorderCases.vue')),
  'pages/menu-press-cases': defineAsyncComponent(() => import('./MenuPressCases.vue')),
  'pages/menu-grow-cases': defineAsyncComponent(() => import('./MenuGrowCases.vue')),
  'pages/motion-handoff': defineAsyncComponent(() => import('./MotionHandoff.vue')),
  'pages/refresh-control': defineAsyncComponent(() => import('./RefreshControlCase.vue')),
  'pages/mega-menu': navigationMenus,
  'pages/media-mode': defineAsyncComponent(() => import('./MediaMode.vue')),
  'pages/mobile-prototypes': defineAsyncComponent(() => import('./MobilePrototypes.vue')),
  'pages/polymorphic-link': defineAsyncComponent(() => import('./LinkPatterns.vue')),
  'pages/powersearch-phone': defineAsyncComponent(() => import('./PowerSearchPhone.vue')),
  'pages/minute-wheel-loop': defineAsyncComponent(() => import('./MinuteWheelLoop.vue')),
  'pages/mobile-keyboard-fields': defineAsyncComponent(() => import('./MobileKeyboardFields.vue')),
  'pages/mobile-type': defineAsyncComponent(() => import('./MobileType.vue')),
  'pages/mobile-spacing': defineAsyncComponent(() => import('./MobileSpacing.vue')),
  'pages/motion-examples': defineAsyncComponent(() => import('./MotionExamples.vue')),
  'pages/motion-lab': motionLab,
  'pages/navigation': defineAsyncComponent(() => import('./NavigationAlignment.vue')),
  'pages/palette-generator': defineAsyncComponent(() => import('./PaletteGenerator.vue')),
  'pages/perf-scenes': perfScenes,
  'pages/scroll-edge-taps': scrollEdgeTaps,
  'pages/shell-lab': defineAsyncComponent(() => import('./ShellLab.vue')),
  'pages/showcase-components': defineAsyncComponent(() => import('./ShowcaseComponents.vue')),
  'pages/showcase-header': defineAsyncComponent(() => import('./ShowcaseHeader.vue')),
  'pages/text-types': defineAsyncComponent(() => import('./TextTypes.vue')),
  'pages/theme-family': defineAsyncComponent(() => import('./ThemeFamilyArtifacts.vue')),
  'pages/textarea-counter': defineAsyncComponent(() => import('./TextAreaCounter.vue')),
  'pages/swipe-actions-cases': defineAsyncComponent(() => import('./SwipeActionsCases.vue')),
  'pages/topnav-menu': navigationMenus,
  'pages/table-overview': defineAsyncComponent(() => import('./TableOverview.vue')),
  'pages/table-lab': defineAsyncComponent(() => import('./TableLab.vue')),
  'pages/tap-targets': defineAsyncComponent(() => import('./TapTargets.vue')),
  'pages/butter-palette': themePalette,
  'pages/gothic-palette': themePalette,
  'pages/neutral-palette': themePalette,
  'pages/stone-palette': themePalette,
  'pages/y2k-palette': themePalette,
};

export const sandboxLabKeys: readonly string[] = Object.keys(sandboxLabs);
