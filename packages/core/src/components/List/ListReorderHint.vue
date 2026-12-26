<template>
  <template v-if="reorderEnabled">
    <span v-if="!hasInstructions" :id="reorder.instructionsId" hidden>{{ reorderInstructions }}</span>
    <Layer
      :open="activeReorderHandle != null"
      :anchor="activeReorderHandle"
      placement="below"
      alignment="start"
      class-name="astryx-list__reorder-hint"
      offset="var(--spacing-2)"
      :dismiss-on-outside-press="false"
      :return-focus="false"
      @update:open="onHintOpenChange">
      <div :class="['astryx-list__reorder-hint-actions', touchHitAreaStyles.inlineGroupSpacing1]" @focusout="reorder.onFocusOut">
        <button v-touch-hit-area :class="[touchHitAreaStyles.layer, touchHitAreaStyles.member]" type="button" tabindex="-1" class="astryx-list__reorder-hint-button" :aria-label="reorderHints.up" @pointerdown.prevent @mousedown.prevent @click="moveReorderRow(-1)">
          <Kbd keys="up" />
        </button>
        <button v-touch-hit-area :class="[touchHitAreaStyles.layer, touchHitAreaStyles.member]" type="button" tabindex="-1" class="astryx-list__reorder-hint-button" :aria-label="reorderHints.down" @pointerdown.prevent @mousedown.prevent @click="moveReorderRow(1)">
          <Kbd keys="down" />
        </button>
        <button v-touch-hit-area :class="[touchHitAreaStyles.layer, touchHitAreaStyles.member]" type="button" tabindex="-1" class="astryx-list__reorder-hint-button astryx-list__reorder-hint-done" @pointerdown.prevent @mousedown.prevent @click="finishReorder">{{ reorderHints.done }}</button>
      </div>
    </Layer>
  </template>
</template>

<script setup lang="ts">
import {vTouchHitArea} from '../../composables/useTouchHitArea';
import {touchHitAreaStyles} from '../../internal/touchHitArea.stylex';
import {computed} from 'vue';
import Kbd from '../Kbd/Kbd.vue';
import Layer from '../Layer/Layer.vue';
import type {ListReorder} from './useListReorder';
import './listReorder.css';

const {reorder} = defineProps<{reorder: ListReorder; hasInstructions?: boolean}>();
const activeReorderHandle = computed(() => reorder.activeHandle.value);
const reorderEnabled = computed(() => reorder.enabled.value);
const reorderHints = computed(() => reorder.hints.value);
const reorderInstructions = computed(() => reorder.instructions.value);

function moveReorderRow(direction: -1 | 1) {
  const key = reorder.activeKey.value;
  if (key != null) reorder.move(key, direction);
}

function finishReorder() {
  activeReorderHandle.value?.focus();
  reorder.finish();
}

function onHintOpenChange(open: boolean) {
  if (!open) finishReorder();
}

</script>
