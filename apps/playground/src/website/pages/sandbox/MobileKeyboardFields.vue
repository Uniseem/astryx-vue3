<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Astryx Sandbox v0.7.17 (MIT).
import {ref} from 'vue';
import {VStack} from '@syntrofic/core/Stack';
import {NumberInput} from '@syntrofic/core/NumberInput';
import {Heading, Text} from '@syntrofic/core/Text';
import {TextArea} from '@syntrofic/core/TextArea';
import {TextInput} from '@syntrofic/core/TextInput';

const title = ref('');
const quantity = ref<number | null>(null);
const notes = ref('');
</script>

<template>
  <VStack :gap="4" :padding="4">
    <VStack :gap="2" class="mobile-keyboard-fields__intro">
      <Heading :level="3">Mobile keyboard</Heading>
      <Text type="supporting" color="secondary">
        Focus a field in the middle of the page, then close the keyboard. The
        page scrolls the field above the keyboard, and back when it closes.
      </Text>
    </VStack>
    <TextInput label="Title" v-model:value="title" />
    <NumberInput label="Quantity" v-model:value="quantity" />
    <TextArea label="Notes" v-model:value="notes" />
    <VStack class="mobile-keyboard-fields__tail" />
  </VStack>
</template>

<style scoped>
.mobile-keyboard-fields__intro { min-height: 60dvh; }
.mobile-keyboard-fields__tail { min-height: 60dvh; }
</style>
