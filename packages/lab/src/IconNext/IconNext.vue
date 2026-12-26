// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 meta/astryx packages/lab/src/IconNext/IconNext.tsx（Vue 3 版）

/**
 * @file IconNext.vue
 * @input Icon props from core, plus a topoicon glyph as `icon` and its axis values
 * @output IconNext —— core Icon 的超集：语义名与 SVG 组件照常渲染，
 *   topoicon glyph 经 topoicon icon set 渲染器绘出
 * @position Lab component；字符串与组件输入直接透传给 core Icon，
 *   glyph 输入先解析为缓存的 SVG 组件再交给 core Icon
 */

<script setup lang="ts">
import {computed, shallowRef, useAttrs} from 'vue';
import {Icon} from '@syntrofic/core/Icon';
import type {IconProps, IconSize, IconVariant} from '@syntrofic/core/Icon';
import {glyphDrawing, type GlyphRenderRequest} from './glyphComponent';
import {isTopoiconGlyph, type TopoiconGlyph} from './glyphs';
import {standard} from '../topoicon/generate/iconSet';
import type {IconNextProps} from './IconNext.types';

/** Glyph geometry is drawn for the pixel size of each Icon size. */
const SIZE_PX: Record<IconSize, number> = {xsm: 12, sm: 16, md: 20, lg: 24};

defineOptions({name: 'AstryxIconNext', inheritAttrs: false});

const props = defineProps<IconNextProps>();
const attrs = useAttrs();
const iconRef = shallowRef<InstanceType<typeof Icon> | null>(null);
defineExpose({el: computed(() => iconRef.value?.el ?? null)});

/**
 * The requested variant when the glyph ships it, else the outline, else the
 * first variant it has. The renderer then applies the axes to that drawing.
 */
function shippedVariant(glyph: TopoiconGlyph, requested: string): string {
  if (requested in glyph.variants) {
    return requested;
  }
  if ('outline' in glyph.variants) {
    return 'outline';
  }
  return Object.keys(glyph.variants)[0] ?? requested;
}

const isGlyph = computed(() => isTopoiconGlyph(props.icon));

const drawing = computed(() => {
  if (!isGlyph.value) return undefined;
  const glyph = props.icon as TopoiconGlyph;
  const request: GlyphRenderRequest = {
    set: props.set ?? standard,
    variant: shippedVariant(glyph, props.variant ?? 'outline'),
    // An Icon without an explicit size takes its box size from the owning
    // component. Its geometry stays at the 24px drawing, which scales cleanly.
    sizePx: props.size === undefined ? 24 : SIZE_PX[props.size],
    axisValues: {...props.axes, weight: props.weight, pixelGrid: props.pixelGrid},
  };
  return glyphDrawing(glyph, request);
});

const iconProps = computed(() => {
  const {icon: _icon, variant: _variant, weight: _weight, pixelGrid: _pixelGrid, set: _set, axes: _axes, ...rest} = props;
  return rest;
});

const passthrough = computed<Record<string, unknown>>(() => {
  const base: Record<string, unknown> = {
    ...attrs,
    ...iconProps.value,
    icon: isGlyph.value ? drawing.value?.component : (props.icon as IconProps['icon']),
    ...(isGlyph.value ? {} : {variant: props.variant as IconVariant}),
  };
  if (isGlyph.value) {
    // A value axis names the icon only when the caller passes its value.
    base.label =
      props.label ?? (props.axes === undefined ? undefined : drawing.value?.label);
  }
  return base;
});
</script>

<template>
  <Icon ref="iconRef" v-bind="(passthrough as unknown as IconProps)" />
</template>
