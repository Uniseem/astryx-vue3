<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Vue replication of the ScaleControl in
// apps/docsite/src/app/playground/themeEditor/BaseStylesPanel.tsx

/**
 * @file ScaleControl.vue
 * @input scale-control configuration (label/tooltip/options/values/handlers)
 * @output label + info tooltip over a preset toggle group and a free-entry
 *   number input — the shared shape of the type-size, radius, spacing,
 *   element-size, and duration controls
 * @position playground/themeEditor — BaseStylesPanel building block.
 */
import {computed} from 'vue';
import {Text} from '@syntrofic/core/Text';
import {VStack, HStack} from '@syntrofic/core/Stack';
import {NumberInput} from '@syntrofic/core/NumberInput';
import {ToggleButton, ToggleButtonGroup} from '@syntrofic/core/ToggleButton';
import {Tooltip} from '@syntrofic/core/Tooltip';
import {Icon} from '@syntrofic/core/Icon';
import {useLiveNumberInput} from './useLiveNumberInput';

interface ScaleOption {
  label: string;
  value: string;
}

const props = defineProps<{
  /** Visible section label (e.g. "Corner Radius"). */
  label: string;
  /** Info-tooltip text describing the scale formula. */
  tooltip: string;
  /** Accessible base name; the toggle group adds " preset". */
  controlLabel: string;
  /** Preset buttons (label + value). */
  options: ScaleOption[];
  /** Selected preset value, or null when the theme doesn't match a preset. */
  toggleValue: string | null;
  onToggle: (value: string) => void;
  numberValue: number | null;
  onNumber: (value: number) => void;
  min: number;
  max: number;
  step: number;
  units: string;
}>();

const liveNumber = useLiveNumberInput(
  () => props.numberValue,
  nextValue => {
    if (nextValue != null) {
      props.onNumber(nextValue);
    }
  },
  {min: props.min, max: props.max},
);

const numberValue = computed(() => liveNumber.value());

function onGroupChange(value: unknown): void {
  if (typeof value === 'string') {
    props.onToggle(value);
  }
}
</script>

<template>
  <VStack :gap="1">
    <HStack :gap="1" vAlign="center">
      <Text type="label" color="secondary">{{ label }}</Text>
      <Tooltip :content="tooltip">
        <Icon icon="info" size="sm" color="secondary" />
      </Tooltip>
    </HStack>
    <HStack :gap="2" vAlign="center" justify="between">
      <ToggleButtonGroup
        :label="`${controlLabel} preset`"
        type="single"
        size="sm"
        :value="toggleValue"
        @change="(v) => onGroupChange(v)">
        <ToggleButton
          v-for="option in options"
          :key="option.value"
          :label="option.label"
          :value="option.value" />
      </ToggleButtonGroup>
      <NumberInput
        :label="controlLabel"
        is-label-hidden
        :value="numberValue"
        placeholder="—"
        :min="min"
        :max="max"
        :step="step"
        :units="units"
        size="sm"
        @change="liveNumber.handleChange"
        :on-focus="liveNumber.handleFocus"
        @input="liveNumber.handleInput"
        :on-blur="liveNumber.handleBlur"
        :on-key-down="liveNumber.handleKeyDown" />
    </HStack>
  </VStack>
</template>
