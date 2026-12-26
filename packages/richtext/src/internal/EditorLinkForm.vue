<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->
<script setup lang="ts">
import {computed, h, ref} from 'vue';
import {HStack, StackItem} from '@syntrofic/core/Stack';
import {Icon} from '@syntrofic/core/Icon';
import {IconButton} from '@syntrofic/core/IconButton';
import {TextInput} from '@syntrofic/core/TextInput';
import {useTranslator} from '@syntrofic/core/i18n';
import {isImeKeyEvent} from '@syntrofic/core/utils';
import {unlinkIcon} from './linkIcons';
const props = defineProps<{initialValue: string; editing: boolean; apply: (address: string) => boolean}>();
const emit = defineEmits<{remove: []; cancel: []}>();
const t = useTranslator();
const address = ref(props.initialValue);
const error = ref('');
const field = ref<{focus: () => void}>();
const applyLabel = computed(() => t(props.editing ? '@astryx.richTextEditor.link.update' : '@astryx.richTextEditor.link.add'));
const removeLabel = computed(() => t('@astryx.richTextEditor.link.remove'));
const cancelLabel = computed(() => t('@astryx.richTextEditor.link.cancel'));
function save() {
  if (props.apply(address.value)) return;
  error.value = t('@astryx.richTextEditor.link.invalidUrl');
  field.value?.focus();
}
function keydown(event: KeyboardEvent) {
  if (isImeKeyEvent(event)) return;
  if (event.key === 'Escape') { event.preventDefault(); emit('cancel'); }
  if (event.key === 'Enter' && event.target instanceof HTMLInputElement) event.preventDefault();
}
</script>
<template>
  <div @keydown="keydown">
    <HStack :gap="1" :vAlign="'start'">
      <StackItem size="fill">
        <TextInput ref="field" :label="t('@astryx.richTextEditor.link.url')" is-label-hidden :value="address" size="sm"
          has-auto-focus width="100%" auto-complete="url" input-mode="url" :has-spell-check="false"
          :placeholder="t('@astryx.richTextEditor.link.urlPlaceholder')"
          :status="error ? {type: 'error', message: error} : undefined" status-variant="detached"
          @change="value => { address = value; error = ''; }" @enter="save" />
      </StackItem>
      <IconButton :label="applyLabel" :tooltip="applyLabel" :icon="h(Icon, {icon: 'check'})" variant="ghost" size="sm" @click="save" />
      <IconButton v-if="editing" :label="removeLabel" :tooltip="removeLabel" :icon="unlinkIcon()" variant="ghost" size="sm" @click="emit('remove')" />
      <IconButton :label="cancelLabel" :tooltip="cancelLabel" :icon="h(Icon, {icon: 'close'})" variant="ghost" size="sm" @click="emit('cancel')" />
    </HStack>
  </div>
</template>
<style>
@layer astryx-base {
  .astryx-rich-text-editor__marker { position: absolute; width: 1px; pointer-events: none; }
}
</style>
