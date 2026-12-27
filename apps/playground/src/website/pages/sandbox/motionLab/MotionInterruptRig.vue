<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Port of InterruptRig from the Astryx Motion Lab (MIT).
import {ref} from 'vue';
import {Button} from '@syntrofic/core/Button';
import {VStack} from '@syntrofic/core/Stack';
import {Text} from '@syntrofic/core/Text';
import styles from './MotionLab.module.css';

const props = defineProps<{mode: 'before' | 'after'}>();
const out = ref(false);
const ball = ref<HTMLElement | null>(null);

function toggle(): void {
  const next = !out.value;
  out.value = next;
  const element = ball.value;
  if (!element) return;
  if (props.mode === 'before') {
    // A keyframe cannot retarget: restarting it is the whole finding.
    element.classList.remove(styles.ballGo, styles.ballBack);
    void element.offsetWidth;
    element.classList.add(next ? styles.ballGo : styles.ballBack);
  } else {
    element.style.transform = next ? 'translateX(170px)' : 'translateX(0)';
  }
}
</script>

<template>
  <VStack :gap="2" style="width: 100%">
    <div :class="[styles.stage, styles.stageStart]" style="min-height: 96px">
      <span ref="ball" style="--ball-distance: 170px"
        :class="[styles.ball, mode === 'before' ? styles.ballKeyframe : styles.ballTransition]" />
    </div>
    <Button size="sm" variant="secondary" label="Toggle — press it twice, fast" :onClick="toggle" />
    <Text type="supporting" color="secondary" class="rig-hint">{{ mode === 'before'
      ? 'A keyframe restarts from zero. Interrupt it mid-flight and the box teleports back to the start before running again.'
      : 'A transition retargets from wherever the box currently is, so an interruption is continuous. Springs behave the same way and also carry velocity through.' }}</Text>
  </VStack>
</template>

<style scoped>
.rig-hint {
  max-width: 52ch;
}
</style>
