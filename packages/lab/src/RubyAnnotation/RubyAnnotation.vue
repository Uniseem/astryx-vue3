<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->
<script setup lang="ts">
import {ref} from 'vue';
import {themeProps, toStyle} from '@syntrofic/core/utils';
import type {RubyAnnotationProps} from './RubyAnnotation.types';
import {segmentsToText} from './segmentsToText';

withDefaults(defineProps<RubyAnnotationProps>(), {hasReadings: true});
const el = ref<HTMLSpanElement | null>(null);
defineExpose({el});
</script>

<template>
  <span ref="el" v-bind="themeProps('ruby-annotation')" :lang="lang"
    :class="[className, {'astryx-ruby-annotation--readings': hasReadings}]" :style="toStyle(xstyle)">
    <template v-if="hasReadings">
      <template v-for="(segment, index) of segments" :key="index">
        <ruby v-if="segment.reading">{{ segment.text }}<rp>(</rp><rt
          v-bind="themeProps('ruby-annotation-text')" :lang="annotationLang"
          :style="annotationRatio == null ? undefined : {'--astryx-ruby-size': annotationRatio + 'em'}"
        >{{ segment.reading }}</rt><rp>)</rp></ruby>
        <span v-else>{{ segment.text }}</span>
      </template>
    </template>
    <template v-else>{{ segmentsToText(segments) }}</template>
  </span>
</template>

<style>
@layer astryx-base {
  .astryx-ruby-annotation--readings { line-height: 2; }
  .astryx-ruby-annotation-text {
    color: var(--color-text-secondary);
    font-size: var(--astryx-ruby-size, 0.55em);
    font-family: var(--font-family-body);
    line-height: 1;
    padding-inline: 0.15em;
    user-select: none;
  }
  @supports (width: round(1px, 1px)) {
    .astryx-ruby-annotation-text { font-size: round(var(--astryx-ruby-size, 0.55em), 1px); }
  }
}
</style>
