<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Vue replication of apps/docsite/src/app/playground/propertyEditor/PropertyEditor.tsx.

/**
 * @file PropertyEditor.vue
 * @input Current editor code + the selected instance + onCodeChange callback
 * @output Literal-bound prop knobs for one component instance + "Apply" footer
 * @position Playground in-preview "Properties" popover (anchored to the
 *   selection badge).
 *
 * Parses the code and renders the docs-style props table for the externally
 * selected component instance. Changing a knob performs a targeted
 * source-range edit (see vueInstances.ts) against a local draft; edits are
 * buffered and only written back through onCodeChange when the user clicks
 * "Apply" (pinned at the bottom of the popover, outside the scroll area).
 * Only literal props (boolean / enum / string / number) are editable; enum
 * controls preserve typed option values for mixed literal unions. Props set
 * to an expression are shown read-only ("set in code") to avoid clobbering.
 */
import {computed, ref, watch} from 'vue';
import {Layout, LayoutContent, LayoutFooter} from '@syntrofic/core/Layout';
import {Text} from '@syntrofic/core/Text';
import {EmptyState} from '@syntrofic/core/EmptyState';
import {List} from '@syntrofic/core/List';
import {Center} from '@syntrofic/core/Center';
import {Button} from '@syntrofic/core/Button';
import {analyzeCode, type InstanceInfo} from './vueInstances';
import {isSupportedProp} from './isSupportedProp';
import {getComponentByModule} from './componentLookup';
import PropertyEditorPropRow from './PropertyEditorPropRow.vue';

const props = defineProps<{
  code: string;
  onCodeChange: (code: string) => void;
  /** The component instance to edit (chosen via the in-preview selection). */
  externalSelection: {component: string; instanceIndex: number};
  /** Called after edits are flushed via "Apply" (e.g. to close the popover). */
  onApplied?: () => void;
}>();

// Buffer prop edits locally; knobs mutate the draft and only take effect when
// the user clicks "Apply". Re-sync whenever the upstream source changes (after
// an Apply round-trips, or when the code is edited elsewhere).
const draft = ref(props.code);
watch(
  () => props.code,
  next => {
    draft.value = next;
  },
);
const isDirty = computed(() => draft.value !== props.code);

function applyChanges(): void {
  if (isDirty.value) {
    props.onCodeChange(draft.value);
  }
  props.onApplied?.();
}

// Re-parse the draft on every change; keep the last good parse on syntax
// errors.
let lastGoodInstances: InstanceInfo[] = [];
const instances = computed<InstanceInfo[]>(() => {
  const parsed = analyzeCode(draft.value);
  if (parsed != null) {
    lastGoodInstances = parsed;
    return parsed;
  }
  return lastGoodInstances;
});

const componentInstances = computed(() =>
  instances.value.filter(i => i.component === props.externalSelection.component),
);

const entry = computed(() => getComponentByModule(props.externalSelection.component));

const targetInstance = computed(() => {
  const list = componentInstances.value;
  if (list.length === 0) {
    return undefined;
  }
  return list[Math.min(props.externalSelection.instanceIndex, list.length - 1)];
});

const editableProps = computed(() => (entry.value?.props ?? []).filter(isSupportedProp));

const orderedProps = computed(() => {
  const required = editableProps.value.filter(p => p.required);
  const optional = editableProps.value.filter(p => !p.required);
  return [...required, ...optional];
});

const emptyBody = computed<'no-components' | 'no-entry' | 'no-editable' | null>(() => {
  if (instances.value.length === 0) {
    return 'no-components';
  }
  if (!entry.value) {
    return 'no-entry';
  }
  if (editableProps.value.length === 0) {
    return 'no-editable';
  }
  return null;
});

const contentScrollStyle = {maxHeight: '360px'};
const applyBtnStyle = {width: '100%'};
const emptyWrapStyle = {flex: 1, padding: 'var(--spacing-6)'};
</script>

<template>
  <Center v-if="emptyBody === 'no-components'" :xstyle="emptyWrapStyle">
    <EmptyState
      title="No components detected"
      description="Add a component in the Code tab to view properties."
      is-compact />
  </Center>
  <Layout v-else height="auto">
    <template #content>
      <LayoutContent :padding="3" :xstyle="contentScrollStyle">
        <Text v-if="emptyBody === 'no-entry'" type="supporting" color="secondary">
          {{ externalSelection.component }} is not part of @astryxdesign/core — no editable props.
        </Text>
        <Text v-else-if="emptyBody === 'no-editable'" type="supporting" color="secondary">
          {{ entry?.displayName }} has no editable props.
        </Text>
        <List v-else-if="targetInstance">
          <PropertyEditorPropRow
            v-for="prop in orderedProps"
            :key="prop.name"
            :prop="prop"
            :instance="targetInstance"
            :code="draft"
            :on-code-change="(next: string) => (draft = next)" />
        </List>
      </LayoutContent>
    </template>
    <template #footer>
      <LayoutFooter has-divider :padding="3">
        <Button
          label="Apply"
          variant="primary"
          :is-disabled="!isDirty"
          :xstyle="applyBtnStyle"
          @click="applyChanges" />
      </LayoutFooter>
    </template>
  </Layout>
</template>
