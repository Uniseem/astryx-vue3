<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Port of OutlineMarkerRig from the Astryx Motion Lab (MIT).
import {ref, watch} from 'vue';
import {VStack} from '@syntrofic/core/Stack';
import {Text} from '@syntrofic/core/Text';
import {useLabLoop} from './motionLabLoop';
import styles from './MotionLab.module.css';

const props = withDefaults(defineProps<{mode: 'before' | 'after'; intervalMs?: number}>(), {intervalMs: 1700});

const OUTLINE_ITEMS = [
  'Overview',
  'Where motion stands',
  'Semantic tokens',
  'The rubric',
  'Library compatibility',
  'Risks',
];

const index = ref(0);
const list = ref<HTMLElement | null>(null);
const marker = ref<HTMLElement | null>(null);
const items = ref<Array<HTMLButtonElement | null>>([]);

function measure(): void {
  const item = items.value[index.value];
  if (!list.value || !item || !marker.value) return;
  const r = item.getBoundingClientRect();
  const p = list.value.getBoundingClientRect();
  if (props.mode === 'before') {
    marker.value.style.top = `${r.top - p.top}px`;
    marker.value.style.height = `${r.height}px`;
  } else {
    marker.value.style.transform = `translateY(${r.top - p.top}px) scaleY(${r.height})`;
  }
}

watch([index, list, marker], measure, {flush: 'post'});
useLabLoop(() => { index.value = (index.value + 1) % OUTLINE_ITEMS.length; }, props.intervalMs, Math.min(700, props.intervalMs));
</script>

<template>
  <VStack :gap="2" style="width: 100%">
    <div ref="list" class="outline-list">
      <span ref="marker" :class="[styles.marker, mode === 'before' ? styles.markerLayout : styles.markerComposited]" />
      <button v-for="(item, i) in OUTLINE_ITEMS" :key="item" :ref="el => { items[i] = el as HTMLButtonElement | null; }"
        type="button" class="outline-item" :class="{'outline-item--on': i === index}" @click="index = i">
        <Text type="supporting">{{ item }}</Text>
      </button>
    </div>
    <Text type="supporting" color="secondary" class="rig-hint">{{ mode === 'before'
      ? 'Animates top and height, so every frame runs layout, paint and composite for the whole list.'
      : 'Animates transform only, using scaleY on a 1px marker. Compositor-only, so the list never re-lays-out.' }}</Text>
  </VStack>
</template>

<style scoped>
/* stylex outlineList / outlineItem / outlineItemOn from the upstream LabDemos. */
.outline-list {
  position: relative;
  padding-inline-start: 12px;
  width: 100%;
}
.outline-item {
  display: block;
  width: 100%;
  text-align: start;
  padding: 5px 0 5px 14px;
  cursor: pointer;
  color: var(--color-text-secondary);
  border: 0;
  background: transparent;
}
.outline-item--on {
  color: var(--color-text-primary);
}
.rig-hint {
  max-width: 52ch;
}
</style>
