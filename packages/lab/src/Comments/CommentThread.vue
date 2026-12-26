<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Astryx Lab v0.7.17 (MIT). The public thread exposes only the
// documented props; the panel wires its internal concerns (dividers, pending
// reporting, delete-focus preparation) through CommentThreadBase, mirroring
// the upstream split where Comments renders rows with controller state
// instead of extra public props.
import {computed, useTemplateRef} from 'vue';
import CommentThreadBase from './CommentThreadBase.vue';
import type {CommentThreadProps} from './types';

defineOptions({inheritAttrs: false});
// 链首 boolean cast 护栏：isSelected 缺省必须保持 undefined（非受控），
// 否则 cast 出的 false 会随 v-bind 透传到底、把线程冻结在关闭态；
// hasEmojiPicker 同理——外层 $props 的 cast false 会压过 Base 的 true 默认值。
const props = withDefaults(defineProps<CommentThreadProps>(), {isSelected: undefined, hasEmojiPicker: true});
const base = useTemplateRef<{el: HTMLElement | null} | null>('base');
const el = computed(() => base.value?.el ?? null);
defineExpose({el});
</script>

<template>
  <CommentThreadBase ref="base" v-bind="{...$attrs, ...props}" />
</template>
