<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Vue replication of apps/docsite/src/app/playground/PlaygroundClient.tsx

/**
 * @file PlaygroundPage.vue
 * @input share-URL hash state (code/theme/template), the ported template
 *   registry, the built theme seeds
 * @output the interactive playground: Monaco code editor, sandboxed live
 *   preview, theme editor, share URLs
 * @position website /playground — the docsite's interactive playground,
 *   compiling Vue SFC code against @syntrofic/core (the documented
 *   compilation-target divergence; the shell UX mirrors upstream).
 */
import {computed, onBeforeUnmount, onMounted, ref, shallowRef, watch} from 'vue';
import {AppShell} from '@syntrofic/core/AppShell';
import {Button} from '@syntrofic/core/Button';
import {SideNav, SideNavHeading, SideNavItem, SideNavSection} from '@syntrofic/core/SideNav';
import {Tab, TabList} from '@syntrofic/core/TabList';
import {Text} from '@syntrofic/core/Text';
import {TopNav, TopNavHeading} from '@syntrofic/core/TopNav';
import {tokenDefaults, type DefinedTheme} from '@syntrofic/core/theme';
import {BRAND_MARK} from '../site/brandMarks';
import {usePreviewFrame} from '../playground/usePreviewFrame';
import {compressCode, decompressCode} from '../playground/compress';
import {DEFAULT_CODE} from '../playground/defaultCode';
import {
  DEFAULT_PLAYGROUND_THEME,
  PLAYGROUND_THEME_OPTIONS,
  themeSeedByValue,
} from '../playground/previewThemes';
import ThemeEditor from '../playground/themeEditor/ThemeEditor.vue';
import {generateThemeCode} from '../playground/themeEditor/helpers';
import MonacoEditor from '../playground/MonacoEditor.vue';
import PreviewStage from '../playground/PreviewStage.vue';
import {annotateInstanceIds} from '../playground/propertyEditor/vueInstances';
import {
  CheckIcon,
  Code2Icon,
  CopyIcon,
  CrosshairIcon,
  DownloadIcon,
  Maximize2Icon,
  Minimize2Icon,
  MonitorIcon,
  MoonIcon,
  PaletteIcon,
  RotateCwIcon,
  SmartphoneIcon,
  SunIcon,
  WandSparklesIcon,
  ExternalLinkIcon,
  ChevronDownIcon,
} from '../playground/icons';
import {getPortedTemplate, playgroundTemplateMenu} from '../data/portedTemplates';

// ———————— URL state ————————

/**
 * Share URLs live inside the hash route: `#/playground?code=<deflate>`.
 * The hash router strips the query for routing; we parse it here.
 */
function readPlaygroundQuery(): URLSearchParams {
  const hash = window.location.hash.replace(/^#/, '');
  const q = hash.indexOf('?');
  return new URLSearchParams(q >= 0 ? hash.slice(q + 1) : '');
}

function writeShareUrl(code: string): void {
  const compressed = compressCode(code);
  const url = new URL(window.location.href);
  url.hash = `#/playground?code=${compressed}`;
  window.history.replaceState(window.history.state, '', url);
}

// ———————— Initial seeding ————————

const initialQuery = readPlaygroundQuery();
const sharedCode = initialQuery.get('code');
const templateParam = initialQuery.get('template');
const themeParam = initialQuery.get('theme');

const seededTemplate = templateParam ? getPortedTemplate(templateParam) : undefined;

let initialCode = DEFAULT_CODE;
if (sharedCode) {
  initialCode = decompressCode(sharedCode) ?? DEFAULT_CODE;
}
// Template seeds load asynchronously (raw source glob) — applied on mount
// below, so the editor never flashes empty.

const initialTheme =
  themeParam && PLAYGROUND_THEME_OPTIONS.some(o => o.value === themeParam)
    ? themeParam
    : DEFAULT_PLAYGROUND_THEME;

// ———————— Editor state ————————

const code = ref(initialCode);
const activeTab = ref<'code' | 'theme'>('code');
type MobileTopTab = 'preview' | 'code' | 'theme';
const MOBILE_BREAKPOINT = '(max-width: 768px)';
const isMobile = ref(typeof window !== 'undefined' && window.matchMedia(MOBILE_BREAKPOINT).matches);
const mobileTab = ref<MobileTopTab>('code');
let mobileMql: MediaQueryList | null = null;
function syncMobile(event?: MediaQueryList | MediaQueryListEvent): void {
  const matches = event ? event.matches : window.matchMedia(MOBILE_BREAKPOINT).matches;
  isMobile.value = matches;
}
function handleMobileTabChange(tab: string): void {
  const next = tab as MobileTopTab;
  mobileTab.value = next;
  if (next === 'code' || next === 'theme') activeTab.value = next;
}

function selectCodeView(): void {
  activeTab.value = 'code';
  if (isMobile.value) mobileTab.value = 'code';
}
function selectThemeView(): void {
  activeTab.value = 'theme';
  if (isMobile.value) mobileTab.value = 'theme';
}
const showEditorPanel = computed(() => !isMobile.value || mobileTab.value !== 'preview');
const showPreviewPanel = computed(() => !isMobile.value || mobileTab.value === 'preview');
const themeName = ref(initialTheme);
// The theme that seeds the Theme editor: the ?theme= theme on first load, then
// whichever theme the user picks from "Themes". Changing it remounts the
// editor (via :key) so it re-populates — upstream `selectedTheme`/`key`.
const selectedTheme = ref(initialTheme);
// Latest theme authored in the Theme editor, retained so a mode toggle can
// re-post it (the iframe clears the custom theme on any string-only push).
// Upstream `customThemeRef`.
// shallowRef, not ref: the DefinedTheme must stay the raw object — a deeply
// reactive (Proxy-wrapped) copy cannot survive postMessage structured clone.
const customThemeSnapshot = shallowRef<DefinedTheme | null>(null);
const monacoRef = ref<InstanceType<typeof MonacoEditor> | null>(null);

// ———————— Preview transport ————————

type BuildStatus = 'building' | 'finished' | 'error' | 'idle';
const buildStatus = ref<BuildStatus>('idle');
const previewError = ref<string | null>(null);
const finishedVisible = ref(false);
let finishedFadeTimer: ReturnType<typeof setTimeout> | undefined;
let startupTimer: ReturnType<typeof setTimeout> | undefined;
let hasEverRendered = false;
/** Set when the startup window elapses with no attested ready. */
const startupFailed = ref(false);

// The site chrome's light/dark mode arrives as a prop (WebsiteApp owns it).
// The preview has its own independent mode toggle, seeded from the site mode.
const props = defineProps<{mode?: 'light' | 'dark'}>();
const previewMode = ref<'light' | 'dark'>(props.mode ?? 'light');
watch(
  () => props.mode,
  m => {
    if (m) {
      previewMode.value = m;
      postTheme();
    }
  },
);

function markBuilding() {
  buildStatus.value = 'building';
  finishedVisible.value = false;
  if (finishedFadeTimer) clearTimeout(finishedFadeTimer);
}

function markFinished() {
  buildStatus.value = 'finished';
  finishedVisible.value = true;
  if (finishedFadeTimer) clearTimeout(finishedFadeTimer);
  // Upstream: the finished status fades after 5s (+ 0.5s transition).
  finishedFadeTimer = setTimeout(() => {
    finishedVisible.value = false;
    buildStatus.value = 'idle';
  }, 5500);
}

function markError(message: string) {
  buildStatus.value = 'error';
  previewError.value = message;
  if (finishedFadeTimer) clearTimeout(finishedFadeTimer);
}

const {frame, attachFrame, handleFrameLoad, post, restart} = usePreviewFrame({
  onMessage: event => {
    const data = event.data as {type?: string; error?: string; message?: string; code?: string};
    switch (data?.type) {
      case 'preview-ready':
        // The document is alive: cancel the startup window and ship the
        // current code + theme.
        if (startupTimer) clearTimeout(startupTimer);
        startupFailed.value = false;
        postCode(code.value);
        postTheme();
        break;
      case 'preview-rendered':
        hasEverRendered = true;
        previewError.value = null;
        markFinished();
        break;
      case 'preview-error':
        markError(data.error ?? data.message ?? 'Unknown preview error');
        break;
      case 'preview-edit-code':
        // The in-preview property editor (targeting) writes back into the
        // buffer. v2 surface; handled here so the protocol is complete.
        if (typeof data.code === 'string') {
          code.value = data.code;
        }
        break;
      case 'targeting-select':
        // The preview draws the selection badge itself; exit targeting on
        // the playground side, matching upstream's flow.
        isTargeting.value = false;
        post({type: 'targeting-disable'});
        break;
      case 'targeting-exit':
        isTargeting.value = false;
        break;
      default:
        break;
    }
  },
  onIssue: () => {
    armStartupTimeout();
  },
  onReplaced: () => {
    markBuilding();
  },
});

function armStartupTimeout() {
  if (startupTimer) clearTimeout(startupTimer);
  startupTimer = setTimeout(() => {
    if (!hasEverRendered) {
      startupFailed.value = true;
      markError('The preview did not start within 30 seconds. Rebuild to try again.');
    }
  }, 30000);
}

function postCode(value: string) {
  // Send the preview an instance-annotated copy of the code (markers let the
  // preview map a selected component/instance back to its DOM node), plus
  // the clean source so the in-preview Properties popover can parse + edit
  // against un-annotated offsets — upstream's exact protocol.
  post({type: 'preview-code', code: annotateInstanceIds(value), source: value});
}

function postTheme() {
  // A theme authored in the Theme editor takes precedence and stays the source
  // of truth across all views (upstream customThemeRef semantics). Sent as raw
  // tokens + components so it survives postMessage.
  const custom = customThemeSnapshot.value;
  post({
    type: 'preview-theme',
    mode: previewMode.value,
    // The targeting badge chrome tracks the SITE mode, not the preview's own
    // toggle — it is playground chrome, not preview content.
    siteMode: props.mode ?? 'light',
    ...(custom
      ? {customTokens: custom.tokens, customComponents: custom.components}
      : {theme: themeName.value}),
  });
}

// Push a theme authored in the Theme editor to the preview. Upstream
// postCustomTheme — the shell does not gate on readiness; messages queue on
// the port until the frame's listener attaches.
function postCustomTheme(theme: DefinedTheme): void {
  customThemeSnapshot.value = theme;
  postTheme();
}

// The theme that seeds the Theme editor's token + component state. Upstream
// `editorInitialTheme` = themeByValue[selectedTheme] with neutral fallback.
const editorInitialTheme = computed(
  () => themeSeedByValue[selectedTheme.value] ?? themeSeedByValue[DEFAULT_PLAYGROUND_THEME],
);

// ———————— Element targeting ————————
// Upstream parity: a pressed crosshair arms the preview's crosshair picker;
// the preview highlights elements, a click posts back 'targeting-select' and
// Escape exits with 'targeting-exit'. The in-preview property editor writes
// prop edits back through 'preview-edit-code' (handled in onMessage).
const isTargeting = ref(false);

function toggleTargeting() {
  isTargeting.value = !isTargeting.value;
  post({type: isTargeting.value ? 'targeting-enable' : 'targeting-disable'});
}

function onTargetingKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape' && isTargeting.value) {
    isTargeting.value = false;
    post({type: 'targeting-disable'});
  }
}

// ———————— Debounced editing ————————

let debounceTimer: ReturnType<typeof setTimeout> | undefined;
watch(code, value => {
  markBuilding();
  if (debounceTimer) clearTimeout(debounceTimer);
  debounceTimer = setTimeout(() => {
    postCode(value);
    writeShareUrl(value);
  }, 400);
});

// Theme + mode → preview. The custom (editor-authored) theme re-posts itself
// on every composition change, so this watcher only needs mode + menu picks.
watch([themeName, previewMode], () => {
  postTheme();
});

// ———————— Viewport / fullscreen ————————

const viewport = ref<'desktop' | 'phone'>('desktop');
const fullscreen = ref(false);

// ———————— Resizable left panel ————————

const AUTOSAVE_KEY = 'astryx-playground-left-width';
const MIN_WIDTH = 340;
const MAX_WIDTH = 760;
const DEFAULT_WIDTH = 440;

function readWidth(): number {
  try {
    const stored = window.localStorage.getItem(AUTOSAVE_KEY);
    if (stored) {
      const px = Number(stored);
      if (Number.isFinite(px)) return Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, px));
    }
  } catch {
    /* storage may be unavailable */
  }
  return DEFAULT_WIDTH;
}

const leftWidth = ref(DEFAULT_WIDTH);
const resizing = ref(false);

// When a ?theme= param seeds the playground, open the Theme view so the
// populated theme editor is visible (and drives the preview) on arrival —
// upstream's mount effect.
if (themeParam) {
  activeTab.value = 'theme';
}

onMounted(() => {
  leftWidth.value = readWidth();
  armStartupTimeout();
  if (!sharedCode && seededTemplate) {
    seededTemplate.loadSource().then(source => {
      code.value = source;
    }).catch(() => {
      /* keep the default example when the seed fails to load */
    });
  }
  mobileMql = window.matchMedia(MOBILE_BREAKPOINT);
  syncMobile(mobileMql);
  mobileMql.addEventListener('change', syncMobile);
  document.addEventListener('keydown', onTargetingKeydown);
});
onBeforeUnmount(() => {
  mobileMql?.removeEventListener('change', syncMobile);
  document.removeEventListener('keydown', onTargetingKeydown);
});

let dragState: {startX: number; startWidth: number} | null = null;
function onDividerDown(event: PointerEvent) {
  dragState = {startX: event.clientX, startWidth: leftWidth.value};
  resizing.value = true;
  (event.target as HTMLElement).setPointerCapture(event.pointerId);
  window.addEventListener('pointermove', onDividerMove);
  window.addEventListener('pointerup', onDividerUp, {once: true});
}
function onDividerMove(event: PointerEvent) {
  if (!dragState) return;
  const next = dragState.startWidth + (event.clientX - dragState.startX);
  leftWidth.value = Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, next));
}
function onDividerUp() {
  dragState = null;
  resizing.value = false;
  window.removeEventListener('pointermove', onDividerMove);
  try {
    window.localStorage.setItem(AUTOSAVE_KEY, String(leftWidth.value));
  } catch {
    /* ignore */
  }
}

// ———————— Dropdowns / popover (lightweight, token-styled) ————————

const openMenu = ref<'themes' | 'templates' | 'export' | null>(null);
const shareUrl = ref('');
function toggleMenu(menu: 'themes' | 'templates' | 'export') {
  openMenu.value = openMenu.value === menu ? null : menu;
  if (openMenu.value === 'export') {
    shareUrl.value = window.location.href;
  }
}
function closeMenus() {
  openMenu.value = null;
}
function onDocumentClick(event: MouseEvent) {
  if (!(event.target as HTMLElement).closest('.pg-menu-anchor')) {
    closeMenus();
  }
}
onMounted(() => document.addEventListener('click', onDocumentClick));
onBeforeUnmount(() => {
  document.removeEventListener('click', onDocumentClick);
  if (debounceTimer) clearTimeout(debounceTimer);
  if (finishedFadeTimer) clearTimeout(finishedFadeTimer);
  if (startupTimer) clearTimeout(startupTimer);
});

// Upstream contract: Theme Showcase first, then `Group · Name` sorted labels.
const templateOptions = computed(() => playgroundTemplateMenu());

async function pickTemplate(id: string) {
  const template = getPortedTemplate(id);
  if (!template) return;
  try {
    code.value = await template.loadSource();
  } catch {
    /* leave the buffer unchanged when a template fails to load */
  }
  closeMenus();
}

function pickTheme(value: string) {
  themeName.value = value;
  selectedTheme.value = value;
  closeMenus();
}

// ———————— Format ————————

function formatCode() {
  monacoRef.value?.format();
}

// ———————— Export ————————

const copied = ref(false);
async function copyShareUrl() {
  writeShareUrl(code.value);
  try {
    await navigator.clipboard.writeText(window.location.href);
    copied.value = true;
    setTimeout(() => (copied.value = false), 2000);
  } catch {
    /* clipboard unavailable in some embeds */
  }
}

// Upstream: the export href derives from reactive state — a data: URL of the
// generated defineTheme source — built from the authored custom theme (or the
// seeded editor theme), minus tokens that still equal the defaults.
const exportThemeName = ref('');

const themeExport = computed(() => {
  const name = exportThemeName.value.trim();
  if (!name) {
    return null;
  }
  const activeTheme = customThemeSnapshot.value ?? editorInitialTheme.value!;
  const source = generateThemeCode(
    name,
    {...activeTheme.tokens},
    tokenDefaults as Record<string, string>,
    14,
    1.2,
    [],
    (activeTheme.components ?? {}) as Record<string, unknown>,
  );
  return {
    filename: `${name}-theme.ts`,
    href: `data:text/typescript;charset=utf-8,${encodeURIComponent(source)}`,
  };
});

const downloadLinkRef = ref<HTMLAnchorElement | null>(null);
function downloadTheme() {
  downloadLinkRef.value?.click();
}

// ———————— Misc ————————

function rebuild() {
  startupFailed.value = false;
  previewError.value = null;
  markBuilding();
  restart();
}
</script>

<template>
  <AppShell
    class="pg-appshell"
    variant="section"
    height="fill"
    :content-padding="0"
    :mobile-nav="isMobile ? false : {}">
    <!-- Out-of-flow community notice (compare hides .site-port-banner). -->
    <div class="site-port-banner pg-port-banner" role="note">
      <p class="site-port-banner__inner">
        <span class="site-port-banner__full">This is a community Vue 3 port of Meta’s open source <a href="https://astryx.atmeta.com/" target="_blank" rel="noopener noreferrer">Astryx</a> design system. It is not affiliated with Meta.</span>
        <span class="site-port-banner__short">Community Vue 3 port of <a href="https://astryx.atmeta.com/" target="_blank" rel="noopener noreferrer">Astryx</a>. Not affiliated with Meta.</span>
      </p>
    </div>
    <template #sideNav>
      <SideNav
        class="pg-side-nav"
        :collapsible="{isCollapsed: true, hasButton: false}">
        <template #header>
          <SideNavHeading heading="Home" heading-href="#/">
            <template #icon><span class="pg-brand-mark" v-html="BRAND_MARK" /></template>
          </SideNavHeading>
        </template>
        <SideNavSection title="Playground views" is-header-hidden>
          <SideNavItem
            label="Code Editor"
            :is-selected="activeTab === 'code'"
            :on-click="selectCodeView">
            <template #icon><Code2Icon :size="16" /></template>
          </SideNavItem>
          <SideNavItem
            label="Theme Editor"
            :is-selected="activeTab === 'theme'"
            :on-click="selectThemeView">
            <template #icon><PaletteIcon :size="16" /></template>
          </SideNavItem>
        </SideNavSection>
      </SideNav>
    </template>
  <div class="pg-shell" :class="{'pg-shell--fullscreen': fullscreen}">
    <!-- Official mobile chrome is AppShell topNav. We render the same TopNav
         in-flow so desktop AppShell stays headerless (official has no topNav
         on desktop). -->
    <div v-if="isMobile" class="pg-mobile-top">
      <TopNav label="Playground navigation">
        <template #heading>
          <TopNavHeading heading-href="#/" logo-label="Astryx">
            <template #logo><span class="pg-brand-mark" v-html="BRAND_MARK" /></template>
          </TopNavHeading>
        </template>
        <template #centerContent>
          <TabList :value="mobileTab" size="sm" aria-label="Playground views" @update:value="handleMobileTabChange">
            <Tab value="preview" label="Preview" is-label-hidden>
              <template #icon><MonitorIcon :size="14" /></template>
            </Tab>
            <Tab value="code" label="Code" is-label-hidden>
              <template #icon><Code2Icon :size="14" /></template>
            </Tab>
            <Tab value="theme" label="Theme" is-label-hidden>
              <template #icon><PaletteIcon :size="14" /></template>
            </Tab>
          </TabList>
        </template>
        <template #endContent>
          <Button :label="copied ? '✓ Copied' : 'Share'" variant="primary" size="md" @click="copyShareUrl" />
        </template>
      </TopNav>
    </div>
    <div class="pg-body">
    <!-- ———————— Left panel: editor ———————— -->
    <div
      class="pg-left"
      :style="{width: fullscreen || isMobile ? '100%' : `${leftWidth}px`}"
      v-show="showEditorPanel && !fullscreen">
      <div class="pg-left-header" :class="{'pg-left-header--mobile': isMobile}" :style="isMobile ? {justifyContent: 'flex-end'} : undefined" v-if="!isMobile || activeTab === 'code'">
        <!-- Official: desktop has the Playground title; mobile has format only. -->
        <h3 v-if="!isMobile" class="pg-title">Playground</h3>
        <div class="pg-left-header-actions">
          <!-- Upstream's Format action is icon-only (aria-label + tooltip). -->
          <button type="button" class="pg-chrome-button" title="Format code" aria-label="Format code" :disabled="activeTab !== 'code'" @click="formatCode">
            <WandSparklesIcon :size="16" />
          </button>

          <div v-if="!isMobile" class="pg-menu-anchor">
            <button type="button" class="pg-chrome-button" @click.stop="toggleMenu('themes')">
              <PaletteIcon :size="16" />
              <span>Themes</span>
              <ChevronDownIcon :size="16" />
            </button>
            <div v-if="openMenu === 'themes'" class="pg-menu" role="menu">
              <button
                v-for="option in PLAYGROUND_THEME_OPTIONS"
                :key="option.value"
                type="button"
                class="pg-menu-item"
                :class="{'pg-menu-item--active': selectedTheme === option.value}"
                role="menuitem"
                @click="pickTheme(option.value)">
                {{ option.label }}
              </button>
            </div>
          </div>

          <div v-if="!isMobile" class="pg-menu-anchor">
            <button type="button" class="pg-chrome-button" @click.stop="toggleMenu('templates')">
              <Code2Icon :size="16" />
              <span>Templates</span>
              <ChevronDownIcon :size="16" />
            </button>
            <div v-if="openMenu === 'templates'" class="pg-menu pg-menu--scroll" role="menu">
              <button
                v-for="option in templateOptions"
                :key="option.id"
                type="button"
                class="pg-menu-item"
                role="menuitem"
                @click="pickTemplate(option.id)">
                {{ option.title }}
              </button>
            </div>
          </div>
        </div>
      </div>

      <div v-show="activeTab === 'code'" class="pg-editor-pane">
        <MonacoEditor ref="monacoRef" v-model="code" :mode="props.mode ?? 'light'" />
      </div>

      <div v-show="activeTab === 'theme'" class="pg-theme-pane">
        <!-- Upstream: the editor stays mounted (hidden when inactive) so its
             token + scale state survives tab switches; `:key` remounts it on a
             Themes-menu pick so it re-populates from the selected theme. -->
        <ThemeEditor
          :key="selectedTheme"
          :mode="previewMode"
          :initial-theme="editorInitialTheme"
          :on-theme-change="postCustomTheme" />
      </div>
    </div>

    <!-- ———————— Divider ———————— -->
    <div
      v-show="!fullscreen && !isMobile"
      class="pg-divider"
      role="separator"
      aria-orientation="vertical"
      aria-label="Resize editor panel"
      :class="{'pg-divider--active': resizing}"
      @pointerdown="onDividerDown" />

    <!-- ———————— Right panel: preview ———————— -->
    <div class="pg-right" v-show="showPreviewPanel">
      <div v-if="!isMobile" class="pg-toolbar">
        <div class="pg-toolbar-group">
          <button
            type="button"
            class="pg-icon-button"
            :class="{'pg-icon-button--active': isTargeting}"
            :aria-pressed="isTargeting"
            aria-label="Target element"
            :title="isTargeting ? 'Exit targeting (Esc)' : 'Click to select an element'"
            @click="toggleTargeting">
            <CrosshairIcon :size="20" :color="isTargeting ? 'var(--color-icon-blue)' : undefined" />
          </button>
          <button
            type="button"
            class="pg-icon-button"
            :aria-label="previewMode === 'light' ? 'Switch to dark' : 'Switch to light'"
            :title="previewMode === 'light' ? 'Dark mode' : 'Light mode'"
            @click="previewMode = previewMode === 'dark' ? 'light' : 'dark'">
            <SunIcon v-if="previewMode === 'dark'" :size="20" />
            <MoonIcon v-else :size="20" />
          </button>

          <div class="pg-segmented" role="group" aria-label="Viewport size">
            <button
              type="button"
              class="pg-segment"
              :class="{'pg-segment--active': viewport === 'desktop'}"
              aria-label="Desktop"
              title="Desktop"
              @click="viewport = 'desktop'">
              <MonitorIcon :size="20" />
            </button>
            <button
              type="button"
              class="pg-segment"
              :class="{'pg-segment--active': viewport === 'phone'}"
              aria-label="Phone"
              title="Phone"
              @click="viewport = 'phone'">
              <SmartphoneIcon :size="20" />
            </button>
          </div>

          <button
            type="button"
            class="pg-icon-button"
            aria-label="Expand"
            title="Fullscreen preview"
            @click="fullscreen = !fullscreen">
            <Minimize2Icon v-if="fullscreen" :size="20" />
            <Maximize2Icon v-else :size="20" />
          </button>

        </div>

        <div class="pg-toolbar-group">
          <span
            class="pg-status"
            :class="{
              'pg-status--building': buildStatus === 'building',
              'pg-status--error': buildStatus === 'error',
              'pg-status--finished': finishedVisible,
            }">
            <span class="pg-status-dot" />
            <!-- Upstream labels: 'Building…' / 'Build finished' / error; the
                 idle state renders no status text at all. -->
            <span v-if="buildStatus === 'building'">Building…</span>
            <span v-else-if="buildStatus === 'error'">Error</span>
            <span v-else-if="finishedVisible">Build finished</span>
          </span>

          <button v-if="buildStatus === 'error'" type="button" class="pg-chrome-button" @click="rebuild">
            Rebuild
          </button>

          <div class="pg-menu-anchor">
            <button type="button" class="pg-export-button" @click.stop="toggleMenu('export')">
              <span>Export</span>
              <ExternalLinkIcon :size="16" />
            </button>
            <div v-if="openMenu === 'export'" class="pg-menu pg-menu--right pg-menu--export" role="menu">
              <!-- Upstream export popover content: Share Playground (readonly
                   URL + copy) and Export Theme File (name input + download),
                   then the docs link — rendered inside the shell's menu chrome. -->
              <div class="pg-export-section">
                <span class="pg-export-heading">Share Playground</span>
                <div class="pg-export-row">
                  <input class="pg-export-input" type="text" readonly aria-label="Share URL" :value="shareUrl" />
                  <button type="button" class="pg-export-icon-button" :aria-label="copied ? 'Copied' : 'Copy URL'" :title="copied ? 'Copied' : 'Copy URL'" @click="copyShareUrl">
                    <CheckIcon v-if="copied" :size="16" />
                    <CopyIcon v-else :size="16" />
                  </button>
                </div>
              </div>
              <div class="pg-export-section">
                <span class="pg-export-heading">Export Theme File</span>
                <div class="pg-export-row">
                  <input
                    class="pg-export-input"
                    type="text"
                    aria-label="Theme name"
                    placeholder="Enter theme name"
                    :value="exportThemeName"
                    @input="exportThemeName = ($event.target as HTMLInputElement).value.replace(/[\s-]/g, '')" />
                  <button
                    type="button"
                    class="pg-export-icon-button"
                    aria-label="Download theme"
                    title="Download theme"
                    :disabled="themeExport == null"
                    @click="downloadTheme">
                    <DownloadIcon :size="16" />
                  </button>
                  <a
                    v-if="themeExport"
                    ref="downloadLinkRef"
                    class="pg-hidden"
                    :href="themeExport.href"
                    :download="themeExport.filename"
                    aria-hidden="true"
                    tabindex="-1">Download theme file</a>
                </div>
                <a class="pg-export-link" href="#/docs/theme" @click="closeMenus">Learn about using themes</a>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div v-if="previewError" class="pg-error-banner">
        <pre class="pg-error-text">{{ previewError }}</pre>
      </div>

      <Text type="supporting" color="secondary" class="pg-preview-notice">
        Ephemeral preview: no local storage or parent-page access.
        Reloading or navigating the preview resets runtime state, then
        restores your code and theme.
      </Text>

      <PreviewStage
        v-if="frame"
        :key="frame.key"
        :src="frame.src"
        :generation="frame.key"
        :viewport="isMobile ? 'phone' : viewport"
        :fullscreen="fullscreen"
        :resizing="resizing"
        @frame-load="handleFrameLoad"
        @frame-mounted="attachFrame" />
    </div>
    </div>
  </div>
  </AppShell>
</template>

<style scoped>
.pg-appshell {
  min-height: 100dvh;
  height: 100dvh;
}
.pg-appshell :deep(.astryx-app-shell),
.pg-appshell :deep(.astryx-app-shell-content),
.pg-appshell :deep(.astryx-app-shell-layout-content) {
  min-height: 100%;
  height: 100%;
}
.pg-port-banner {
  /* In-flow, above the playground chrome: fixed positioning overlaid the
     editor toolbar and swallowed its clicks. */
  position: relative;
  z-index: 1;
  flex-shrink: 0;
}
.pg-brand-mark {
  display: block;
  width: 24px;
  height: 24px;
  color: var(--astryx-color-brand, var(--color-brand));
}
.pg-brand-mark :deep(svg) {
  display: block;
  width: 24px;
  height: 24px;
}
.pg-shell {
  display: flex;
  flex-direction: column;
  min-height: 0;
  /* Official playground AppShell is full-viewport; no 48px site TopNav. */
  height: 100%;
  margin-block-start: 0;
  overflow: hidden;
}
.pg-mobile-top {
  flex-shrink: 0;
}
.pg-body {
  display: flex;
  flex: 1;
  min-height: 0;
  min-width: 0;
}
.pg-left-header--mobile {
  justify-content: flex-end;
}
.pg-preview-notice {
  flex-shrink: 0;
  padding-inline: var(--spacing-4, 16px);
  padding-block-end: var(--spacing-2, 8px);
}
.pg-export-button {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 32px;
  padding-inline: 12px 10px;
  border: 0;
  border-radius: 999px;
  background: var(--astryx-color-background-primary, #1a1a1a);
  color: var(--astryx-color-text-on-primary, #fff);
  font: inherit;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
}
.pg-export-button:hover {
  filter: brightness(1.08);
}

/* ———————— Left panel ———————— */

.pg-left {
  display: flex;
  flex-direction: column;
  min-width: 0;
  flex-shrink: 0;
  border-inline-end: 1px solid var(--astryx-color-border-secondary, rgba(0, 0, 0, 0.1));
  background: var(--astryx-color-surface-default, #fff);
}

.pg-left-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  padding: 0.5rem 0.75rem;
  border-block-end: 1px solid var(--astryx-color-border-secondary, rgba(0, 0, 0, 0.1));
}

.pg-title {
  margin: 0;
  font-size: 0.875rem;
  font-weight: 600;
  color: var(--astryx-color-text-primary, inherit);
}

.pg-left-header-actions {
  display: flex;
  align-items: center;
  gap: 0.25rem;
}

.pg-editor-pane {
  flex: 1;
  min-height: 0;
  display: flex;
}

.pg-theme-pane {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
}

.pg-menu--export {
  width: 19rem;
  padding: 0.75rem;
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.pg-export-section {
  display: flex;
  flex-direction: column;
  gap: 0.375rem;
}

.pg-export-heading {
  font-size: 0.8125rem;
  font-weight: 600;
}

.pg-export-row {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.pg-export-input {
  flex: 1;
  min-width: 0;
  font: inherit;
  font-size: 0.75rem;
  padding: 0.3125rem 0.5rem;
  border: 1px solid var(--astryx-color-border-secondary, rgba(0, 0, 0, 0.15));
  border-radius: var(--astryx-corner-radius-sm, 0.25rem);
  background: var(--astryx-color-surface-default, #fff);
  color: inherit;
}

.pg-export-icon-button {
  appearance: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 1.75rem;
  height: 1.75rem;
  border: 1px solid var(--astryx-color-border-secondary, rgba(0, 0, 0, 0.15));
  border-radius: var(--astryx-corner-radius-sm, 0.25rem);
  background: var(--astryx-color-surface-default, #fff);
  color: inherit;
  cursor: pointer;
  flex-shrink: 0;
}

.pg-export-icon-button:disabled {
  opacity: 0.4;
  cursor: default;
}

.pg-export-link {
  font-size: 0.75rem;
  color: var(--astryx-color-accent-default, var(--color-accent));
  text-decoration: underline;
}

.pg-hidden {
  display: none;
}

/* ———————— Divider ———————— */

.pg-divider {
  width: 5px;
  cursor: col-resize;
  flex-shrink: 0;
  background: transparent;
  transition: background 120ms;
  touch-action: none;
}

.pg-divider:hover,
.pg-divider--active {
  background: var(--astryx-color-accent-default, #6e56cf);
}

/* ———————— Right panel ———————— */

.pg-right {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  background: var(--astryx-color-background-muted, var(--color-background-muted, rgba(0, 0, 0, 0.02)));
}

.pg-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  padding: 0.375rem 0.75rem;
  border-block-end: 1px solid var(--astryx-color-border-secondary, rgba(0, 0, 0, 0.1));
  background: var(--astryx-color-surface-default, #fff);
}

.pg-toolbar-group {
  display: flex;
  align-items: center;
  gap: 0.375rem;
}

.pg-icon-button {
  appearance: none;
  border: 0;
  background: none;
  font: inherit;
  color: inherit;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 1.75rem;
  height: 1.75rem;
  border-radius: var(--astryx-corner-radius-md, 0.375rem);
  cursor: pointer;
}

.pg-icon-button:hover {
  background: var(--astryx-color-surface-secondary, rgba(0, 0, 0, 0.05));
}

.pg-segmented {
  display: inline-flex;
  border: 1px solid var(--astryx-color-border-secondary, rgba(0, 0, 0, 0.12));
  border-radius: var(--astryx-corner-radius-md, 0.375rem);
  overflow: hidden;
}

.pg-segment {
  appearance: none;
  border: 0;
  background: none;
  font: inherit;
  color: inherit;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 1.75rem;
  height: 1.5rem;
  cursor: pointer;
}

.pg-segment--active {
  background: var(--astryx-color-accent-default, #6e56cf);
  color: var(--astryx-color-accent-contrast, #fff);
}

.pg-chrome-button {
  appearance: none;
  border: 1px solid var(--astryx-color-border-secondary, rgba(0, 0, 0, 0.12));
  background: none;
  font: inherit;
  font-size: 0.75rem;
  color: inherit;
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  padding: 0.25rem 0.5rem;
  border-radius: var(--astryx-corner-radius-md, 0.375rem);
  cursor: pointer;
}

.pg-chrome-button:hover {
  background: var(--astryx-color-surface-secondary, rgba(0, 0, 0, 0.05));
}

.pg-status {
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
  font-size: 0.75rem;
  color: var(--astryx-color-text-secondary, #555);
  padding-inline-end: 0.25rem;
}

.pg-status-dot {
  width: 0.5rem;
  height: 0.5rem;
  border-radius: 50%;
  background: var(--astryx-color-text-tertiary, #999);
}

.pg-status--building .pg-status-dot {
  background: var(--astryx-color-info-default, #0077cc);
  animation: pg-pulse 1s ease-in-out infinite;
}

.pg-status--finished .pg-status-dot {
  background: var(--astryx-color-success-default, #1a7f37);
}

.pg-status--error .pg-status-dot {
  background: var(--astryx-color-error-default, #cc0000);
}

@keyframes pg-pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.3; }
}

/* ———————— Menus ———————— */

.pg-menu-anchor {
  position: relative;
}

.pg-menu {
  position: absolute;
  inset-block-start: calc(100% + 4px);
  inset-inline-start: 0;
  z-index: 40;
  min-width: 11rem;
  background: var(--astryx-color-surface-default, #fff);
  border: 1px solid var(--astryx-color-border-secondary, rgba(0, 0, 0, 0.12));
  border-radius: var(--astryx-corner-radius-md, 0.375rem);
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.12);
  padding: 0.25rem;
}

.pg-menu--right {
  inset-inline-start: auto;
  inset-inline-end: 0;
}

.pg-menu--scroll {
  max-height: 20rem;
  overflow-y: auto;
}

.pg-menu-item {
  appearance: none;
  border: 0;
  background: none;
  font: inherit;
  font-size: 0.8125rem;
  color: inherit;
  display: flex;
  align-items: center;
  gap: 0.375rem;
  width: 100%;
  text-align: start;
  padding: 0.375rem 0.5rem;
  border-radius: var(--astryx-corner-radius-sm, 0.25rem);
  cursor: pointer;
  white-space: nowrap;
}

.pg-menu-item:hover {
  background: var(--astryx-color-surface-secondary, rgba(0, 0, 0, 0.05));
}

.pg-menu-item--active {
  font-weight: 600;
  color: var(--astryx-color-accent-default, #6e56cf);
}

/* ———————— Error / notice ———————— */

.pg-error-banner {
  border-block-end: 1px solid var(--astryx-color-error-default, #cc0000);
  background: color-mix(in srgb, var(--astryx-color-error-default, #cc0000) 8%, transparent);
  max-height: 10rem;
  overflow: auto;
}

.pg-error-text {
  margin: 0;
  padding: 0.5rem 0.75rem;
  font-family: ui-monospace, monospace;
  font-size: 0.75rem;
  color: var(--astryx-color-error-default, #cc0000);
  white-space: pre-wrap;
}

/* ———————— Fullscreen ———————— */

.pg-shell--fullscreen .pg-right {
  background: var(--astryx-color-surface-default, #fff);
}
</style>
