// Copyright (c) Meta Platforms, Inc. and affiliates.
// Port of the Motion Lab useLoop driver (Astryx Sandbox, MIT).
import {onBeforeUnmount, onMounted, watch, type WatchStopHandle} from 'vue';
import {useMotionLab} from './motionLabStore';

/**
 * Drives a demo on a loop while the rail's loop switch is on. Mirrors the
 * upstream useLoop: the callback fires once immediately, then on the period
 * while looping is enabled, and again whenever the rail replays.
 */
export function useLabLoop(
  run: () => void,
  periodMs: number,
  minPeriodMs = 700,
): void {
  const {isLooping, replayNonce} = useMotionLab();
  let interval: number | undefined;
  let stop: WatchStopHandle | undefined;

  function arm(): void {
    window.clearInterval(interval);
    interval = undefined;
    run();
    if (isLooping.value) {
      interval = window.setInterval(run, Math.max(minPeriodMs, periodMs));
    }
  }

  onMounted(() => {
    arm();
    stop = watch([isLooping, replayNonce], arm);
  });
  onBeforeUnmount(() => {
    window.clearInterval(interval);
    stop?.();
  });
}
