<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Vue replication of the PropRow in
// apps/docsite/src/app/playground/propertyEditor/PropertyEditor.tsx.

/**
 * @file PropertyEditorPropRow.vue
 * @input one PropDoc, the target instance, and the current draft source
 * @output one editable knob row (boolean/enum/string/number) or a read-only note
 * @position Properties popover — a single prop line in the instance editor.
 *
 * Changing the control performs a targeted source-range edit against the
 * draft (see vueInstances.ts) and reports the new source upward; the parent
 * buffers it and only writes back to the playground on "Apply". Props set to
 * an expression are shown read-only ("set in code") to avoid clobbering.
 */
import {computed} from 'vue';
import {Text} from '@syntrofic/core/Text';
import {Selector} from '@syntrofic/core/Selector';
import {Switch} from '@syntrofic/core/Switch';
import {TextInput} from '@syntrofic/core/TextInput';
import {ListItem} from '@syntrofic/core/List';
import PropertyEditorNumberControl from './PropertyEditorNumberControl.vue';
import {
  coerceDefault,
  coerceEnumOption,
  parsePropType,
  type EnumPropControlDescriptor,
} from './parsePropType';
import {
  attrNameMatches,
  formatAttr,
  kebabCase,
  removeAttribute,
  setAttribute,
  type AttrInfo,
  type InstanceInfo,
} from './vueInstances';
import {isEditable} from './isSupportedProp';
import type {PropDoc} from './componentLookup';

const NUMERIC_RE = /^-?\d+(\.\d+)?$/;

const props = defineProps<{
  prop: PropDoc;
  instance: InstanceInfo;
  code: string;
  onCodeChange: (code: string) => void;
}>();

const control = computed(() =>
  parsePropType(props.prop.type, props.prop.name, props.prop.slotElements),
);

const attr = computed<AttrInfo | undefined>(() =>
  props.instance.attrs.find(a => attrNameMatches(a.name, props.prop.name)),
);

const editable = computed(() => isEditable(control.value, attr.value));

/**
 * The spelling a rewrite should use: the user's own spelling when the
 * attribute exists (kebab or camel), kebab-case for fresh insertions.
 */
function spell(): string {
  return attr.value?.sourceName ?? kebabCase(props.prop.name);
}

function commit(
  kind: 'boolean' | 'string' | 'number' | 'enum',
  value: string | number | boolean | null,
): void {
  const {code, instance, prop} = props;
  let next: string;
  if (kind === 'boolean') {
    next = value
      ? setAttribute(code, instance, prop.name, formatAttr(spell(), 'boolean', true))
      : removeAttribute(code, instance, prop.name);
  } else if (kind === 'string') {
    next =
      value === ''
        ? removeAttribute(code, instance, prop.name)
        : setAttribute(
            code,
            instance,
            prop.name,
            formatAttr(spell(), 'string', String(value)),
          );
  } else if (kind === 'number') {
    // A cleared number returns the prop to unset rather than writing a
    // literal (e.g. width 0, which collapses sizing props).
    next =
      value == null
        ? removeAttribute(code, instance, prop.name)
        : setAttribute(
            code,
            instance,
            prop.name,
            formatAttr(spell(), 'number', value),
          );
  } else {
    // Enum commits always carry a concrete option value; treat a null (only
    // emitted by the number control) as clearing the attribute.
    if (value == null) {
      next = removeAttribute(code, instance, prop.name);
    } else {
      const numeric = typeof value === 'number' || NUMERIC_RE.test(String(value));
      const attrKind =
        typeof value === 'boolean' ? 'boolean' : numeric ? 'number' : 'string';
      next = setAttribute(
        code,
        instance,
        prop.name,
        formatAttr(
          spell(),
          attrKind,
          numeric && typeof value !== 'number' ? Number(value) : value,
        ),
      );
    }
  }
  props.onCodeChange(next);
}

// ——— control state derivations (mirror upstream's per-kind reads) ———

const boolChecked = computed(() => {
  if (attr.value) {
    return attr.value.value === true;
  }
  return coerceDefault(props.prop.default, control.value) === true;
});

const enumValue = computed(() => {
  const ctrl = control.value as EnumPropControlDescriptor;
  const def = coerceDefault(props.prop.default, control.value) as
    | string
    | undefined;
  return String(attr.value?.value ?? def ?? ctrl.options[0]);
});

const enumOptions = computed(
  () => (control.value as EnumPropControlDescriptor).options ?? [],
);

const stringValue = computed(() =>
  typeof attr.value?.value === 'string' ? (attr.value.value as string) : '',
);

const numberValue = computed(() => {
  if (typeof attr.value?.value === 'number') {
    return attr.value.value as number;
  }
  const def = coerceDefault(props.prop.default, control.value) as
    | number
    | undefined;
  // Reflect the actual source state: a prop that isn't set in code (and has
  // no default) is unset, not `0`.
  return def ?? null;
});

function onBooleanChange(next: boolean): void {
  commit('boolean', next);
}
function onEnumChange(next: string | null): void {
  if (next == null) {
    commit('enum', null);
    return;
  }
  commit('enum', coerceEnumOption(control.value as EnumPropControlDescriptor, next));
}
function onStringChange(next: string): void {
  commit('string', next);
}
function onNumberChange(next: number | null): void {
  commit('number', next);
}

const inputControlStyle = {width: '160px'};
</script>

<template>
  <ListItem>
    <template #label>
      <Text type="body" weight="bold">{{ prop.name }}</Text>
    </template>
    <template #end>
      <Text
        v-if="!editable"
        type="supporting"
        :color="attr ? 'secondary' : 'disabled'">
        {{ attr ? 'set in code' : '—' }}
      </Text>
      <Switch
        v-else-if="control.kind === 'boolean'"
        :label="prop.name"
        is-label-hidden
        :value="boolChecked"
        @change="onBooleanChange" />
      <Selector
        v-else-if="control.kind === 'enum'"
        :label="prop.name"
        is-label-hidden
        size="sm"
        :value="enumValue"
        :options="enumOptions"
        @change="onEnumChange"
        :control-xstyle="inputControlStyle" />
      <TextInput
        v-else-if="control.kind === 'string'"
        :label="prop.name"
        is-label-hidden
        placeholder="value"
        :value="stringValue"
        @change="onStringChange"
        :control-xstyle="inputControlStyle" />
      <PropertyEditorNumberControl
        v-else
        :label="prop.name"
        :value="numberValue"
        :is-required="!!prop.required"
        :on-change="onNumberChange" />
    </template>
  </ListItem>
</template>
