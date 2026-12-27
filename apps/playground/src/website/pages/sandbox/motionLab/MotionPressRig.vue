<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {onBeforeUnmount, ref} from 'vue';
import {Button} from '@syntrofic/core/Button';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Text} from '@syntrofic/core/Text';
import styles from './MotionLab.module.css';

defineProps<{technique: 'transform' | 'scale' | 'none'}>();
const target = ref<HTMLElement | null>(null);
let frame: number | undefined;
const labels = {transform: 'transition: transform', scale: 'transition: scale', none: 'no transition'};
const hints = {
  transform: 'Press it, then run the drag. The CSS transition re-eases every transform the library writes, so the drag lags the pointer and a spring never settles.',
  scale: 'Press feedback on the independent scale property, so it no longer collides with the library’s transform writes. Both work — this is the middle path worth prototyping.',
  none: 'No press feedback at all. The library is happy, and every consumer who never installs one loses the affordance.',
};

function simulateDrag(): void {
  const element = target.value;
  if (!element) return;
  cancelDrag();
  const start = performance.now();
  const step = (now: number) => {
    const position = (now - start) / 900;
    if (position >= 1) {
      element.style.removeProperty('transform');
      frame = undefined;
      return;
    }
    element.style.transform = `translateX(${Math.sin(position * Math.PI * 2) * 40}px)`;
    frame = requestAnimationFrame(step);
  };
  frame = requestAnimationFrame(step);
}
function cancelDrag(): void {
  if (frame !== undefined) cancelAnimationFrame(frame);
}
onBeforeUnmount(cancelDrag);
</script>

<template>
  <VStack :gap="2" width="100%">
    <HStack :gap="2" vAlign="center" wrap="wrap">
      <span ref="target" class="motion-press-rig__control" :class="technique === 'transform' ? styles.pressTransform : technique === 'scale' ? styles.pressScale : undefined">
        <Button variant="secondary" :label="labels[technique]" />
      </span>
      <Button size="sm" variant="ghost" label="Simulate a library drag" :onClick="simulateDrag" />
    </HStack>
    <Text type="supporting" color="secondary">{{ hints[technique] }}</Text>
  </VStack>
</template>

<style scoped>
.motion-press-rig__control { display: inline-flex; }
</style>
