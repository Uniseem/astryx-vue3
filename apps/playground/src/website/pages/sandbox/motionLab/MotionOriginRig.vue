<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Port of OriginRig from the Astryx Motion Lab (MIT).
import {ref} from 'vue';
import {Button} from '@syntrofic/core/Button';
import {VStack} from '@syntrofic/core/Stack';
import {Text} from '@syntrofic/core/Text';
import {useLabLoop} from './motionLabLoop';
import styles from './MotionLab.module.css';

defineProps<{kind: 'zero' | 'centre' | 'anchored'}>();
const open = ref(false);

useLabLoop(() => {
  open.value = false;
  window.setTimeout(() => { open.value = true; }, 60);
}, 2200);
</script>

<template>
  <VStack :gap="2" style="width: 100%">
    <div :class="[styles.stage, styles.stageBlock]" style="min-height: 132px">
      <div style="position: absolute; inset-inline-start: 14px; inset-block-start: 14px">
        <Button size="sm" variant="secondary" label="Trigger" :onClick="() => { open = !open; }" />
      </div>
      <div :data-open="open"
        :class="[styles.originSurface, kind === 'zero' ? styles.originZero : kind === 'centre' ? styles.originCentre : styles.originAnchored]"
        style="inset-inline-start: 14px; inset-block-start: 56px">
        <Text type="supporting">{{ kind === 'zero'
          ? 'scale(0) — appears from nothing'
          : kind === 'centre'
            ? 'Scales from its own centre'
            : 'Scales from the trigger corner' }}</Text>
      </div>
    </div>
    <Text type="supporting" color="secondary" class="rig-hint">{{ kind === 'zero'
      ? 'Nothing in the real world appears from nothing. Start from 0.9–0.97 with opacity instead.'
      : kind === 'centre'
        ? 'Right scale value, wrong origin: the surface grows out of its own middle rather than out of the control that opened it.'
        : 'Anchored to the trigger corner, which is what the published page already asks for.' }}</Text>
  </VStack>
</template>

<style scoped>
.rig-hint {
  max-width: 52ch;
}
</style>
