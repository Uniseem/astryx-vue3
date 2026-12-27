<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Vue replication of apps/docsite/src/app/playground/themeEditor/ColorSwatch.tsx

/**
 * @file ColorSwatch.vue
 * @input token name + CSS color value (plain or light-dark()) + editor mode
 * @output swatch with overlaid native color picker + hex/alpha text input
 * @position playground/themeEditor — color token row editor.
 */
import {computed} from 'vue';
import {TextInput} from '@syntrofic/core/TextInput';
import TokenRow from './TokenRow.vue';
import {
  parseLightDark,
  parseColorWithAlpha,
  colorWithAlphaToString,
} from './helpers';

const props = defineProps<{
  tokenName: string;
  value: string;
  onChange: (tokenName: string, value: string) => void;
  mode: 'light' | 'dark';
}>();

const parsed = computed(() => parseLightDark(props.value));
const displayValue = computed(() =>
  parsed.value
    ? props.mode === 'light'
      ? parsed.value.light
      : parsed.value.dark
    : props.value,
);

const colorParsed = computed(() => parseColorWithAlpha(displayValue.value));
const hasColorPicker = computed(() => colorParsed.value !== null);

function handleColorChange(newHex: string, newAlpha?: number): void {
  const alpha = newAlpha ?? colorParsed.value?.alpha ?? 1;
  const newColor = colorWithAlphaToString(newHex, alpha);
  const pair = parsed.value;
  const newValue = pair
    ? props.mode === 'light'
      ? `light-dark(${newColor}, ${pair.dark})`
      : `light-dark(${pair.light}, ${newColor})`
    : newColor;
  props.onChange(props.tokenName, newValue);
}

function onNativeColorInput(event: Event): void {
  handleColorChange((event.target as HTMLInputElement).value);
}

const inputValue = computed(() =>
  hasColorPicker.value && colorParsed.value
    ? `${colorParsed.value.hex}  ${Math.round(colorParsed.value.alpha * 100)}%`
    : displayValue.value,
);

function onTextChange(val: string): void {
  const parts = val.trim().split(/\s+/);
  const hex = parts[0] || '';
  const pctStr = parts.find(p => p.endsWith('%'));
  const alpha = pctStr
    ? Math.min(100, Math.max(0, Number(pctStr.replace('%', '')))) / 100
    : (colorParsed.value?.alpha ?? 1);
  if (hex.startsWith('#') && hex.length >= 4) {
    handleColorChange(hex, alpha);
  } else {
    const pair = parsed.value;
    const newValue = pair
      ? props.mode === 'light'
        ? `light-dark(${val}, ${pair.dark})`
        : `light-dark(${pair.light}, ${val})`
      : val;
    props.onChange(props.tokenName, newValue);
  }
}
</script>

<template>
  <TokenRow :token-name="tokenName">
    <template #preview>
      <div
        class="te-swatch"
        :class="{'te-swatch--interactive': hasColorPicker}"
        :style="{backgroundColor: displayValue}">
        <input
          v-if="hasColorPicker && colorParsed"
          type="color"
          class="te-swatch__color-input"
          :value="colorParsed.hex"
          @input="onNativeColorInput" />
      </div>
    </template>
    <template #input>
      <TextInput
        :label="tokenName"
        is-label-hidden
        size="sm"
        :value="inputValue"
        :control-xstyle="{width: '120px'}"
        @change="onTextChange" />
    </template>
  </TokenRow>
</template>

<style scoped>
.te-swatch {
  width: 28px;
  height: 28px;
  border-radius: 6px;
  border-width: 1px;
  border-style: solid;
  border-color: var(--color-border);
  flex-shrink: 0;
  position: relative;
}
.te-swatch--interactive {
  cursor: pointer;
}
/* Native color input overlaid transparently on the swatch (Astryx has no color
   picker), so clicking the swatch opens the OS picker. */
.te-swatch__color-input {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  opacity: 0;
  cursor: pointer;
  border: none;
  padding: 0;
  z-index: 1;
}
</style>
