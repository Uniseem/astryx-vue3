// Copyright (c) Meta Platforms, Inc. and affiliates.
// Port of CheckTickRig from the Astryx Motion Lab (MIT).
<script setup lang="ts">
import {ref} from 'vue';
import {CheckboxInput} from '@syntrofic/core/CheckboxInput';
import {HStack} from '@syntrofic/core/Stack';
import {Text} from '@syntrofic/core/Text';
import {useLabLoop} from './motionLabLoop';
import styles from './MotionLab.module.css';

defineProps<{technique: 'hard' | 'draw' | 'scale'}>();
const checked = ref(false);
useLabLoop(() => { checked.value = !checked.value; }, 2000);
</script>

<template>
  <HStack v-if="technique === 'hard'" :gap="2" vAlign="center">
    <CheckboxInput label="Real CheckboxInput" is-label-hidden :value="checked" :onChange="value => { checked = value; }" />
    <Text type="supporting" color="secondary">Real CheckboxInput — the tick appears instantly</Text>
  </HStack>
  <HStack v-else :gap="2" vAlign="center">
    <button type="button" :aria-pressed="checked" :data-checked="checked"
      :class="['tick-box', technique === 'draw' ? styles.checkDraw : styles.checkScale]"
      :data-on="checked || undefined"
      @click="checked = !checked">
      <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true">
        <path d="M3 8.5l3.2 3.2L13 4.8" :class="styles.checkTick" />
      </svg>
    </button>
    <Text type="supporting" color="secondary">{{ technique === 'draw' ? 'Draws along its path' : 'Scales in' }}</Text>
  </HStack>
</template>

<style scoped>
/* stylex checkBox / checkBoxOn from the upstream LabDemos. */
.tick-box {
  width: 20px;
  height: 20px;
  border-radius: var(--radius-sm, 5px);
  border-width: 1.5px;
  border-style: solid;
  border-color: var(--color-border);
  display: grid;
  place-items: center;
  cursor: pointer;
  background: transparent;
  padding: 0;
  transition: background-color var(--lab-duration-state) var(--ease-state), border-color var(--lab-duration-state) var(--ease-state);
}
.tick-box[data-on] {
  background-color: var(--color-brand);
  border-color: var(--color-brand);
}
</style>
