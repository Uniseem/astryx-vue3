<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Vue replication of apps/docsite/src/app/playground/themeEditor/RawTokensPanel.tsx

/**
 * @file RawTokensPanel.vue
 * @input editor tokens + mode + token-change sink
 * @output the Advanced tab: icon-only category toggle over raw token editors
 *   (color swatches, spacing bars, radius squares, type specimens, plain inputs)
 * @position playground/themeEditor — exhaustive raw token editing.
 */
import {computed, ref, type Component} from 'vue';
import {Text} from '@syntrofic/core/Text';
import {VStack} from '@syntrofic/core/Stack';
import {TextInput} from '@syntrofic/core/TextInput';
import {ToggleButton, ToggleButtonGroup} from '@syntrofic/core/ToggleButton';
import {
  PaletteOutline16Icon,
  FourRectangleGridOutline16Icon,
  FrameDashedOutline16Icon,
  BigALittleAOutline16Icon,
  AspectRatioOutline16Icon,
  SquareOutline16Icon,
  StopwatchOutline16Icon,
  BoltOutline16Icon,
} from './icons';
import {
  colorDefaults,
  spacingDefaults,
  radiusDefaults,
  typographyDefaults,
  textSizeDefaults,
  fontWeightDefaults,
  sizeDefaults,
  shadowDefaults,
  durationDefaults,
  easeDefaults,
} from '@syntrofic/core/theme';
import ColorSwatch from './ColorSwatch.vue';
import TokenRow from './TokenRow.vue';
import {COLOR_CATEGORIES, TYPOGRAPHY_CATEGORIES} from './constants';
import {spacingToPx} from './helpers';

const TOKEN_GROUPS = {
  colors: {label: 'Colors', tokens: colorDefaults},
  spacing: {label: 'Spacing', tokens: spacingDefaults},
  radius: {label: 'Radius', tokens: radiusDefaults},
  typography: {
    label: 'Typography',
    tokens: {...typographyDefaults, ...textSizeDefaults, ...fontWeightDefaults},
  },
  size: {label: 'Size', tokens: sizeDefaults},
  shadow: {label: 'Elevation', tokens: shadowDefaults},
  duration: {label: 'Duration', tokens: durationDefaults},
  easing: {label: 'Easing', tokens: easeDefaults},
} as const;

type TokenGroupKey = keyof typeof TOKEN_GROUPS;

const TOKEN_ICONS: Record<TokenGroupKey, Component> = {
  colors: PaletteOutline16Icon,
  spacing: FourRectangleGridOutline16Icon,
  radius: FrameDashedOutline16Icon,
  typography: BigALittleAOutline16Icon,
  size: AspectRatioOutline16Icon,
  shadow: SquareOutline16Icon,
  duration: StopwatchOutline16Icon,
  easing: BoltOutline16Icon,
};

const props = defineProps<{
  tokens: Record<string, string>;
  mode: 'light' | 'dark';
  onChange: (name: string, value: string) => void;
}>();

const activeGroup = ref<TokenGroupKey>('colors');
const groupKeys = Object.keys(TOKEN_GROUPS) as TokenGroupKey[];

function onGroupChange(value: unknown): void {
  if (typeof value === 'string') {
    activeGroup.value = value as TokenGroupKey;
  }
}

// Color categories, de-duplicated per category (upstream `seen` filter).
const colorCategories = computed(() =>
  Object.entries(COLOR_CATEGORIES).map(([category, tokenNames]) => {
    const seen = new Set<string>();
    return {
      category,
      tokenNames: tokenNames.filter(t => {
        if (seen.has(t)) {
          return false;
        }
        seen.add(t);
        return true;
      }),
    };
  }),
);

const typographyCategories = computed(() =>
  Object.entries(TYPOGRAPHY_CATEGORIES).map(([category, config]) => ({
    category,
    tokenNames: 'tokens' in config ? config.tokens : config,
  })),
);

function tokenNamesFor(group: 'spacing' | 'size' | 'radius' | 'shadow' | 'duration' | 'easing'): string[] {
  return Object.keys(TOKEN_GROUPS[group].tokens);
}

function spacingPreviewWidth(value: string): number {
  return Math.min(spacingToPx(value), 48);
}

function typographyPreviewStyle(tokenName: string, value: string): Record<string, string | number> {
  const isFont = tokenName.includes('font-') && !tokenName.includes('weight');
  const isSize = tokenName.includes('text-') && tokenName.includes('size');
  const isWeight = tokenName.includes('weight');
  return {
    fontSize: isSize ? value : '14px',
    fontWeight: isWeight ? value : 400,
    fontFamily: isFont ? value : 'inherit',
  };
}
</script>

<template>
  <VStack :gap="3">
    <div class="te-raw-scroll-x">
      <ToggleButtonGroup
        label="Token category"
        type="single"
        size="sm"
        :value="activeGroup"
        @change="(v) => onGroupChange(v)">
        <ToggleButton
          v-for="groupKey in groupKeys"
          :key="groupKey"
          :label="TOKEN_GROUPS[groupKey].label"
          :tooltip="TOKEN_GROUPS[groupKey].label"
          :value="groupKey"
          :is-icon-only="activeGroup !== groupKey">
          <template #icon>
            <component :is="TOKEN_ICONS[groupKey]" />
          </template>
        </ToggleButton>
      </ToggleButtonGroup>
    </div>

    <VStack :gap="1">
      <template v-if="activeGroup === 'colors'">
        <VStack v-for="entry in colorCategories" :key="entry.category" :gap="0">
          <Text
            type="label"
            color="primary"
            weight="semibold"
            class="te-raw-category-heading">
            {{ entry.category }}
          </Text>
          <ColorSwatch
            v-for="tokenName in entry.tokenNames"
            :key="tokenName"
            :token-name="tokenName"
            :value="tokens[tokenName] || ''"
            :on-change="onChange"
            :mode="mode" />
        </VStack>
      </template>

      <template v-if="activeGroup === 'spacing' || activeGroup === 'size'">
        <TokenRow
          v-for="tokenName in tokenNamesFor(activeGroup)"
          :key="tokenName"
          :token-name="tokenName">
          <template #preview>
            <div
              class="te-raw-spacing-preview"
              :style="{width: `${spacingPreviewWidth(tokens[tokenName] || '')}px`}" />
          </template>
          <template #input>
            <TextInput
              label="Value"
              is-label-hidden
              :value="tokens[tokenName] || ''"
              size="sm"
              :control-xstyle="{width: '80px'}"
              @change="(val) => props.onChange(tokenName, val)" />
          </template>
        </TokenRow>
      </template>

      <template v-if="activeGroup === 'radius'">
        <TokenRow
          v-for="tokenName in tokenNamesFor('radius')"
          :key="tokenName"
          :token-name="tokenName">
          <template #preview>
            <div
              class="te-raw-radius-preview"
              :style="{borderRadius: tokens[tokenName] || ''}" />
          </template>
          <template #input>
            <TextInput
              label="Value"
              is-label-hidden
              :value="tokens[tokenName] || ''"
              size="sm"
              :control-xstyle="{width: '80px'}"
              @change="(val) => props.onChange(tokenName, val)" />
          </template>
        </TokenRow>
      </template>

      <template v-if="activeGroup === 'typography'">
        <VStack v-for="entry in typographyCategories" :key="entry.category" :gap="2">
          <Text
            type="label"
            color="primary"
            weight="semibold"
            class="te-raw-category-heading">
            {{ entry.category }}
          </Text>
          <TokenRow
            v-for="tokenName in entry.tokenNames"
            :key="tokenName"
            :token-name="tokenName">
            <template #preview>
              <div
                class="te-raw-type-preview"
                :style="typographyPreviewStyle(tokenName, tokens[tokenName] || '')">
                Aa
              </div>
            </template>
            <template #input>
              <TextInput
                label="Value"
                is-label-hidden
                :value="tokens[tokenName] || ''"
                size="sm"
                :control-xstyle="{width: '200px'}"
                @change="(val) => props.onChange(tokenName, val)" />
            </template>
          </TokenRow>
        </VStack>
      </template>

      <template v-if="activeGroup === 'shadow' || activeGroup === 'duration' || activeGroup === 'easing'">
        <TokenRow
          v-for="tokenName in tokenNamesFor(activeGroup)"
          :key="tokenName"
          :token-name="tokenName">
          <template #input>
            <TextInput
              label="Value"
              is-label-hidden
              :value="tokens[tokenName] || ''"
              size="sm"
              :control-xstyle="{width: '200px'}"
              @change="(val) => props.onChange(tokenName, val)" />
          </template>
        </TokenRow>
      </template>
    </VStack>
  </VStack>
</template>

<style scoped>
.te-raw-scroll-x {
  overflow-x: auto;
}
.te-raw-category-heading {
  display: block;
  padding-top: var(--spacing-2);
  padding-bottom: var(--spacing-1);
}
.te-raw-spacing-preview {
  height: 24px;
  background-color: var(--color-accent);
  border-radius: 4px;
  flex-shrink: 0;
}
.te-raw-radius-preview {
  width: 32px;
  height: 32px;
  background-color: var(--color-accent);
  flex-shrink: 0;
}
.te-raw-type-preview {
  width: 48px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--color-text-primary);
  flex-shrink: 0;
}
</style>
