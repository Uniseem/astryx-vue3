<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {inject, shallowReactive, watchEffect} from 'vue';
import {indicatorParts} from './indicatorParts';
import type {SelectableCardIndicatorStateProps, SelectableCardIndicatorStateValue} from './SelectableCard.types';

const props = defineProps<SelectableCardIndicatorStateProps>();
const parts = inject(indicatorParts, null);
const state = shallowReactive<SelectableCardIndicatorStateValue>({isHovered: false, isFocused: false, index: undefined});
const Draw = () => props.children?.({...state});
watchEffect(cleanup => {
  if (!parts) return;
  const {card, input, group} = parts;
  if (!card || !input) return;
  let pointer: number | undefined;
  const enter = (e: PointerEvent) => {
    if (e.pointerType === 'mouse' || e.pointerType === 'pen') {
      pointer = e.pointerId;
      state.isHovered = true;
    }
  };
  const leave = (e: PointerEvent) => {
    if (pointer === e.pointerId) {
      pointer = undefined;
      state.isHovered = false;
    }
  };
  const focus = () => {state.isFocused = true;};
  const blur = () => {state.isFocused = false;};
  const place = () => {
    const peers = group ? [...group.querySelectorAll('input')].filter(other =>
      other.name === input.name && other.type !== 'hidden') : [];
    const at = peers.indexOf(input);
    state.index = at === -1 ? undefined : at;
  };
  card.addEventListener('pointerenter', enter);
  card.addEventListener('pointerleave', leave);
  input.addEventListener('focus', focus);
  input.addEventListener('blur', blur);
  state.isFocused = input.matches(':focus');
  place();
  const Observer = group?.ownerDocument.defaultView?.MutationObserver;
  const observer = Observer && new Observer(place);
  if (group) observer?.observe(group, {childList: true, subtree: true});
  cleanup(() => {
    observer?.disconnect();
    card.removeEventListener('pointerenter', enter);
    card.removeEventListener('pointerleave', leave);
    input.removeEventListener('focus', focus);
    input.removeEventListener('blur', blur);
    Object.assign(state, {isHovered: false, isFocused: false, index: undefined});
  });
}, {flush: 'post'});
</script>

<template>
  <span class="astryx-selectable-card__indicator-state">
    <slot v-bind="state"><Draw /></slot>
  </span>
</template>
<style>
@layer astryx-base {
  .astryx-selectable-card__indicator-state { display: contents; }
}
</style>
