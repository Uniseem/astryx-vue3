<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->
<script setup lang="ts">
defineProps<{fill: number; isDisabled?: boolean; isInteractive?: boolean}>();
const path = 'M12 2.5l2.94 5.96 6.56.95-4.75 4.63 1.12 6.53L12 17.5l-5.87 3.07 1.12-6.53L2.5 9.41l6.56-.95L12 2.5z';
</script>
<template>
  <svg aria-hidden="true" viewBox="0 0 24 24" class="astryx-rating__glyph">
    <path :d="path" class="astryx-rating__path" :class="{
      'astryx-rating__path--filled': fill === 1,
      'astryx-rating__path--interactive': isInteractive,
      'astryx-rating__path--disabled': isDisabled,
    }" />
    <path v-if="fill > 0 && fill < 1" :d="path" class="astryx-rating__path astryx-rating__path--filled astryx-rating__path--partial"
      :class="{'astryx-rating__path--disabled': isDisabled}" :style="{'--astryx-rating-gap': (1 - fill) * 100 + '%'}" />
  </svg>
</template>
