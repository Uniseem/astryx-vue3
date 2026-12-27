// Copyright (c) Meta Platforms, Inc. and affiliates.
// Vue replication of apps/docsite/src/lib/useLiveNumberInput.ts

/**
 * @file useLiveNumberInput.ts
 * @output live-committing number draft state machine (editBase) + event handlers
 * @position playground/themeEditor — typing ergonomics for the scale controls:
 *   valid digits preview immediately; a rejected draft restores at the boundary.
 *
 * Vue note: NumberInput exposes no `onInput` prop, but `input` events bubble —
 * the listener lands on the component root through fallthrough attrs and still
 * fires for every keystroke of the inner input; read `event.target` (the inner
 * input), not `currentTarget` (the root the listener is attached to).
 */

import {ref} from 'vue';

interface LiveNumberInputOptions {
  min?: number | null;
  max?: number | null;
  isIntegerOnly?: boolean;
}

export function readLiveNumberDraft(
  text: string,
  {min, max, isIntegerOnly}: LiveNumberInputOptions,
): number | null {
  const trimmed = text.trim();
  if (trimmed === '') {
    return null;
  }
  const value = Number(trimmed);
  if (!Number.isFinite(value) || (isIntegerOnly && !Number.isInteger(value))) {
    return null;
  }
  if ((min != null && value < min) || (max != null && value > max)) {
    return null;
  }
  return value;
}

export function useLiveNumberInput(
  getValue: () => number | null,
  onChange: (value: number | null) => void,
  {min, max, isIntegerOnly}: LiveNumberInputOptions = {},
) {
  const editBase = ref<number | null | undefined>(undefined);
  const editBaseRef = ref<number | null>(getValue());
  const committedAtBoundaryRef = ref(false);

  const handleChange = (nextValue: number | null) => {
    committedAtBoundaryRef.value = true;
    editBaseRef.value = nextValue;
    editBase.value = nextValue;
    onChange(nextValue);
  };
  const handleFocus = () => {
    const value = getValue();
    editBaseRef.value = value;
    committedAtBoundaryRef.value = false;
    editBase.value = value;
  };
  const handleInput = (event: Event) => {
    committedAtBoundaryRef.value = false;
    const liveValue = readLiveNumberDraft(
      (event.target as HTMLInputElement).value,
      {min, max, isIntegerOnly},
    );
    if (liveValue !== null && liveValue !== getValue()) {
      onChange(liveValue);
    }
  };
  const restoreRejectedDraft = () => {
    if (!committedAtBoundaryRef.value && getValue() !== editBaseRef.value) {
      onChange(editBaseRef.value);
    }
    committedAtBoundaryRef.value = false;
  };
  const handleBlur = () => {
    restoreRejectedDraft();
    editBase.value = undefined;
  };
  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Enter') {
      restoreRejectedDraft();
    }
  };

  const value = () =>
    editBase.value === undefined ? getValue() : editBase.value;

  return {
    value,
    handleBlur,
    handleChange,
    handleFocus,
    handleInput,
    handleKeyDown,
  };
}
