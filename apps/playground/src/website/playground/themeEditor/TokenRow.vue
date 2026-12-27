<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Vue replication of apps/docsite/src/app/playground/themeEditor/TokenRow.tsx

/**
 * @file TokenRow.vue
 * @input token name + preview/input slots
 * @output standard token-editor row: readable label left, preview + input right
 * @position playground/themeEditor — shared row layout.
 */
import {computed} from 'vue';
import {Text} from '@syntrofic/core/Text';
import {HStack, StackItem} from '@syntrofic/core/Stack';
import {getTokenLabel} from './helpers';

const props = defineProps<{tokenName: string}>();
const label = computed(() => getTokenLabel(props.tokenName));
</script>

<template>
  <HStack :gap="3" vAlign="center" justify="between" class="te-token-row">
    <StackItem size="fill" class="te-token-row__label">
      <Text type="body" color="primary" :max-lines="1">{{ label }}</Text>
    </StackItem>
    <HStack :gap="2" vAlign="center" class="te-token-row__controls">
      <slot name="preview" />
      <slot name="input" />
    </HStack>
  </HStack>
</template>

<style scoped>
.te-token-row {
  padding-block: var(--spacing-2);
}
/* minWidth: 0 lets the label truncate (maxLines) instead of overflowing. */
.te-token-row__label {
  min-width: 0;
}
.te-token-row__controls {
  flex-shrink: 0;
}
</style>
