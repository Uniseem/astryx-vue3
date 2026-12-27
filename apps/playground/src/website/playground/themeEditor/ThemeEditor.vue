<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Vue replication of apps/docsite/src/app/playground/themeEditor/ThemeEditor.tsx

/**
 * @file ThemeEditor.vue
 * @input optional seed theme + the playground's light/dark mode
 * @output the theme editor's left-panel content (tab strip + scrollable body)
 * @position Playground — the Theme tab's editor, rendered in the left panel.
 *
 * A self-contained theme editor: it owns the token + scale state, renders the
 * Theme/Components/Tokens tab strip and body, and reports the composed theme upward
 * via onThemeChange so the playground can push it to the live preview iframe.
 */
import {computed, onMounted, ref, watch} from 'vue';
import {TabList, Tab} from '@syntrofic/core/TabList';
import {VStack, StackItem} from '@syntrofic/core/Stack';
import {
  defineTheme,
  expandTypeScale,
  expandRadiusScale,
  colorDefaults,
  spacingDefaults,
  radiusDefaults,
  typographyDefaults,
  textSizeDefaults,
  fontWeightDefaults,
  typeScaleDefaults,
  sizeDefaults,
  shadowDefaults,
  durationDefaults,
  easeDefaults,
} from '@syntrofic/core/theme';
import type {DefinedTheme} from '@syntrofic/core/theme';
import BaseStylesPanel from './BaseStylesPanel.vue';
import ComponentTokensPanel, {type CustomOverride} from './ComponentTokensPanel.vue';
import RawTokensPanel from './RawTokensPanel.vue';
import {
  UNIFIED_PRESETS,
  COMPONENT_VAR_NAMES,
  GOOGLE_FONTS_URL,
} from './constants';
import {
  buildComponentOverrides,
  buildSpacingScale,
  mergeComponentStyleMaps,
} from './helpers';

const ALL_DEFAULTS: Record<string, string> = {
  ...colorDefaults,
  ...spacingDefaults,
  ...radiusDefaults,
  ...typographyDefaults,
  ...textSizeDefaults,
  ...fontWeightDefaults,
  ...typeScaleDefaults,
  ...sizeDefaults,
  ...shadowDefaults,
  ...durationDefaults,
  ...easeDefaults,
};

const props = defineProps<{
  /** Light/dark mode, owned by the playground so editor + preview stay in sync. */
  mode: 'light' | 'dark';
  /** Optional theme to seed the editor's token + component state from. */
  initialTheme?: {tokens: Record<string, string>; components?: unknown};
  /** Called whenever the composed theme changes so the parent can apply it. */
  onThemeChange?: (theme: DefinedTheme) => void;
}>();

const emit = defineEmits<{
  themeChange: [theme: DefinedTheme];
}>();

function reportTheme(theme: DefinedTheme): void {
  props.onThemeChange?.(theme);
  emit('themeChange', theme);
}

const tokens = ref<Record<string, string>>({
  ...ALL_DEFAULTS,
  ...props.initialTheme?.tokens,
});
// Component-level overrides from the seeded theme. Kept separate from token
// state so they form the base layer that token + custom overrides compose on.
const baseComponents = (props.initialTheme?.components ?? {}) as Record<string, unknown>;
const panelTab = ref<'theme' | 'components' | 'tokens'>('theme');
const typeScaleBase = ref(14);
const typeScaleRatio = ref(1.2);
const radiusBase = ref(4);
const spacingBase = ref(4);
const sizeBase = ref(32);
const durationStep = ref(1);
// A unified preset is only "active" once the user explicitly applies one.
const activePreset = ref<string | null>(null);
const customOverrides = ref<CustomOverride[]>([]);

const currentTheme = computed<DefinedTheme>(() => {
  const coreTokens: Record<string, string> = {};
  const componentTokens: Record<string, string> = {};
  for (const [key, value] of Object.entries(tokens.value)) {
    if (COMPONENT_VAR_NAMES.has(key)) {
      componentTokens[key] = value;
    } else {
      coreTokens[key] = value;
    }
  }
  const customMap: Record<string, {base: Record<string, string>}> = {};
  for (const override of customOverrides.value) {
    customMap[override.component] ??= {base: {}};
    customMap[override.component]!.base[override.property] = override.value;
  }
  // Layer order: seeded component overrides (base) → token-derived overrides
  // → freeform custom overrides. Later layers win at the leaf level.
  const components = mergeComponentStyleMaps(
    baseComponents,
    buildComponentOverrides(componentTokens),
    customMap,
  ) as DefinedTheme['components'];
  return defineTheme({name: 'custom', tokens: coreTokens, components});
});

// Report the composed theme upward so the playground can push it to the
// preview iframe whenever tokens or overrides change.
watch(
  currentTheme,
  theme => {
    reportTheme(theme);
  },
  {immediate: true},
);

function handleTokenChange(name: string, value: string): void {
  tokens.value = {...tokens.value, [name]: value};
}

function applyTypeScale(base: number, ratio: number): void {
  activePreset.value = null;
  typeScaleBase.value = base;
  typeScaleRatio.value = ratio;
  tokens.value = {...tokens.value, ...expandTypeScale({base, ratio})};
}

function applySpacingScale(base: number): void {
  activePreset.value = null;
  spacingBase.value = base;
  tokens.value = {...tokens.value, ...buildSpacingScale(base)};
}

function applySizeScale(base: number): void {
  activePreset.value = null;
  sizeBase.value = base;
  tokens.value = {
    ...tokens.value,
    '--size-element-sm': `${base - 4}px`,
    '--size-element-md': `${base}px`,
    '--size-element-lg': `${base + 4}px`,
  };
}

function applyRadiusScale(base: number): void {
  activePreset.value = null;
  radiusBase.value = base;
  tokens.value = {
    ...tokens.value,
    ...expandRadiusScale({base, multiplier: 1}),
  };
}

function applyDurationScale(multiplier: number): void {
  durationStep.value = multiplier;
  const defaults: Record<string, number> = {
    '--duration-fast-min': 130,
    '--duration-fast': 175,
    '--duration-fast-max': 230,
    '--duration-medium-min': 310,
    '--duration-medium': 410,
    '--duration-medium-max': 550,
    '--duration-slow-min': 730,
    '--duration-slow': 975,
    '--duration-slow-max': 1300,
  };
  const patch: Record<string, string> = {};
  for (const [key, base] of Object.entries(defaults)) {
    patch[key] = `${Math.round(base / multiplier)}ms`;
  }
  tokens.value = {...tokens.value, ...patch};
}

function applyUnifiedPreset(presetKey: string): void {
  const p = UNIFIED_PRESETS[presetKey as keyof typeof UNIFIED_PRESETS];
  if (!p) {
    return;
  }
  activePreset.value = presetKey;
  typeScaleBase.value = p.typeBase;
  typeScaleRatio.value = p.typeRatio;
  spacingBase.value = p.spacing;
  radiusBase.value = p.radius;
  sizeBase.value = p.sizeMd;
  tokens.value = {
    ...tokens.value,
    ...expandTypeScale({base: p.typeBase, ratio: p.typeRatio}),
    ...buildSpacingScale(p.spacing),
    ...expandRadiusScale({base: p.radius, multiplier: 1}),
    '--size-element-sm': `${p.sizeMd - p.spacing}px`,
    '--size-element-md': `${p.sizeMd}px`,
    '--size-element-lg': `${p.sizeMd + p.spacing}px`,
  };
}

function onPanelTabChange(value: string): void {
  panelTab.value = value as 'theme' | 'components' | 'tokens';
}

// Self-load theme fonts so the editor's controls render in the loaded theme's
// typeface even when used standalone. Upstream inlines an @import <style> tag;
// a once-per-document <link> is the Vue-safe equivalent (same effect: the
// fonts become available document-wide).
let fontsLinkInjected = false;
onMounted(() => {
  if (fontsLinkInjected) {
    return;
  }
  fontsLinkInjected = true;
  if (document.querySelector('link[data-te-fonts]')) {
    return;
  }
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = GOOGLE_FONTS_URL;
  link.dataset.teFonts = '';
  document.head.appendChild(link);
});
</script>

<template>
  <VStack class="te-root">
    <TabList
      has-divider
      :value="panelTab"
      @change="onPanelTabChange">
      <Tab value="theme" label="Base Styles" />
      <Tab value="components" label="Components" />
      <Tab value="tokens" label="Advanced" />
    </TabList>

    <StackItem size="fill" class="te-body">
      <BaseStylesPanel
        v-if="panelTab === 'theme'"
        :tokens="tokens"
        :mode="mode"
        :type-scale-base="typeScaleBase"
        :type-scale-ratio="typeScaleRatio"
        :radius-base="radiusBase"
        :spacing-base="spacingBase"
        :size-base="sizeBase"
        :duration-step="durationStep"
        :active-preset="activePreset"
        :on-token-change="handleTokenChange"
        :on-apply-type-scale="applyTypeScale"
        :on-apply-radius-scale="applyRadiusScale"
        :on-apply-spacing-scale="applySpacingScale"
        :on-apply-size-scale="applySizeScale"
        :on-apply-duration-scale="applyDurationScale"
        :on-apply-unified-preset="applyUnifiedPreset" />
      <ComponentTokensPanel
        v-if="panelTab === 'components'"
        :tokens="tokens"
        :on-token-change="handleTokenChange"
        :custom-overrides="customOverrides"
        :on-custom-overrides-change="(overrides) => (customOverrides = overrides)"
        :base-components="baseComponents" />
      <RawTokensPanel
        v-if="panelTab === 'tokens'"
        :tokens="tokens"
        :mode="mode"
        :on-change="handleTokenChange" />
    </StackItem>
  </VStack>
</template>

<style scoped>
.te-root {
  flex: 1;
  min-height: 0;
  overflow: hidden;
}
.te-body {
  flex: 1;
  overflow: auto;
  padding: var(--spacing-4);
}
</style>
