<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->
<script setup lang="ts">
import {computed, ref} from 'vue';
import {useListFocus} from '@syntrofic/core/composables';
import {useTranslator} from '@syntrofic/core/i18n';
import {useGroupPressTracking, GROUP_PRESS_POINTERS, pressGroupItemProps, touchHitAreaStyles, useTouchPresentation} from '@syntrofic/core/internal/touch';
import {themeProps, toStyle} from '@syntrofic/core/utils';
import type {RatingProps} from './Rating.types';
import StarGlyph from './StarGlyph.vue';

const props = withDefaults(defineProps<RatingProps>(), {max: 5, size: 'md'});
const emit = defineEmits<{change: [value: number | null]; 'update:value': [value: number | null]}>();
const t = useTranslator();
const count = computed(() => Number.isFinite(props.max) ? Math.max(1, Math.floor(props.max)) : 5);
const rating = computed(() => {
  if (props.value == null || !Number.isFinite(props.value) || props.value <= 0) return 0;
  const clamped = Math.min(props.value, count.value);
  return props.isReadOnly ? clamped : Math.round(clamped);
});
const editable = computed(() => !props.isReadOnly && !props.isDisabled);
const starLabel = (value: number) => props.getStarLabel?.(value, count.value) ??
  t('@astryx.rating.starLabel', {value, max: count.value});
const {listRef, handleFocus, handleKeyDown} = useListFocus<HTMLDivElement>({
  itemSelector: '[role="radio"]', wrap: false, orientation: 'both',
});
const touch = useTouchPresentation();
const tracksPress = computed(() => editable.value && touch.value.isTouch);
useGroupPressTracking(listRef, tracksPress);
const active = ref<number | null>(null);
const previewsHover = ref(true);
const choiceKeys = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Home', 'End', ' ', 'Enter']);
let navigating = false;
function choose(star: number, canClear: boolean) {
  if (!editable.value) return;
  if (star === rating.value && (!canClear || !props.isClearable)) return;
  const value = star === rating.value ? null : star;
  emit('change', value);
  emit('update:value', value);
}
function keydown(event: KeyboardEvent) {
  if (!editable.value || event.defaultPrevented) return;
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) {
    if (event.key === ' ' || event.key === 'Enter') event.preventDefault();
    return;
  }
  if (choiceKeys.has(event.key)) previewsHover.value = false;
  if (event.key === 'Enter' && (event.target as Element)?.getAttribute('aria-checked') === 'true') {
    event.preventDefault();
    return;
  }
  navigating = true;
  try { handleKeyDown(event); } finally { navigating = false; }
}
function focus(event: FocusEvent) {
  if (event.defaultPrevented) return;
  handleFocus(event);
  if (navigating && active.value != null) choose(active.value, false);
}
function blur(event: FocusEvent) {
  if (!(event.relatedTarget instanceof Node && listRef.value?.contains(event.relatedTarget))) active.value = null;
}
defineExpose({el: listRef});
</script>

<template>
  <div ref="listRef" v-bind="themeProps('rating', {size})"
    :class="[className, editable && touchHitAreaStyles.inlineGroupSpacing1, {'astryx-rating--preview': previewsHover && editable}]"
    :style="toStyle(xstyle)"
    :role="isReadOnly ? 'img' : 'radiogroup'"
    :aria-label="isReadOnly ? t('@astryx.rating.readOnlyLabel', {label, rating: starLabel(Number(rating.toFixed(1)))}) : label"
    :aria-disabled="!isReadOnly && isDisabled || undefined"
    @keydown="keydown" @focusin="focus" @focusout="blur" @pointermove="previewsHover = true">
    <template v-if="isReadOnly">
      <StarGlyph v-for="star in count" :key="star" :fill="Math.min(1, Math.max(0, rating - (star - 1)))" :is-disabled="isDisabled" />
    </template>
    <template v-else>
      <button v-for="star in count" :key="star" type="button" role="radio"
        v-bind="tracksPress ? pressGroupItemProps(GROUP_PRESS_POINTERS) : {}"
        class="astryx-rating__star" :class="[editable && touchHitAreaStyles.layer,
          editable && touchHitAreaStyles.member, {'astryx-rating__star--selected': star <= rating}]"
        :aria-checked="star === rating" :aria-label="starLabel(star)" :aria-disabled="isDisabled || undefined"
        :tabindex="star === (active ?? Math.max(1, rating)) ? 0 : -1" @focus="active = star" @click="choose(star, true)">
        <StarGlyph :fill="star <= rating ? 1 : 0" :is-disabled="isDisabled" :is-interactive="editable" />
      </button>
    </template>
  </div>
</template>

<style>
@layer astryx-base {
  .astryx-rating { display: inline-flex; align-items: center; gap: var(--spacing-1); }
  .astryx-rating__star {
    position: relative; appearance: none; background-color: transparent; border-width: 0;
    border-radius: 4px; padding: 0; margin: 0; display: inline-flex; cursor: pointer; touch-action: manipulation;
    --rating-color: var(--rating-selected-color, var(--color-border-emphasized));
    --rating-fill: var(--rating-selected-fill, none);
  }
  .astryx-rating__star[aria-disabled='true'] { cursor: default; }
  .astryx-rating__star--selected { --rating-selected-fill: currentColor; --rating-selected-color: var(--color-icon-yellow); }
  .astryx-rating__star:focus-visible { outline: var(--focus-outline-width) var(--focus-outline-style) var(--focus-outline-color); outline-offset: var(--focus-outline-offset); }
  @media (hover: hover) {
    .astryx-rating__star:where(:not([aria-disabled])):hover { background-color: var(--color-overlay-hover); }
    .astryx-rating--preview > :where(.astryx-rating__star:hover, .astryx-rating__star:has(~ .astryx-rating__star:hover)) {
      --rating-color: var(--color-icon-yellow); --rating-fill: currentColor;
    }
    .astryx-rating--preview > :where(.astryx-rating__star:hover ~ .astryx-rating__star) {
      --rating-color: var(--color-border-emphasized); --rating-fill: none;
    }
  }
  .astryx-rating__star:where(:not([aria-disabled])):active { background-color: var(--color-overlay-pressed); }
  @media (pointer: coarse) {
    .astryx-rating__star:where(:not([aria-disabled])) { isolation: isolate; }
    .astryx-rating__star:where(:not([aria-disabled]))::after {
      content: ''; position: absolute; z-index: -1;
      inset-block: max(calc(-1 * var(--_hit-row-block, 22px)), min(0px, (100% - 44px) / 2));
      inset-inline: max(calc(var(--spacing-1) / -2), min(0px, (100% - 44px) / 2));
    }
    .astryx-rating__star:where(:not([aria-disabled])):first-child::after { inset-inline-start: min(0px, (100% - 44px) / 2); }
    .astryx-rating__star:where(:not([aria-disabled])):last-child::after { inset-inline-end: min(0px, (100% - 44px) / 2); }
  }
  .astryx-rating__glyph { display: block; flex-shrink: 0; pointer-events: none; }
  .astryx-rating[data-size='sm'] :where(.astryx-rating__glyph) { width: 16px; height: 16px; }
  .astryx-rating[data-size='md'] :where(.astryx-rating__glyph) { width: 24px; height: 24px; }
  .astryx-rating[data-size='lg'] :where(.astryx-rating__glyph) { width: 32px; height: 32px; }
  .astryx-rating__path { fill: none; stroke: currentColor; stroke-width: 1.5; stroke-linejoin: round; color: var(--color-border-emphasized); }
  .astryx-rating__path--filled { fill: currentColor; color: var(--color-icon-yellow); }
  .astryx-rating__path--interactive { fill: var(--rating-fill); color: var(--rating-color); }
  .astryx-rating__path--disabled { color: var(--color-text-disabled); }
  .astryx-rating__path--partial { clip-path: inset(0 var(--astryx-rating-gap) 0 0); }
  .astryx-rating__path--partial:dir(rtl) { clip-path: inset(0 0 0 var(--astryx-rating-gap)); }
  @media (forced-colors: active) {
    .astryx-rating__star--selected { --rating-selected-color: Highlight; }
    .astryx-rating__path { color: CanvasText; }
    .astryx-rating__path--filled { color: Highlight; }
    .astryx-rating__path--interactive { color: var(--rating-selected-color, CanvasText); }
    .astryx-rating__path--disabled { color: GrayText; }
  }
}
</style>
