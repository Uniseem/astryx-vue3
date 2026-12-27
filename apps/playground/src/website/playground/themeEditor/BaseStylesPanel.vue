<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Vue replication of apps/docsite/src/app/playground/themeEditor/BaseStylesPanel.tsx

/**
 * @file BaseStylesPanel.vue
 * @input editor tokens + scale bases + preset state + apply handlers
 * @output the Base Styles tab: colors, unified presets, typography controls,
 *   radius/spacing/size/duration scale controls with concentricity warnings
 * @position playground/themeEditor — the Theme tab's primary panel.
 */
import {computed} from 'vue';
import {Text} from '@syntrofic/core/Text';
import {VStack} from '@syntrofic/core/Stack';
import {Grid} from '@syntrofic/core/Grid';
import {Selector} from '@syntrofic/core/Selector';
import {Banner} from '@syntrofic/core/Banner';
import {SelectableCard} from '@syntrofic/core/SelectableCard';
import {expandRadiusScale, expandTypeScale} from '@syntrofic/core/theme';
import ColorSwatch from './ColorSwatch.vue';
import ScaleControl from './ScaleControl.vue';
import {FONT_OPTIONS, RATIO_OPTIONS, UNIFIED_PRESETS} from './constants';
import {getConcentricityWarning, spacingToPx} from './helpers';

const props = defineProps<{
  tokens: Record<string, string>;
  mode: 'light' | 'dark';
  typeScaleBase: number;
  typeScaleRatio: number;
  radiusBase: number;
  spacingBase: number;
  sizeBase: number;
  durationStep: number;
  activePreset: string | null;
  onTokenChange: (name: string, value: string) => void;
  onApplyTypeScale: (base: number, ratio: number) => void;
  onApplyRadiusScale: (base: number) => void;
  onApplySpacingScale: (base: number) => void;
  onApplySizeScale: (base: number) => void;
  onApplyDurationScale: (multiplier: number) => void;
  onApplyUnifiedPreset: (key: string) => void;
}>();

// ---------------------------------------------------------------------------
// Reflect the active token values in the typography controls. Fonts map
// directly to a token; the type scale ratio is derived from the raw
// --font-size-* tokens (present only when a theme customizes its scale).
// ---------------------------------------------------------------------------
function fontValue(token: string): string | undefined {
  return FONT_OPTIONS.some(o => o.value === props.tokens[token])
    ? props.tokens[token]
    : undefined;
}

const baseRem = computed(() => parseFloat(props.tokens['--font-size-base'] ?? ''));
const lgRem = computed(() => parseFloat(props.tokens['--font-size-lg'] ?? ''));
const tokenTypeRatio = computed(() =>
  Number.isFinite(baseRem.value) && Number.isFinite(lgRem.value) && baseRem.value > 0
    ? lgRem.value / baseRem.value
    : null,
);
const tokenTypeBase = computed(() =>
  Number.isFinite(baseRem.value) && baseRem.value > 0
    ? Math.round(baseRem.value * 16)
    : props.typeScaleBase,
);
const matchedRatio = computed(() =>
  tokenTypeRatio.value != null
    ? RATIO_OPTIONS.find(o => Math.abs(o.value - tokenTypeRatio.value!) < 0.02)
    : undefined,
);

// The scale controls below only show a value when the seeded theme's tokens
// actually follow the generator algorithm. A theme can ship hand-tuned tokens
// that don't fit any base — then the match is null and the control renders
// "unset" so it never implies a base the theme isn't really using.

// Type size — matches when the raw font-size ramp follows the geometric
// scale for the derived base + nearest standard ratio.
const typeSizeMatch = computed(() => {
  if (tokenTypeRatio.value == null || !matchedRatio.value) {
    return null;
  }
  const expected = expandTypeScale({
    base: tokenTypeBase.value,
    ratio: matchedRatio.value.value,
  });
  const keys = [
    '--font-size-xs',
    '--font-size-sm',
    '--font-size-base',
    '--font-size-lg',
    '--font-size-xl',
    '--font-size-2xl',
  ];
  return keys.every(k => props.tokens[k] === expected[k]) ? tokenTypeBase.value : null;
});

// Corner radius — linear scale anchored on --radius-inner (= base).
const radiusMatch = computed(() => {
  const inner = parseInt(props.tokens['--radius-inner'] ?? '', 10);
  if (!Number.isFinite(inner)) {
    return null;
  }
  const expected = expandRadiusScale({base: inner, multiplier: 1});
  const keys = [
    '--radius-inner',
    '--radius-element',
    '--radius-container',
    '--radius-page',
  ];
  return keys.every(k => props.tokens[k] === expected[k]) ? inner : null;
});

// Spacing — linear scale where step N = base × N (base = --spacing-1), read
// in px whether a step is written in rem (the defaults) or px (a theme).
const spacingMatch = computed(() => {
  const base = spacingToPx(props.tokens['--spacing-1']);
  if (!Number.isFinite(base)) {
    return null;
  }
  const steps: Record<string, number> = {
    '--spacing-0': 0,
    '--spacing-0-5': 0.5,
    '--spacing-1': 1,
    '--spacing-1-5': 1.5,
    '--spacing-2': 2,
    '--spacing-3': 3,
    '--spacing-4': 4,
    '--spacing-5': 5,
    '--spacing-6': 6,
    '--spacing-7': 7,
    '--spacing-8': 8,
    '--spacing-9': 9,
    '--spacing-10': 10,
    '--spacing-11': 11,
    '--spacing-12': 12,
  };
  const ok = Object.entries(steps).every(
    ([k, step]) => spacingToPx(props.tokens[k]) === Math.round(base * step),
  );
  return ok ? base : null;
});

// Element size — md = base, sm = base − 4, lg = base + 4.
const sizeMatch = computed(() => {
  const md = parseInt(props.tokens['--size-element-md'] ?? '', 10);
  const sm = parseInt(props.tokens['--size-element-sm'] ?? '', 10);
  const lg = parseInt(props.tokens['--size-element-lg'] ?? '', 10);
  if (!Number.isFinite(md)) {
    return null;
  }
  return sm === md - 4 && lg === md + 4 ? md : null;
});

// Concentricity couples the radius and spacing bases. Warn — never block —
// when they diverge, reading the same values the two controls display. #958
const shownRadius = computed(() => radiusMatch.value ?? props.radiusBase);
const shownSpacing = computed(() => spacingMatch.value ?? props.spacingBase);
const radiusWarning = computed(() =>
  getConcentricityWarning('radius', shownRadius.value, shownSpacing.value),
);
const spacingWarning = computed(() =>
  getConcentricityWarning('spacing', shownRadius.value, shownSpacing.value),
);

const COLOR_TOKENS = [
  '--color-accent',
  '--color-neutral',
  '--color-background-card',
  '--color-background-surface',
  '--color-background-body',
  '--color-background-muted',
  '--color-text-primary',
] as const;

const FONT_FIELDS = [
  {token: '--font-family-heading', label: 'Heading Font'},
  {token: '--font-family-body', label: 'Body Font'},
] as const;

const typeScaleOptions = computed(() => [
  ...RATIO_OPTIONS.map(opt => ({
    value: String(opt.value),
    label: opt.label,
  })),
  ...(tokenTypeRatio.value != null && !matchedRatio.value
    ? [
        {
          value: 'custom',
          label: `Custom — ${tokenTypeRatio.value.toFixed(3)}`,
        },
      ]
    : []),
]);

const typeScaleValue = computed(() =>
  tokenTypeRatio.value == null
    ? undefined
    : matchedRatio.value
      ? String(matchedRatio.value.value)
      : 'custom',
);

function onTypeScaleChange(value: string | null): void {
  if (value != null && value !== 'custom') {
    props.onApplyTypeScale(tokenTypeBase.value, Number(value));
  }
}

// Preset card geometry: gap / corner radius differ per preset (upstream).
const presetKeys = Object.keys(UNIFIED_PRESETS) as Array<keyof typeof UNIFIED_PRESETS>;
function presetGap(key: string): number {
  return key === 'compact' ? 1 : key === 'default' ? 2 : key === 'comfortable' ? 3 : 4;
}
function presetCorner(key: string): number {
  return key === 'compact' ? 1 : key === 'default' ? 2 : key === 'comfortable' ? 3 : 5;
}
function presetTitle(key: string): string {
  return key.charAt(0).toUpperCase() + key.slice(1);
}

const typeSizeTooltip = computed(
  () =>
    `Geometric scale: size = round(base × ratio^step). Base = ${typeSizeMatch.value ?? props.typeScaleBase}px, ratio = ${props.typeScaleRatio.toFixed(3)}.`,
);
const radiusTooltip = computed(
  () =>
    `Linear scale: inner = ${shownRadius.value}px, element = ${shownRadius.value * 2}px, container = ${shownRadius.value * 3}px, page = ${Math.round(shownRadius.value * 7)}px.`,
);
const spacingTooltip = computed(
  () => `Linear scale: step N = ${shownSpacing.value}px × N.`,
);
const sizeTooltip = computed(
  () =>
    `sm = ${(sizeMatch.value ?? props.sizeBase) - 4}px, md = ${sizeMatch.value ?? props.sizeBase}px, lg = ${(sizeMatch.value ?? props.sizeBase) + 4}px.`,
);
const durationTooltip = computed(
  () =>
    `Speed multiplier for all motion. Current: ${props.durationStep}× (e.g. medium = ${Math.round(410 / props.durationStep)}ms).`,
);
</script>

<template>
  <VStack :gap="5">
    <!-- Color -->
    <VStack :gap="3">
      <Text type="label" color="secondary">Colors</Text>
      <VStack :gap="0">
        <ColorSwatch
          v-for="tokenName in COLOR_TOKENS"
          :key="tokenName"
          :token-name="tokenName"
          :value="tokens[tokenName] || ''"
          :on-change="onTokenChange"
          :mode="mode" />
      </VStack>
    </VStack>

    <!-- Presets -->
    <VStack :gap="3">
      <Text type="label" color="secondary">Preset</Text>
      <Grid :columns="4" :gap="2">
        <SelectableCard
          v-for="key in presetKeys"
          :key="key"
          :label="`${presetTitle(key)} preset`"
          :is-selected="activePreset === key"
          :padding="2"
          @change="() => onApplyUnifiedPreset(key)">
          <VStack :gap="1.5" hAlign="center">
            <svg :width="32" :height="32" viewBox="0 0 32 32">
              <rect
                :x="0"
                :y="0"
                :width="32"
                :height="8"
                :rx="presetCorner(key)"
                :fill="activePreset === key ? 'var(--color-accent)' : 'var(--color-text-disabled)'"
                :opacity="0.5" />
              <rect
                :x="0"
                :y="8 + presetGap(key)"
                :width="15 - presetGap(key) / 2"
                :height="32 - 8 - presetGap(key)"
                :rx="presetCorner(key)"
                :fill="activePreset === key ? 'var(--color-accent)' : 'var(--color-text-disabled)'" />
              <rect
                :x="15 + presetGap(key) / 2"
                :y="8 + presetGap(key)"
                :width="32 - 15 - presetGap(key) / 2"
                :height="(32 - 8 - presetGap(key) * 2) / 2"
                :rx="presetCorner(key)"
                :fill="activePreset === key ? 'var(--color-accent)' : 'var(--color-text-disabled)'"
                :opacity="0.7" />
              <rect
                :x="15 + presetGap(key) / 2"
                :y="8 + presetGap(key) + (32 - 8 - presetGap(key) * 2) / 2 + presetGap(key)"
                :width="32 - 15 - presetGap(key) / 2"
                :height="(32 - 8 - presetGap(key) * 2) / 2"
                :rx="presetCorner(key)"
                :fill="activePreset === key ? 'var(--color-accent)' : 'var(--color-text-disabled)'"
                :opacity="0.7" />
            </svg>
            <Text
              type="supporting"
              :color="activePreset === key ? 'primary' : 'secondary'">
              {{ presetTitle(key) }}
            </Text>
          </VStack>
        </SelectableCard>
      </Grid>
    </VStack>

    <!-- Typography -->
    <VStack :gap="4">
      <VStack :gap="3">
        <VStack v-for="field in FONT_FIELDS" :key="field.token" :gap="1">
          <Text type="label" color="secondary">{{ field.label }}</Text>
          <Selector
            :label="field.label"
            is-label-hidden
            size="sm"
            placeholder="Custom"
            :control-xstyle="{width: '100%'}"
            :options="FONT_OPTIONS"
            :value="fontValue(field.token)"
            @change="(val) => val != null && onTokenChange(field.token, val)" />
        </VStack>
        <VStack :gap="1">
          <Text type="label" color="secondary">Type Scale</Text>
          <Selector
            label="Type Scale"
            is-label-hidden
            size="sm"
            placeholder="Default"
            :control-xstyle="{width: '100%'}"
            :options="typeScaleOptions"
            :value="typeScaleValue"
            @change="onTypeScaleChange" />
        </VStack>
      </VStack>
      <ScaleControl
        label="Type Size"
        :tooltip="typeSizeTooltip"
        control-label="Type size"
        :options="[
          {label: 'S', value: '12'},
          {label: 'M', value: '14'},
          {label: 'L', value: '16'},
          {label: 'XL', value: '18'},
        ]"
        :toggle-value="typeSizeMatch != null ? String(typeSizeMatch) : null"
        :on-toggle="(v) => onApplyTypeScale(Number(v), typeScaleRatio)"
        :number-value="typeSizeMatch ?? null"
        :on-number="(v) => onApplyTypeScale(v, typeScaleRatio)"
        :min="10"
        :max="24"
        :step="1"
        units="px" />
    </VStack>

    <!-- Shape & Layout -->
    <VStack :gap="4">
      <VStack :gap="2">
        <ScaleControl
          label="Corner Radius"
          :tooltip="radiusTooltip"
          control-label="Radius"
          :options="[
            {label: 'S', value: '2'},
            {label: 'M', value: '4'},
            {label: 'L', value: '6'},
            {label: 'XL', value: '8'},
          ]"
          :toggle-value="radiusMatch != null ? String(radiusMatch) : null"
          :on-toggle="(v) => onApplyRadiusScale(Number(v))"
          :number-value="radiusMatch ?? null"
          :on-number="(v) => onApplyRadiusScale(v)"
          :min="0"
          :max="18"
          :step="2"
          units="px" />
        <Banner
          v-if="radiusWarning"
          status="warning"
          :title="radiusWarning.title"
          :description="radiusWarning.description" />
      </VStack>
      <VStack :gap="2">
        <ScaleControl
          label="Spacing"
          :tooltip="spacingTooltip"
          control-label="Spacing"
          :options="[
            {label: 'S', value: '2'},
            {label: 'M', value: '4'},
            {label: 'L', value: '6'},
            {label: 'XL', value: '8'},
          ]"
          :toggle-value="spacingMatch != null ? String(spacingMatch) : null"
          :on-toggle="(v) => onApplySpacingScale(Number(v))"
          :number-value="spacingMatch ?? null"
          :on-number="(v) => onApplySpacingScale(v)"
          :min="0"
          :max="16"
          :step="2"
          units="px" />
        <Banner
          v-if="spacingWarning"
          status="warning"
          :title="spacingWarning.title"
          :description="spacingWarning.description" />
      </VStack>
      <ScaleControl
        label="Element Size"
        :tooltip="sizeTooltip"
        control-label="Element size"
        :options="[
          {label: 'S', value: '28'},
          {label: 'M', value: '32'},
          {label: 'L', value: '40'},
          {label: 'XL', value: '48'},
        ]"
        :toggle-value="sizeMatch != null ? String(sizeMatch) : null"
        :on-toggle="(v) => onApplySizeScale(Number(v))"
        :number-value="sizeMatch ?? null"
        :on-number="(v) => onApplySizeScale(v)"
        :min="24"
        :max="56"
        :step="2"
        units="px" />
    </VStack>

    <!-- Motion -->
    <ScaleControl
      label="Duration"
      :tooltip="durationTooltip"
      control-label="Duration"
      :options="[
        {label: '0.5×', value: '0.5'},
        {label: '1×', value: '1'},
        {label: '1.5×', value: '1.5'},
        {label: '2×', value: '2'},
      ]"
      :toggle-value="String(durationStep)"
      :on-toggle="(v) => onApplyDurationScale(Number(v))"
      :number-value="durationStep"
      :on-number="(v) => onApplyDurationScale(Math.round(v * 10) / 10)"
      :min="0.5"
      :max="2"
      :step="0.1"
      units="×" />
  </VStack>
</template>
