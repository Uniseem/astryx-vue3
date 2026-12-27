<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Vue replication of apps/docsite/src/app/playground/themeEditor/ComponentTokensPanel.tsx

/**
 * @file ComponentTokensPanel.vue
 * @input editor tokens + custom overrides + seeded base components
 * @output the Components tab: per-component token rows (preset selector or
 *   freeform input) plus the freeform Custom Overrides editor
 * @position playground/themeEditor — component-level theme editing.
 */
import {ref} from 'vue';
import {Text, Heading} from '@syntrofic/core/Text';
import {VStack, HStack, StackItem} from '@syntrofic/core/Stack';
import {Selector} from '@syntrofic/core/Selector';
import {TextInput} from '@syntrofic/core/TextInput';
import {Button} from '@syntrofic/core/Button';
import {Divider} from '@syntrofic/core/Divider';
import {
  COMPONENT_VARS,
  ALL_COMPONENT_NAMES,
  COMPONENT_VAR_TO_OVERRIDE,
  resolveOptionLabel,
} from './constants';

export interface CustomOverride {
  id: string;
  component: string;
  property: string;
  value: string;
}

/**
 * Read the value a seeded theme set for a component-token control, by reverse-
 * mapping the playground var (e.g. `--card-radius`) through
 * COMPONENT_VAR_TO_OVERRIDE to the component + CSS property it controls, then
 * looking it up in the theme's `base` overrides. Lets the controls reflect the
 * selected theme instead of always showing the generic default.
 */
function readSeededValue(
  baseComponents: Record<string, unknown>,
  varName: string,
): string | undefined {
  const mapping = COMPONENT_VAR_TO_OVERRIDE[varName]?.[0];
  if (!mapping) {
    return undefined;
  }
  const comp = baseComponents[mapping.component];
  if (!comp || typeof comp !== 'object') {
    return undefined;
  }
  const base = (comp as Record<string, unknown>).base;
  if (!base || typeof base !== 'object') {
    return undefined;
  }
  const value = (base as Record<string, unknown>)[mapping.cssProperty];
  return typeof value === 'string' ? value : undefined;
}

const props = defineProps<{
  tokens: Record<string, string>;
  onTokenChange: (name: string, value: string) => void;
  customOverrides: CustomOverride[];
  onCustomOverridesChange: (overrides: CustomOverride[]) => void;
  /** Component overrides from the seeded preset theme (theme.components). */
  baseComponents: Record<string, unknown>;
}>();

const customVars = ref<Set<string>>(new Set());
const newComponent = ref<string>('button');
const newProperty = ref('');
const newValue = ref('');
// Initialize from existing overrides to avoid duplicate keys after remount
let nextId = props.customOverrides.reduce((max, o) => {
  const num = parseInt(o.id.replace('custom-', ''), 10);
  return isNaN(num) ? max : Math.max(max, num + 1);
}, 0);

function currentValueFor(varName: string, defaultValue: string): string {
  // Prefer an explicit token edit; otherwise fall back to the value the
  // seeded theme set for this control (if any).
  return props.tokens[varName] || readSeededValue(props.baseComponents, varName) || '';
}

function isPresetValue(varName: string, defaultValue: string, options: Array<{value: string}>): boolean {
  if (customVars.value.has(varName)) {
    return false;
  }
  const currentValue = currentValueFor(varName, defaultValue);
  return !currentValue || options.some(o => o.value === currentValue);
}

function selectorOptions(
  v: {name: string; default: string; options: Array<{value: string; label: string; token?: string}>},
) {
  return [
    ...v.options.map(o => ({
      value: o.value,
      label: resolveOptionLabel(o, props.tokens),
    })),
    {value: '__custom__', label: 'Custom...'},
  ];
}

function onPresetSelectorChange(varName: string, val: string | null): void {
  if (val == null) {
    return;
  }
  if (val === '__custom__') {
    customVars.value = new Set(customVars.value).add(varName);
  } else {
    props.onTokenChange(varName, val);
  }
}

function onCustomInputChange(varName: string, val: string | null): void {
  if (val == null) {
    return;
  }
  if (val.trim() === '') {
    props.onTokenChange(varName, '');
    const next = new Set(customVars.value);
    next.delete(varName);
    customVars.value = next;
  } else {
    props.onTokenChange(varName, val);
  }
}

function handleAddCustom(): void {
  if (!newComponent.value || !newProperty.value || !newValue.value) {
    return;
  }
  props.onCustomOverridesChange([
    ...props.customOverrides,
    {
      id: `custom-${nextId++}`,
      component: newComponent.value,
      property: newProperty.value,
      value: newValue.value,
    },
  ]);
  newProperty.value = '';
  newValue.value = '';
}

function handleRemoveCustom(index: number): void {
  props.onCustomOverridesChange(props.customOverrides.filter((_, i) => i !== index));
}

function handleUpdateCustomValue(index: number, value: string): void {
  const updated = [...props.customOverrides];
  updated[index] = {...updated[index]!, value};
  props.onCustomOverridesChange(updated);
}

const componentOptions = ALL_COMPONENT_NAMES.map(n => ({value: n, label: n}));
</script>

<template>
  <VStack :gap="4">
    <VStack v-for="(comp, key) in COMPONENT_VARS" :key="key" :gap="2">
      <Heading :level="4">{{ comp.label }}</Heading>
      <VStack :gap="1">
        <HStack
          v-for="v in comp.vars"
          :key="v.name"
          vAlign="center"
          justify="between"
          class="te-comp-row">
          <StackItem size="fill" class="te-comp-row__label">
            <Text type="label" color="secondary" :max-lines="1">
              {{ v.description }}
            </Text>
          </StackItem>
          <StackItem class="te-comp-row__control">
            <TextInput
              v-if="!isPresetValue(v.name, v.default, v.options)"
              :label="v.name"
              is-label-hidden
              size="sm"
              :value="currentValueFor(v.name, v.default)"
              :placeholder="v.default"
              @change="(val) => onCustomInputChange(v.name, val)" />
            <Selector
              v-else
              :label="v.name"
              is-label-hidden
              size="sm"
              :control-xstyle="{width: '100%'}"
              :options="selectorOptions(v)"
              :value="currentValueFor(v.name, v.default) || v.default"
              @change="(val) => onPresetSelectorChange(v.name, val)" />
          </StackItem>
        </HStack>
      </VStack>
    </VStack>

    <Divider />

    <VStack :gap="3">
      <Heading :level="4">Custom Overrides</Heading>
      <Text type="supporting" color="secondary">
        Override any CSS property on any component.
      </Text>

      <VStack v-for="(override, i) in customOverrides" :key="override.id" :gap="1">
        <HStack :gap="2" vAlign="end">
          <StackItem size="fill" class="te-comp-row__label">
            <Text type="supporting" color="secondary" :max-lines="1">
              .astryx-{{ override.component }} → {{ override.property }}
            </Text>
          </StackItem>
          <Button
            label="Remove"
            variant="ghost"
            size="sm"
            @click="handleRemoveCustom(i)" />
        </HStack>
        <TextInput
          :label="`${override.component} ${override.property}`"
          is-label-hidden
          size="sm"
          :value="override.value"
          @change="(val) => handleUpdateCustomValue(i, val)" />
      </VStack>

      <VStack :gap="2">
        <Selector
          label="Component"
          size="sm"
          :value="newComponent"
          :options="componentOptions"
          @change="(val) => (newComponent = val ?? 'button')" />
        <TextInput
          label="CSS property (camelCase)"
          size="sm"
          :value="newProperty"
          placeholder="e.g. borderRadius"
          @change="(val) => (newProperty = val)" />
        <TextInput
          label="CSS value"
          size="sm"
          :value="newValue"
          placeholder="e.g. 9999px"
          @change="(val) => (newValue = val)" />
        <Button
          label="Add Override"
          variant="secondary"
          size="sm"
          :is-disabled="!newProperty || !newValue"
          @click="handleAddCustom" />
      </VStack>
    </VStack>
  </VStack>
</template>

<style scoped>
.te-comp-row {
  padding-block: 6px;
  gap: 10px;
}
/* minWidth: 0 lets the description truncate (maxLines) instead of overflowing. */
.te-comp-row__label {
  min-width: 0;
}
/* Fixed-width value-control column for each component-token row. */
.te-comp-row__control {
  flex-shrink: 0;
  width: 180px;
}
</style>
