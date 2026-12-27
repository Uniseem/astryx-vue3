<script setup lang="ts">
/**
 * 移植上游 apps/docsite/src/components/docs/InlineSwatch.tsx + tokens/ColorSwatch.tsx。
 * `{@swatch <token> <mode>}` 标签在 /docs 正文、列表项和表格单元格中的呈现：
 * 一个装饰性色块（按标签模式绘制，含该模式的底色与边框，半透明色与表格一致），
 * 后跟大写 hex 的颜色值文本。
 */
import {computed} from 'vue';
import {Text} from '@syntrofic/core/Text';
import {swatchColors} from './swatchColors';

const props = defineProps<{
  token: string;
  mode: 'light' | 'dark';
}>();

// 色板表格位于 neutral 主题内：半径/间距/文本令牌取自该主题（上游 TABLE_TOKENS）。
// neutral 的 --radius-element 在 light 模式为 12px。
const TABLE_SWATCH_RADIUS = '12px';

const side = computed(() => (props.mode === 'dark' ? 1 : 0));
const color = computed(() => swatchColors[props.token]?.[side.value] ?? null);
const outline = computed(() => swatchColors['--color-border-gray']?.[side.value] ?? 'transparent');
const backdrop = computed(() => (props.mode === 'light' ? '#FFFFFF' : '#1C1C1E'));

/** 上游 hexInCapitals：hex 颜色大写，函数名与令牌名保持原样。 */
function hexInCapitals(value: string): string {
  return value.replace(/#[0-9a-f]{3,8}\b/gi, hex => hex.toUpperCase());
}
const valueText = computed(() => (color.value == null ? '' : hexInCapitals(color.value)));
</script>

<template>
  <span v-if="color != null" class="docs-inline-swatch">
    <span
      aria-hidden="true"
      class="docs-inline-swatch__frame"
      :style="{backgroundColor: backdrop, colorScheme: mode, borderColor: outline, borderRadius: TABLE_SWATCH_RADIUS}">
      <span class="docs-inline-swatch__inner" :style="{backgroundColor: color}" />
    </span>
    <Text type="code" color="secondary" class="docs-inline-swatch__value">{{ valueText }}</Text>
  </span>
  <template v-else>{{ '{@swatch ' + token + ' ' + mode + '}' }}</template>
</template>

<style>
.docs-inline-swatch {
  display: inline-flex;
  align-items: center;
  gap: var(--spacing-2);
  vertical-align: middle;
  white-space: nowrap;
}
.docs-inline-swatch__frame {
  display: block;
  width: 28px;
  height: 28px;
  border-radius: var(--radius-element);
  flex-shrink: 0;
  overflow: hidden;
  border-width: 1px;
  border-style: solid;
  border-color: var(--color-border-gray);
}
.docs-inline-swatch__inner {
  display: block;
  width: 100%;
  height: 100%;
}
</style>
