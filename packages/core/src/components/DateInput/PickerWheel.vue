<template>
  <div
    ref="columnEl"
    role="listbox"
    :aria-label="label"
    :aria-activedescendant="activeOptionId"
    data-wheel=""
    class="astryx-date-input__picker-column"
    tabindex="0"
    @keydown="handleKeyDown"
    @wheel="handleWheel"
    @pointerdown="keepGesture"
    @touchstart.passive="keepGesture"
    @touchmove.passive="keepGesture">
    <div data-wheel-fade="" class="astryx-date-input__picker-fade">
      <div aria-hidden="true" class="astryx-date-input__picker-band" />
      <div
        ref="stripEl"
        data-wheel-strip=""
        class="astryx-date-input__picker-strip"
        :style="initialStripStyle">
        <div
          v-for="(option, index) in options"
          :id="optionId(index)"
          :key="String(option.value)"
          role="option"
          :aria-selected="option.value === value"
          :aria-disabled="option.isDisabled || undefined"
          data-wheel-row=""
          :data-label="option.label"
          class="astryx-date-input__picker-row"
          :class="[
            index === selectedIndex ? 'astryx-date-input__picker-row--active' : null,
            option.isDisabled ? 'astryx-date-input__picker-row--disabled' : null,
          ]"
          :style="rowStyle(index)"
          @click="activate(index)">
          {{ option.label }}
        </div>
        <div v-if="layout.looping" ref="copiesEl" aria-hidden="true" />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {computed, onBeforeUnmount, ref, useId, watch} from 'vue';
import {
  lockSelection, PanGestureRecognizer, scrollTypeOf, TapGestureRecognizer, useGestureRecognizer,
} from '../../composables/gestures';
import {mod, nearestLoopCopy} from '../../composables/pagerController';
import {resolveMotion} from '../../motion/resolveMotion';
import {rubberBandInverse} from '../../motion/rubberBand';
import {picker} from '../../motion/uikit/picker';
import {registerScrollTable, scroll} from '../../motion/uikit/scroll';
import {registerSpringsTable, springs} from '../../motion/uikit/springs';
import type {WheelOption} from './DateInput.monthModel';
import {
  canSpinTo, endIndex, handleWheelKey, loopedStep, nearestEnabledIndex, restingLoopStep,
  steppedIndex, WHEEL_ROW_HEIGHT as ROW_HEIGHT,
} from './wheelOptions';
import {
  bounceCurve, dragOffset, nearestIndex, offsetBounds, planRelease, type WheelLayout,
} from './wheelPhysics';
import {createWheelStrip, type PlayOptions} from './wheelStrip';

const props = withDefaults(defineProps<{
  label: string;
  options: ReadonlyArray<WheelOption<number | string>>;
  value: number | string;
  isActive?: boolean;
  isLooping?: boolean;
  onChange: (value: number | string) => void;
}>(), {isActive: true, isLooping: false});

const baseId = useId();
const optionId = (index: number) => `${baseId}-row-${index}`;
const columnEl = ref<HTMLElement | null>(null);
const stripEl = ref<HTMLElement | null>(null);
const copiesEl = ref<HTMLElement | null>(null);
const selectedIndex = computed(() => Math.max(0, props.options.findIndex(option => option.value === props.value)));
const layout = computed<WheelLayout>(() => ({
  rowHeight: ROW_HEIGHT, rowCount: props.options.length,
  looping: props.isLooping && props.options.length > 1,
}));
const motion = createWheelStrip(layout.value);
const initialStripStyle = {transform: `translateY(${-selectedIndex.value * ROW_HEIGHT}px)`};
let activePosition: number | null = selectedIndex.value;
const activeOptionId = computed(() => props.options.length > 0 ? optionId(selectedIndex.value) : undefined);
const copies = new Map<number, HTMLElement>();
const scale = ROW_HEIGHT / picker.geometry.rowHeight;
const rubberDimension = picker.geometry.rubberBandDimension * scale;
const drawnPastBand = 10;
let committed = selectedIndex.value;
let dragStart: number | null = null;
let caught = false;
let parkTurn: object | null = null;

function indexAt(position: number): number {
  const count = layout.value.rowCount;
  return layout.value.looping ? ((position % count) + count) % count : position;
}

function rowStyle(position: number): Record<string, string> {
  return {'--astryx-date-input-picker-row-top': `${position * ROW_HEIGHT}px`};
}

function paint(position: number | null): void {
  const mark = (rowPosition: number | null, active: boolean) => {
    if (rowPosition == null) return;
    const row = rowPosition >= 0 && rowPosition < layout.value.rowCount
      ? stripEl.value?.children.item(rowPosition) : copies.get(rowPosition);
    row?.classList.toggle('astryx-date-input__picker-row--active', active);
  };
  mark(activePosition, false);
  mark(selectedIndex.value, false);
  activePosition = position;
  mark(position, true);
}

// 上游 PickerWheel.tsx 的 span 模型：span 只在 cover 时单调扩张（覆盖 motion
// 行程两端 ± DRAWN_PAST_BAND），仅在 settle（落停归位）或 options/looping
// 变化时收缩回 restingSpan——锚定本体行段 ±10，与 resting index 无关。
interface DrawnSpan {
  readonly from: number;
  readonly to: number;
}
let drawnSpan: DrawnSpan | null = null;

function restingSpan(rowCount: number): DrawnSpan {
  return {from: -drawnPastBand, to: rowCount - 1 + drawnPastBand};
}

function drawCopies(next: DrawnSpan | null, isRedrawn = false): void {
  const layer = copiesEl.value;
  drawnSpan = next;
  if (layer == null) return;
  const count = props.options.length;
  for (const [position, row] of copies) {
    if (isRedrawn || next == null || position < next.from || position > next.to) {
      row.remove();
      copies.delete(position);
    }
  }
  if (next == null || !layout.value.looping) return;
  for (let position = next.from; position <= next.to; position++) {
    if ((position >= 0 && position < count) || copies.has(position)) continue;
    const option = props.options[mod(position, count)];
    if (option == null) continue;
    const row = layer.ownerDocument.createElement('div');
    row.className = 'astryx-date-input__picker-row';
    row.classList.toggle('astryx-date-input__picker-row--disabled', Boolean(option.isDisabled));
    row.classList.toggle('astryx-date-input__picker-row--active', activePosition === position);
    row.style.setProperty('--astryx-date-input-picker-row-top', `${position * ROW_HEIGHT}px`);
    row.textContent = option.label;
    layer.append(row);
    copies.set(position, row);
  }
}

function cover(a: number, b: number): void {
  const current = drawnSpan;
  if (current == null) return;
  const from = Math.min(current.from, Math.min(a, b) - drawnPastBand);
  const to = Math.max(current.to, Math.max(a, b) + drawnPastBand);
  if (from !== current.from || to !== current.to) {
    drawCopies({from, to});
  }
}

function enabledAt(position: number): boolean {
  return canSpinTo(props.options, indexAt(position));
}

function commit(position: number): void {
  const option = props.options[indexAt(position)];
  if (option == null || option.isDisabled) return;
  committed = position;
  if (option.value !== props.value) props.onChange(option.value);
}

function turn(position: number, options?: PlayOptions): void {
  registerSpringsTable();
  const from = motion.isMoving() ? motion.stop() : motion.offset();
  cover(nearestIndex(from, layout.value), position);
  paint(null);
  motion.forgetNearest();
  motion.play(bounceCurve(from, 0, position * ROW_HEIGHT, scale,
    resolveMotion(columnEl.value, springs.settle)), options);
}

// 上游 settle：落停在一圈副本上时，offset 归位到本体行（画面不变），
// committed 同步减去整圈位移，span 收缩回 restingSpan。
function settle(offset: number): number {
  const count = props.options.length;
  if (!layout.value.looping || count === 0) return offset;
  const position = nearestIndex(offset, layout.value);
  const shift = position - mod(position, count);
  if (shift !== 0) {
    motion.setOffset(offset - shift * ROW_HEIGHT);
    committed -= shift;
  }
  drawCopies(restingSpan(count));
  return offset - shift * ROW_HEIGHT;
}

function arrive(offset: number): void {
  if (layout.value.rowCount === 0) return;
  const count = props.options.length;
  const position = nearestIndex(offset, layout.value);
  // 上游：looping 时 committed 行按"离落点最近的那圈副本"计量，跨圈落停也
  // 算落在它上面；非 looping 时以当前 value 的行为准。
  let step = 0;
  if (layout.value.looping && count > 0) {
    const committedCopy = nearestLoopCopy(committed, position, count);
    if (position !== committedCopy) {
      step = restingLoopStep(enabledAt, position, committedCopy, count);
    }
  } else {
    const committedIndex = props.options.findIndex(option => option.value === props.value);
    if (position !== committedIndex) {
      step = nearestEnabledIndex(props.options, position, Math.max(0, committedIndex)) - position;
    }
  }
  if (step !== 0) {
    turn(position + step, {onEnd: finish});
    return;
  }
  // 落停即归位：offset 先回到本体行再 commit，外部 clamp 值时轮子从那里继续转。
  committed = nearestIndex(settle(offset), layout.value);
  commit(position);
}

function finish(outcome: 'arrived' | 'stopped', offset: number): void {
  if (outcome === 'arrived') arrive(offset);
}

function release(velocity: number): void {
  if (layout.value.rowCount === 0) return;
  registerScrollTable();
  const plan = planRelease(motion.offset(), velocity, layout.value,
    resolveMotion(columnEl.value, scroll.bounce));
  cover(nearestIndex(motion.offset(), layout.value), plan.index);
  paint(null);
  motion.forgetNearest();
  motion.play(plan.curve, {
    ticks: true, touchRelease: true, momentum: plan.kind === 'coast' || plan.kind === 'edge',
    onEnd: finish,
  });
}

function turnAndCommit(position: number): void {
  const index = indexAt(position);
  const lapShift = position - index;
  if (lapShift !== 0) {
    const shown = motion.isMoving() ? motion.stop() : motion.offset();
    motion.setOffset(shown - lapShift * ROW_HEIGHT);
  }
  committed = index;
  // 上游 turnToPosition：键盘/点击的转向立即 commit，不在收尾处收缩 span。
  turn(index);
  commit(index);
}

function activate(index: number): void {
  if (!props.isActive || !canSpinTo(props.options, index)) return;
  const count = layout.value.rowCount;
  const target = layout.value.looping ? Math.floor(committed / count) * count + index : index;
  turnAndCommit(target);
}

function moveBy(delta: number): void {
  const from = nearestIndex(motion.target(), layout.value);
  if (layout.value.looping) {
    const step = loopedStep(enabledAt, from, delta, layout.value.rowCount);
    if (step == null) return;
    turnAndCommit(from + step);
  } else {
    const index = steppedIndex(props.options, from, delta);
    if (index != null) activate(index);
  }
}

function handleKeyDown(event: KeyboardEvent): void {
  if (!props.isActive) return;
  handleWheelKey(event, moveBy, edge => {
    const index = endIndex(props.options, edge);
    if (index != null) activate(index);
  });
}

function handleWheel(event: WheelEvent): void {
  if (!props.isActive || event.defaultPrevented || event.ctrlKey || event.shiftKey || scrollTypeOf(event) !== 'discrete'
      || event.deltaY === 0 || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
  event.preventDefault();
  moveBy(Math.sign(event.deltaY));
}

function keepGesture(event: Event): void {
  if (props.isActive) event.stopPropagation();
}

const pan = useGestureRecognizer(columnEl, () => new PanGestureRecognizer({
  name: 'wheel-pan', direction: 'vertical', allowedScrollTypes: ['continuous'],
  selectionLock: lockSelection,
  shouldReceiveTouch: (_recognizer, touch) => {
    caught = motion.isMoving();
    if (caught) motion.stop(touch.time);
    return true;
  },
}), recognizer => {
  if (recognizer.state === 'began') {
    const shown = motion.isMoving() ? motion.stop() : motion.offset();
    const {min, max} = offsetBounds(layout.value);
    dragStart = shown < min ? min + rubberBandInverse(shown - min, rubberDimension)
      : shown > max ? max + rubberBandInverse(shown - max, rubberDimension) : shown;
    motion.resetDrag();
  }
  if ((recognizer.state === 'began' || recognizer.state === 'changed') && dragStart != null) {
    const offset = dragOffset(dragStart - recognizer.translation().y, layout.value);
    const position = nearestIndex(offset, layout.value);
    cover(position, position);
    motion.setOffset(offset, {ticks: true});
  } else if (recognizer.state === 'ended' || recognizer.state === 'cancelled') {
    const velocity = recognizer.state === 'ended' && dragStart != null ? -recognizer.scrollVelocity().y : 0;
    dragStart = null;
    release(velocity);
  }
}, {isEnabled: () => props.isActive});

const stopPan = pan.addTransitionListener((_recognizer, _from, to) => {
  if (to === 'failed' && caught && !motion.isMoving() && props.isActive) release(0);
});

useGestureRecognizer(columnEl, () => new TapGestureRecognizer({name: 'wheel-tap'}), recognizer => {
  const box = columnEl.value?.getBoundingClientRect();
  if (recognizer.state !== 'ended' || caught || box == null) return;
  const offset = motion.offset();
  const position = Math.round((offset + recognizer.location().y - box.top - box.height / 2) / ROW_HEIGHT);
  if (!layout.value.looping && (position < 0 || position >= layout.value.rowCount)) return;
  if (position !== nearestIndex(offset, layout.value)) turn(position, {onEnd: finish});
}, {isEnabled: () => props.isActive});

function spinTo(index: number): Promise<boolean> {
  if (!props.isActive || !canSpinTo(props.options, index)) return Promise.resolve(false);
  const count = layout.value.rowCount;
  const target = layout.value.looping
    ? index + Math.round((motion.offset() / ROW_HEIGHT - index) / count) * count : index;
  return new Promise(resolve => turn(target, {onEnd: (outcome, offset) => {
    finish(outcome, offset);
    resolve(outcome === 'arrived');
  }}));
}

watch([stripEl, copiesEl, () => layout.value.rowCount, () => layout.value.looping, () => props.isActive],
  ([strip, , , looping, active]) => {
    motion.stop();
    motion.attach(strip);
    motion.setLayout(layout.value);
    dragStart = null;
    committed = selectedIndex.value;
    motion.forgetNearest();
    // 上游 useIsomorphicLayoutEffect：副本跟随 options/looping/rowCount 重画，
    // 静止 span 锚定本体行段 ±DRAWN_PAST_BAND（与 resting index 无关）。
    drawCopies(looping ? (drawnSpan ?? restingSpan(props.options.length)) : null, true);
    if (active) {
      motion.setOffset(committed * ROW_HEIGHT);
    }
  }, {flush: 'post'},
);

// 上游 useIsomorphicLayoutEffect([options, loops, rowCount])：options 变化
// 时全部副本重画（含禁用态与文案），保持 span。
watch(() => props.options, () => {
  drawCopies(layout.value.looping ? (drawnSpan ?? restingSpan(props.options.length)) : null, true);
  paint(activePosition);
}, {flush: 'post'});

watch(selectedIndex, index => {
  if (!props.isActive || dragStart != null || index === indexAt(committed)
      || (motion.isMoving() && parkTurn == null)) return;
  const count = layout.value.rowCount;
  committed = layout.value.looping
    ? index + Math.round((motion.offset() / ROW_HEIGHT - index) / count) * count : index;
  const marker = {};
  parkTurn = marker;
  turn(committed, {onEnd: outcome => {
    if (parkTurn === marker) parkTurn = null;
    // 与上游一致以 motion 报告的落点归位（curve.to）。
    if (outcome === 'arrived') settle(committed * ROW_HEIGHT);
  }});
}, {flush: 'post'});

motion.onNearestChange(paint);
onBeforeUnmount(() => {
  stopPan();
  motion.onNearestChange(null);
  motion.dispose();
});
defineExpose({spinTo});
</script>

<style>
@layer astryx-base {
  /* 官方 PickerWheel.tsx styles.column */
  .astryx-date-input__picker-column {
    position: relative;
    flex: 1 1 0;
    min-width: 0;
    height: calc(6 * 44px);
    overflow: hidden;
    outline: none;
    -webkit-tap-highlight-color: transparent;
  }

  .astryx-date-input__picker-column:focus-visible {
    outline-width: var(--focus-outline-width);
    outline-style: var(--focus-outline-style);
    outline-color: var(--focus-outline-color);
    outline-offset: var(--focus-outline-offset);
  }

  /* 官方 PickerWheel.tsx fade（静态遮罩，不随滚动重绘） */
  .astryx-date-input__picker-fade {
    position: absolute;
    inset: 0;
    pointer-events: none;
    mask-image: linear-gradient(to bottom, rgb(0 0 0 / 0.7), rgb(0 0 0) 50%, rgb(0 0 0 / 0.7));
  }

  /* 官方 PickerWheel.tsx styles.band */
  .astryx-date-input__picker-band {
    position: absolute;
    inset-inline: 0;
    top: calc(50% - (28px / 2));
    height: 28px;
    border-radius: var(--radius-element);
    background-color: var(--color-neutral);
    pointer-events: none;
  }

  /* 官方 PickerWheel.tsx strip */
  .astryx-date-input__picker-strip {
    position: absolute;
    inset-inline: 0;
    top: calc(50% - (28px / 2));
    pointer-events: none;
  }

  /* 官方 PickerWheel.tsx styles.row */
  .astryx-date-input__picker-row {
    position: absolute;
    inset-inline: 0;
    height: 28px;
    display: flex;
    align-items: center;
    justify-content: center;
    padding-inline: var(--spacing-2);
    box-sizing: border-box;
    font-size: var(--text-large-size);
    line-height: var(--text-large-leading);
    font-weight: var(--font-weight-normal);
    color: var(--color-text-primary);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    user-select: none;
    top: var(--astryx-date-input-picker-row-top);
    pointer-events: auto;
    cursor: pointer;
  }

  /* 官方 PickerWheel.tsx rowActive */
  .astryx-date-input__picker-row--active {
    color: var(--color-text-accent);
    font-weight: var(--font-weight-semibold);
  }

  /* 官方 PickerWheel.tsx rowDisabled */
  .astryx-date-input__picker-row--disabled {
    color: var(--color-text-disabled);
    cursor: default;
  }
}
</style>
