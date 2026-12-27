// Vue replication of apps/docsite/src/lib/useLiveNumberInput.ts

/**
 * Live-updates a number playground prop as the user types a valid value,
 * while keeping out-of-range / non-numeric drafts from committing. On blur
 * a rejected draft restores the value that was live when editing began.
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
    committedAtBoundaryRef.current = true;
    editBaseRef.current = nextValue;
    editBase.value = nextValue;
    onChange(nextValue);
  };
  const handleFocus = () => {
    const value = getValue();
    editBaseRef.current = value;
    committedAtBoundaryRef.current = false;
    editBase.value = value;
  };
  const handleInput = (event: Event) => {
    committedAtBoundaryRef.current = false;
    const liveValue = readLiveNumberDraft(
      (event.currentTarget as HTMLInputElement).value,
      {min, max, isIntegerOnly},
    );
    if (liveValue !== null && liveValue !== getValue()) {
      onChange(liveValue);
    }
  };
  const restoreRejectedDraft = () => {
    if (!committedAtBoundaryRef.current && getValue() !== editBaseRef.current) {
      onChange(editBaseRef.current);
    }
    committedAtBoundaryRef.current = false;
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
    handleChange,
    handleFocus,
    handleInput,
    handleBlur,
    handleKeyDown,
  };
}
