<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Port of BudgetMeter from the Astryx Motion Lab (MIT).
import {computed} from 'vue';
import {VStack} from '@syntrofic/core/Stack';
import {Text} from '@syntrofic/core/Text';
import {parseMs, useMotionLab} from './motionLabStore';

const props = defineProps<{token: string}>();
const {rawToken} = useMotionLab();

const ms = computed(() => parseMs(rawToken(props.token)));
const ceiling = 600;
const pct = computed(() => Math.min(100, (ms.value / ceiling) * 100));
const tone = computed(() =>
  ms.value > 500
    ? 'var(--color-background-error, #d3543f)'
    : ms.value > 300
      ? 'var(--color-background-warning, #c98a1f)'
      : 'var(--color-brand)',
);
const note = computed(() =>
  ms.value > 500
    ? 'Outside every interface budget'
    : ms.value > 300
      ? 'Overlays only above 300ms'
      : 'Inside the interface budget',
);
</script>

<template>
  <VStack :gap="1" style="width: 100%">
    <span class="meter-track">
      <span class="meter-fill" :style="{width: `${pct}%`, backgroundColor: tone}" />
    </span>
    <Text type="supporting" color="secondary">{{ note }}</Text>
  </VStack>
</template>

<style scoped>
.meter-track {
  display: block;
  height: 5px;
  border-radius: 3px;
  background-color: var(--color-background-base);
  overflow: hidden;
  width: 100%;
}
.meter-fill {
  display: block;
  height: 100%;
  border-radius: 3px;
}
</style>
