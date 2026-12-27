<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Vue replication of the LiveNumberControl + useLiveNumberInput pair in
// apps/docsite/src/app/playground/propertyEditor/PropertyEditor.tsx and
// apps/docsite/src/lib/useLiveNumberInput.ts.

/**
 * @file PropertyEditorNumberControl.vue
 * @input The controlled number value (or null when unset) + an onChange sink
 * @output A NumberInput that commits VALID digits live as the user types —
 *   not only on blur — restoring the last valid draft when an in-progress
 *   edit is rejected at the boundary
 * @position Properties popover — number prop knob. Matches upstream's typing
 *   ergonomics: typing "40" in a width field previews 4 then 40 immediately.
 *
 * Vue note: NumberInput exposes no `onInput` prop, but `input` events bubble
 * — the listener lands on the component root through fallthrough attrs and
 * still fires for every keystroke of the inner input.
 */
import {computed, ref} from 'vue';
import {NumberInput} from '@syntrofic/core/NumberInput';

const props = defineProps<{
  label: string;
  value: number | null;
  isRequired: boolean;
  onChange: (value: number | null) => void;
}>();

// Live-edit base: while the user is mid-edit this shadows the controlled
// value so rejected keystrokes don't snap the text back — upstream's
// editBase state machine.
const editBase = ref<number | null | undefined>(undefined);
let editBaseCurrent: number | null = props.value;
let committedAtBoundary = false;

const displayValue = computed(() =>
  editBase.value === undefined ? props.value : editBase.value,
);

function handleChange(nextValue: number | null): void {
  committedAtBoundary = true;
  editBaseCurrent = nextValue;
  editBase.value = nextValue;
  props.onChange(nextValue);
}

function handleFocus(): void {
  editBaseCurrent = props.value;
  committedAtBoundary = false;
  editBase.value = props.value;
}

function readDraft(text: string): number | null {
  const trimmed = text.trim();
  if (trimmed === '') {
    return null;
  }
  const value = Number(trimmed);
  return Number.isFinite(value) ? value : null;
}

function handleInput(event: Event): void {
  committedAtBoundary = false;
  const liveValue = readDraft((event.target as HTMLInputElement).value);
  if (liveValue !== null && liveValue !== props.value) {
    props.onChange(liveValue);
  }
}

function restoreRejectedDraft(): void {
  if (!committedAtBoundary && props.value !== editBaseCurrent) {
    props.onChange(editBaseCurrent);
  }
  committedAtBoundary = false;
}

function handleBlur(): void {
  restoreRejectedDraft();
  editBase.value = undefined;
}

function handleKeyDown(event: KeyboardEvent): void {
  if (event.key === 'Enter') {
    restoreRejectedDraft();
  }
}

const inputControlStyle = {width: '160px'};
</script>

<template>
  <NumberInput
    :label="label"
    is-label-hidden
    :value="displayValue"
    :placeholder="isRequired ? undefined : 'unset'"
    :has-clear="!isRequired"
    :control-xstyle="inputControlStyle"
    @change="handleChange"
    @focus="handleFocus"
    @input="handleInput"
    @blur="handleBlur"
    @keydown="handleKeyDown" />
</template>
