<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {computed, useAttrs, useTemplateRef} from 'vue';
import {Section} from '@syntrofic/core/Section';
import AudioPlayerControls from './AudioPlayerControls.vue';
import MediaPlayer from './MediaPlayer.vue';
import MediaPlayerElement from './MediaPlayerElement.vue';
import type {AudioPlayerProps} from './types';

defineOptions({inheritAttrs: false});
// artwork 的 default: undefined 是语义性的：VNodeChild 类型联合含 boolean，
// 缺省会被 Vue cast 成 false，下游 `artwork ?? fallback`（官方同表达式）
// 的 img/占位符回退会被抹平；显式 undefined 保留 nullish 语义。
withDefaults(defineProps<AudioPlayerProps>(), {
  artworkAspectRatio: 1, skipBackSeconds: 15, skipForwardSeconds: 30, preload: 'metadata',
  artwork: undefined,
});
const root = useTemplateRef<InstanceType<typeof MediaPlayer>>('root');
const attrs = useAttrs();
function playerAttrs() {
  const {class: _class, style: _style, ...rest} = attrs;
  return rest;
}
defineExpose({el: computed(() => root.value?.el ?? null)});
</script>

<template>
  <Section :xstyle="xstyle" :class="[className, $attrs.class]" :style="style">
    <MediaPlayer ref="root" v-bind="playerAttrs()" class="astryx-audio-player" :label="label ?? title"
      :onPlay="onPlay" :onPause="onPause" :onEnded="onEnded" :onError="onError"
      :onKeyDown="onKeyDown" :onPointerMove="onPointerMove" :onPointerDown="onPointerDown"
      :onPointerLeave="onPointerLeave" :onFocus="onFocus" :onBlur="onBlur">
      <MediaPlayerElement kind="audio" :src="src" :preload="preload" :cross-origin="crossOrigin" />
      <AudioPlayerControls :title="title" :subtitle="subtitle" :artwork-src="artworkSrc" :artwork="artwork"
        :artwork-aspect-ratio="artworkAspectRatio" :skip-back-seconds="skipBackSeconds" :skip-forward-seconds="skipForwardSeconds"
        :onPreviousTrack="onPreviousTrack" :onNextTrack="onNextTrack" :chapters="chapters" :markers="markers" />
    </MediaPlayer>
  </Section>
</template>
