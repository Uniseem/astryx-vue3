<script lang="ts">
// Vue replication of the InlineControl hierarchy of upstream
// PlaygroundPropsTable.tsx — inline controls that write typed prop values.

import {h, ref, watch, type PropType} from 'vue';
import type {VNodeChild} from 'vue';

const svgAttrs = {
  xmlns: 'http://www.w3.org/2000/svg',
  width: 16,
  height: 16,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  'stroke-width': 2,
  'stroke-linecap': 'round',
  'stroke-linejoin': 'round',
  'aria-hidden': 'true',
};
// lucide Minus / Plus — the slot-list add/remove icons upstream renders.
export const MinusIcon = () =>
  h('svg', svgAttrs, [h('path', {d: 'M5 12h14'})]);
export const PlusIcon = () =>
  h('svg', svgAttrs, [
    h('path', {d: 'M5 12h14'}),
    h('path', {d: 'M12 5v14'}),
  ]);

type InputStatusOption = 'error' | 'warning' | 'success';

const STATUS_OPTION_LABELS: Record<InputStatusOption, string> = {
  error: 'Error',
  warning: 'Warning',
  success: 'Success',
};

export function createStatusValue(type: InputStatusOption) {
  return {
    type,
    message: `${STATUS_OPTION_LABELS[type]} status message`,
  };
}

export function getStatusValue(value: unknown): InputStatusOption | 'None' {
  if (
    value != null &&
    typeof value === 'object' &&
    'type' in value &&
    typeof (value as {type?: unknown}).type === 'string' &&
    (value as {type: string}).type in STATUS_OPTION_LABELS
  ) {
    return (value as {type: InputStatusOption}).type;
  }

  return 'None';
}
</script>

<script setup lang="ts">
import {computed} from 'vue';
import {IconButton} from '@syntrofic/core/IconButton';
import {NumberInput} from '@syntrofic/core/NumberInput';
import {Selector} from '@syntrofic/core/Selector';
import {Switch} from '@syntrofic/core/Switch';
import {TextInput} from '@syntrofic/core/TextInput';
import {HStack} from '@syntrofic/core/Stack';
import {Text} from '@syntrofic/core/Text';
import type {PropDoc, ElementDescriptor} from '../../data/componentLibrary';
import {
  coerceEnumOption,
  type PropControlDescriptor,
} from '../../playground/propertyEditor/parsePropType';
import {
  selectedSyntaxTheme,
  syntaxThemeChoices,
  syntaxThemeFor,
} from './playground/syntaxThemeChoices';
import {themeObjectsFull} from './playground/interactiveState';
import {useLiveNumberInput} from './playground/useLiveNumberInput';

const props = defineProps<{
  control: PropControlDescriptor;
  value: unknown;
  prop: PropDoc;
}>();
const emit = defineEmits<{
  change: [next: unknown];
}>();
const onChange = (next: unknown) => emit('change', next);

// ── enum ────────────────────────────────────────────────────────────────────
const enumIsNumeric = computed(() =>
  props.control.kind === 'enum'
    ? props.control.options.every(o => /^-?\d+(\.\d+)?$/.test(o))
    : false,
);
const enumOptions = computed(() => {
  if (props.control.kind !== 'enum' && props.control.kind !== 'input-status') {
    return [];
  }
  return props.control.allowEmpty
    ? ['None', ...props.control.options]
    : props.control.options;
});
const enumSelected = computed(() => {
  if (props.control.kind !== 'enum') return '';
  return props.value == null && props.control.allowEmpty
    ? 'None'
    : String(props.value ?? props.control.options[0]);
});
function onEnumChange(next: string) {
  if (props.control.kind !== 'enum') return;
  if (props.control.allowEmpty && (next === 'None' || next === '')) {
    onChange(undefined);
    return;
  }
  onChange(
    enumIsNumeric.value ? Number(next) : coerceEnumOption(props.control, next),
  );
}

// ── input-status ────────────────────────────────────────────────────────────
const statusSelected = computed(() => getStatusValue(props.value));
function onStatusChange(next: string) {
  onChange(
    next === 'None' || next === ''
      ? undefined
      : createStatusValue(next as InputStatusOption),
  );
}

// ── theme ───────────────────────────────────────────────────────────────────
function humanizePackageName(pkgName: string): string {
  return pkgName
    .replace('@astryxdesign/theme-', '')
    .split('-')
    .map(part => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}
const themeOptions = Object.entries(themeObjectsFull).map(
  ([pkgName, theme]) => ({
    value: pkgName,
    label: humanizePackageName(pkgName),
    theme,
  }),
);
const themeSelected = computed(() => {
  const value = props.value;
  return (
    themeOptions.find(
      option =>
        option.theme === value ||
        (value != null &&
          typeof value === 'object' &&
          'name' in value &&
          (option.theme as {name?: unknown}).name ===
            (value as {name?: unknown}).name),
    )?.value ?? themeOptions[0]?.value
  );
});
function onThemeChange(next: string) {
  const match = themeOptions.find(option => option.value === next);
  if (match) {
    onChange(match.theme);
  }
}

// ── syntax-theme ────────────────────────────────────────────────────────────
const syntaxIsRequired = computed(() => !!props.prop.required);
const syntaxSelected = computed(() =>
  selectedSyntaxTheme(props.value, syntaxIsRequired.value),
);
const syntaxOptions = computed(() => syntaxThemeChoices(syntaxIsRequired.value));
function onSyntaxThemeChange(next: string) {
  onChange(syntaxThemeFor(next));
}

// ── string / number ─────────────────────────────────────────────────────────
const stringValue = computed(() =>
  typeof props.value === 'string' ? props.value : '',
);
function onStringChange(next: string) {
  onChange(next);
}
const numberValue = computed(() =>
  typeof props.value === 'number' ? props.value : null,
);
const liveNumber = useLiveNumberInput(
  () => numberValue.value,
  next => onChange(next ?? undefined),
);

// ── element ─────────────────────────────────────────────────────────────────
const elementSelected = ref<string>('None');
// Upstream keeps the last chosen label in local state; reset it when the
// prop identity changes (a new component detail page).
watch(
  () => props.prop.name,
  () => {
    elementSelected.value = 'None';
  },
);

function resolveSlotElement(
  componentName: string,
  slotElements?: Array<{
    __element: string;
    props?: Record<string, unknown>;
    children?: unknown;
  }>,
): unknown {
  if (slotElements) {
    const match = slotElements.find(el => el.__element === componentName);
    if (match) {
      return match as ElementDescriptor;
    }
  }
  // Fallback for common components without slotElements declared.
  switch (componentName) {
    case 'Icon':
      return {__element: 'Icon', props: {icon: 'check', size: 'sm'}};
    case 'Badge':
      return {__element: 'Badge', props: {label: 'Badge'}};
    default:
      return null;
  }
}

function onElementSwitch(on: boolean) {
  if (props.control.kind !== 'element') return;
  const opt = props.control.options[0];
  if (!opt) return;
  onChange(
    on ? resolveSlotElement(opt.componentName, props.prop.slotElements) : undefined,
  );
}
function onElementSelectorChange(next: string) {
  if (props.control.kind !== 'element') return;
  elementSelected.value = next;
  if (next === 'None' || next === '') {
    onChange(undefined);
  } else {
    const opt = props.control.options.find(o => o.label === next);
    if (opt) {
      onChange(resolveSlotElement(opt.componentName, props.prop.slotElements));
    }
  }
}

// ── slot-list ───────────────────────────────────────────────────────────────
const slotItems = computed(() =>
  Array.isArray(props.value) ? props.value : [],
);
function addSlotItem() {
  const slotEl = props.prop.slotElements?.[0];
  if (!slotEl) {
    return;
  }
  const count = slotItems.value.length;
  const n = count + 1;
  const tweaked = {...slotEl};
  const slotProps = {...(tweaked.props ?? {})};
  if (typeof slotProps.label === 'string') {
    slotProps.label = `${slotProps.label} ${n}`;
  }
  if (typeof slotProps.value === 'string') {
    slotProps.value = `${slotProps.value}-${n}`;
  }
  tweaked.props = slotProps;
  const children =
    typeof tweaked.children === 'string'
      ? `${tweaked.children} ${n}`
      : tweaked.children;
  const descriptor: ElementDescriptor = {
    ...tweaked,
    children,
  };
  onChange([...slotItems.value, descriptor]);
}
function removeSlotItem() {
  const count = slotItems.value.length;
  if (count > 0) {
    onChange(slotItems.value.slice(0, -1));
  }
}
</script>

<template>
  <Switch
    v-if="control.kind === 'boolean'"
    label=""
    :value="value === true"
    @change="(next: unknown) => onChange(next)" />

  <Selector
    v-else-if="control.kind === 'enum'"
    :label="prop.name"
    is-label-hidden
    :value="enumSelected"
    :options="enumOptions"
    @change="onEnumChange" />

  <Selector
    v-else-if="control.kind === 'input-status'"
    :label="prop.name"
    is-label-hidden
    :value="statusSelected"
    :options="enumOptions"
    @change="onStatusChange" />

  <Selector
    v-else-if="control.kind === 'theme'"
    label="Theme"
    is-label-hidden
    :value="themeSelected"
    :options="themeOptions.map(({value: v, label}) => ({value: v, label}))"
    @change="onThemeChange" />

  <Selector
    v-else-if="control.kind === 'syntax-theme'"
    label="Syntax theme"
    is-label-hidden
    :value="syntaxSelected"
    :options="syntaxOptions"
    @change="onSyntaxThemeChange" />

  <TextInput
    v-else-if="control.kind === 'string'"
    label=""
    placeholder="value"
    :value="stringValue"
    @change="onStringChange" />

  <NumberInput
    v-else-if="control.kind === 'number'"
    label=""
    :value="liveNumber.value()"
    :placeholder="prop.required ? undefined : 'unset'"
    :has-clear="!prop.required"
    @change="liveNumber.handleChange"
    @focus="liveNumber.handleFocus"
    @input="liveNumber.handleInput"
    @blur="liveNumber.handleBlur"
    @keydown="liveNumber.handleKeyDown" />

  <template v-else-if="control.kind === 'element'">
    <Switch
      v-if="control.options.length === 1"
      :label="control.options[0]?.label ?? ''"
      :value="value != null"
      @change="onElementSwitch" />
    <Selector
      v-else
      :label="prop.name"
      is-label-hidden
      placeholder="None"
      :value="value != null ? elementSelected : 'None'"
      :options="['None', ...control.options.map(o => o.label)]"
      @change="onElementSelectorChange" />
  </template>

  <HStack v-else-if="control.kind === 'slot-list'" :gap="2" vAlign="center">
    <Text type="supporting" color="secondary">
      {{ slotItems.length }} {{ control.options[0]?.label }}{{ slotItems.length !== 1 ? 's' : '' }}
    </Text>
    <HStack :gap="1">
      <IconButton
        label="Remove item"
        tooltip="Remove item"
        :icon="MinusIcon"
        variant="ghost"
        size="sm"
        :is-disabled="slotItems.length === 0"
        @click="removeSlotItem" />
      <IconButton
        label="Add item"
        tooltip="Add item"
        :icon="PlusIcon"
        variant="ghost"
        size="sm"
        @click="addSlotItem" />
    </HStack>
  </HStack>
</template>
