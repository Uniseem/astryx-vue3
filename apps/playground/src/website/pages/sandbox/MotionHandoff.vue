<script setup lang="ts">
// Adapted from meta/astryx apps/sandbox (raw)/pages/motion-handoff/page.tsx,
// © Meta Platforms, Inc. and affiliates (MIT).
//
// A try-it page for filming a motion hand-off on a phone. `?mode=` fold
// (default) / release / nowork; `?arm=` main (default) / workaround /
// retarget / option2. See the upstream docblock for the exact semantics of
// each arm — this port keeps the same public animator calls per arm.
import {computed, onBeforeUnmount, onMounted, ref} from 'vue';
import {useAnimator} from '@syntrofic/core/composables';

const props = defineProps<{params?: URLSearchParams}>();

type Arm = 'main' | 'workaround' | 'retarget' | 'option2';
type Mode = 'fold' | 'release' | 'nowork';
const ARMS: ReadonlyArray<Arm> = ['main', 'workaround', 'retarget', 'option2'];

const armParam = props.params?.get('arm');
const arm: Arm = ARMS.find(name => name === armParam) ?? 'main';
const modeParam = props.params?.get('mode');
const mode: Mode = modeParam === 'release' || modeParam === 'nowork' ? modeParam : 'fold';

/** How far one fold moves the card, and the folds a tap makes. */
const FOLD_PX = 120;
const FOLDS_PER_TAP = 3;
const FOLD_GAP_MS = 200;
const FRAMES_PER_SECOND = 60;

const marker = ref<HTMLDivElement | null>(null);
const stripBlock = ref<HTMLDivElement | null>(null);
const card = ref<HTMLDivElement | null>(null);
const rows = ref<HTMLDivElement | null>(null);
const readout = ref<HTMLParagraphElement | null>(null);
const holder = ref<HTMLDivElement | null>(null);
const animator = useAnimator(card);
// The retarget arm's wrapper, with its own animator: it takes the layout's
// move, and the card's own glide goes on inside it.
const holderAnimator = useAnimator(holder);
const holderY = {current: 0};
const cardTarget = {current: 0};
const foldSerial = {current: 0};
const folded = {current: false};
const timers: number[] = [];
const drag = {current: null as {startX: number; samples: Array<{t: number; x: number}>} | null};
// Kept out of reactive state: a render during a hand-off would add
// main-thread work to the frames being filmed.
const handoffs = {current: 0};
const initialReadout = `${arm} · ${mode} · no hand-off yet`;

let stripAnimation: Animation | null = null;
onMounted(() => {
  // A constant speed on the compositor: 166 px in one second, each way.
  stripAnimation = stripBlock.value?.animate(
    [{transform: 'translateX(0)'}, {transform: 'translateX(166px)'}],
    {duration: 1000, iterations: Infinity, direction: 'alternate'},
  ) ?? null;
});
onBeforeUnmount(() => {
  stripAnimation?.cancel();
  for (const timer of timers) {
    window.clearTimeout(timer);
  }
});

/** Flips the corner square and prints the hand-off, in its own task. */
function mark(velocity: number, detail: string) {
  handoffs.current += 1;
  const square = marker.value;
  if (square != null) {
    square.style.backgroundColor = square.style.backgroundColor === 'gold' ? 'black' : 'gold';
  }
  const step = Math.abs(velocity) / FRAMES_PER_SECOND;
  if (readout.value != null) {
    readout.value.textContent = `${arm} · ${mode} · #${handoffs.current} · step ${step.toFixed(1)} px/frame at 60 fps · ${detail}`;
  }
}

/** One fold: the rows above the card change height in this task. */
function fold(by: number) {
  const element = card.value;
  const area = rows.value;
  if (element == null || area == null) {
    return;
  }
  // The layout's move, read on the wrapper: once the wrapper has a
  // translate, it is the card's offsetParent, so the card's own offsetTop
  // stops following the layout.
  const placed = holder.value ?? element;
  const before = placed.offsetTop;
  area.style.height = `${area.offsetHeight + by}px`;
  const moved = placed.offsetTop - before;
  const y = animator.get().y ?? 0;
  const velocity = animator.getVelocity().y ?? 0;
  const gliding = y !== cardTarget.current || velocity !== 0;
  if (arm === 'retarget') {
    // Public calls only. The wrapper takes the layout's move at once, with
    // no motion of its own, so the card stays where it is drawn. The card's
    // glide is retargeted by as much and keeps its velocity.
    holderY.current -= moved;
    holderAnimator.set({y: holderY.current});
    cardTarget.current += moved;
    const serial = (foldSerial.current += 1);
    void animator.animate({y: cardTarget.current}).then(() => {
      // At rest after the last fold: both offsets go back to 0 together, in
      // one task, so nothing moves on screen.
      if (
        serial === foldSerial.current &&
        animator.getVelocity().y === 0 &&
        animator.get().y === cardTarget.current
      ) {
        holderY.current = 0;
        cardTarget.current = 0;
        holderAnimator.set({y: 0});
        animator.set({y: 0});
      }
    });
  } else if (arm === 'option2' && gliding) {
    // The glide goes on: the card stays where it is drawn.
    animator.shift({y: -moved});
  } else if (arm === 'workaround') {
    // The tightest public path on one element: put the card back where it
    // is drawn, then a new spring from there with the speed it had, in this
    // task.
    animator.set({y: y - moved});
    void animator.animate(
      {y: 0},
      velocity !== 0 ? {velocity: {y: velocity}} : undefined,
    );
  } else {
    // The plain public path: put the card back where it is drawn, then a
    // new spring from rest.
    animator.set({y: y - moved});
    void animator.animate({y: 0});
  }
  mark(
    velocity,
    `fold ${moved > 0 ? '+' : ''}${moved} px ${gliding ? 'mid-glide' : 'from rest'}`,
  );
}

function onTrigger() {
  if (mode !== 'fold') {
    return;
  }
  const by = folded.current ? FOLD_PX : -FOLD_PX;
  folded.current = !folded.current;
  fold(by);
  for (let index = 1; index < FOLDS_PER_TAP; index += 1) {
    timers.push(window.setTimeout(() => fold(by), index * FOLD_GAP_MS));
  }
}

function onPointerDown(event: PointerEvent) {
  if (mode !== 'release' || !event.isPrimary) {
    return;
  }
  (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
  animator.stop();
  const x = animator.get().x ?? 0;
  drag.current = {
    startX: event.clientX - x,
    samples: [{t: event.timeStamp, x}],
  };
}

function onPointerMove(event: PointerEvent) {
  const current = drag.current;
  if (current == null) {
    return;
  }
  const x = event.clientX - current.startX;
  animator.set({x});
  current.samples = [...current.samples.slice(-1), {t: event.timeStamp, x}];
}

function onPointerUp() {
  const current = drag.current;
  drag.current = null;
  if (current == null) {
    return;
  }
  // The last segment of the move sets the release velocity.
  const [first, last] =
    current.samples.length > 1
      ? [current.samples[0]!, current.samples[current.samples.length - 1]!]
      : [current.samples[0]!, current.samples[0]!];
  const elapsed = last.t - first.t;
  const velocity = elapsed > 0 ? ((last.x - first.x) / elapsed) * 1000 : 0;
  void animator.animate({x: 0}, {velocity: {x: velocity}});
  mark(velocity, `release from ${Math.round(last.x)} px`);
}
</script>

<template>
  <div class="mh-page">
    <div ref="marker" class="mh-marker" aria-hidden="true" />
    <div class="mh-strip" aria-hidden="true">
      <div ref="stripBlock" class="mh-strip-block" />
    </div>
    <p ref="readout" class="mh-readout" aria-live="polite">{{ initialReadout }}</p>
    <div
      v-if="mode === 'release'"
      class="mh-drag-area"
      @pointerdown="onPointerDown"
      @pointermove="onPointerMove"
      @pointerup="onPointerUp"
      @pointercancel="onPointerUp">
      <div ref="card" class="mh-card mh-drag-card" />
      <div class="mh-ruler-row" aria-hidden="true" />
    </div>
    <template v-else>
      <button
        type="button"
        class="mh-trigger"
        :disabled="mode === 'nowork'"
        @click="onTrigger">
        {{ mode === 'nowork' ? 'No work: the card rests' : 'Fold' }}
      </button>
      <div class="mh-stage">
        <div class="mh-ruler-column" aria-hidden="true" />
        <div ref="rows" class="mh-rows" aria-hidden="true" />
        <div ref="holder">
          <div ref="card" class="mh-card" />
        </div>
      </div>
    </template>
  </div>
</template>

<style scoped>
.mh-page {
  position: relative;
  min-height: 100dvh;
  box-sizing: border-box;
  overflow: hidden;
  padding-block-start: 112px;
  padding-block-end: 160px;
  padding-inline: 16px;
  background-color: white;
  color: black;
  font-family: system-ui, sans-serif;
  font-size: 16px;
}
.mh-readout {
  font-variant-numeric: tabular-nums;
  margin-block: 0;
  height: 48px;
  line-height: 24px;
  overflow: hidden;
}
.mh-marker {
  position: fixed;
  inset-block-start: 56px;
  inset-inline-end: 12px;
  width: 44px;
  height: 44px;
  background-color: black;
  z-index: 2;
}
.mh-strip {
  position: fixed;
  inset-block-start: 56px;
  inset-inline-start: 12px;
  width: 180px;
  height: 14px;
  background-color: gainsboro;
  z-index: 2;
}
.mh-strip-block {
  width: 14px;
  height: 14px;
  background-color: black;
}
.mh-trigger {
  display: block;
  width: 100%;
  height: 72px;
  margin-block-start: 16px;
  border-style: none;
  border-radius: 12px;
  background-color: black;
  color: white;
  font-size: 22px;
  font-weight: 700;
  touch-action: manipulation;
}
.mh-rows {
  height: 360px;
  overflow: hidden;
  background-image: repeating-linear-gradient(to bottom, gainsboro 0 28px, white 28px 40px);
}
.mh-stage {
  position: relative;
  margin-block-start: 16px;
}
.mh-drag-area {
  position: relative;
  height: 360px;
  margin-block-start: 16px;
  border-radius: 12px;
  background-color: lightyellow;
  outline-width: 3px;
  outline-style: solid;
  outline-color: black;
  touch-action: none;
  overflow: hidden;
}
.mh-card {
  position: relative;
  width: 120px;
  height: 80px;
  border-radius: 8px;
  background-color: black;
  /* A white edge line to read the card's place frame by frame. */
  background-image: linear-gradient(to right, transparent 58px, white 58px 62px, transparent 62px);
}
.mh-drag-card {
  position: absolute;
  inset-block-start: 140px;
  inset-inline-start: 24px;
}
.mh-ruler-column {
  position: absolute;
  inset-block-start: 0;
  inset-inline-end: 0;
  width: 44px;
  height: 560px;
  pointer-events: none;
  background-image:
    repeating-linear-gradient(to bottom, black 0 1px, transparent 1px 10px),
    repeating-linear-gradient(to bottom, black 0 2px, transparent 2px 50px);
  background-size: 12px 100%, 28px 100%;
  background-repeat: no-repeat;
  background-position: right top, right top;
}
.mh-ruler-row {
  position: absolute;
  inset-block-end: 0;
  inset-inline-start: 0;
  inset-inline-end: 0;
  height: 36px;
  pointer-events: none;
  background-image:
    repeating-linear-gradient(to right, black 0 1px, transparent 1px 10px),
    repeating-linear-gradient(to right, black 0 2px, transparent 2px 50px);
  background-size: 100% 12px, 100% 28px;
  background-repeat: no-repeat;
  background-position: left bottom, left bottom;
}
</style>
