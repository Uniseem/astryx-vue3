<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->
<script setup lang="ts" generic="T">
// Adapted from Astryx Lab v0.7.17 (MIT). The public surface is a typed,
// generic SFC; the virtualization runtime lives in ChatVirtualizerImpl.
import {useTemplateRef} from 'vue';
import ChatVirtualizerImpl from './ChatVirtualizerImpl';
import type {ChatVirtualizerHandle, ChatVirtualizerProps} from './ChatVirtualizer.types';

defineOptions({inheritAttrs: false});
const props = defineProps<ChatVirtualizerProps<T>>();
const impl = useTemplateRef<ChatVirtualizerHandle>('impl');
defineExpose({
  scrollToDistanceFromBottomPx: (px?: number) => impl.value?.scrollToDistanceFromBottomPx?.(px),
  anchorToKey: (key: string, viewportOffset?: number) => impl.value?.anchorToKey?.(key, viewportOffset),
});
</script>

<template>
  <!-- v-if guards matter: an unconditional forwarding template makes the
       slot EXIST in the impl even when the caller never provided one,
       shadowing the renderItem prop — rows then mount empty. -->
  <ChatVirtualizerImpl ref="impl" v-bind="{...$attrs, ...props}">
    <template v-if="$slots.item" #item="info"><slot name="item" v-bind="info" /></template>
    <template v-if="$slots.default" #default="info"><slot v-bind="info" /></template>
  </ChatVirtualizerImpl>
</template>
