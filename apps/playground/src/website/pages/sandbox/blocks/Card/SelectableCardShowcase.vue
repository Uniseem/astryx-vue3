<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {ref} from 'vue';
import {SelectableCard} from '@syntrofic/core/SelectableCard';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Heading, Text} from '@syntrofic/core/Text';

const addOns = [
  {id: 'storage', name: 'Extra storage', price: '+$5/mo', desc: '100 GB more space'},
  {id: 'support', name: 'Priority support', price: '+$15/mo', desc: 'Replies within an hour'},
  {id: 'backups', name: 'Daily backups', price: '+$10/mo', desc: 'Kept for 30 days'},
];
const selected = ref(new Set(['backups']));
const toggle = (id: string, isNow: boolean) => {
  const next = new Set(selected.value);
  if (isNow) {
    next.add(id);
  } else {
    next.delete(id);
  }
  selected.value = next;
};
</script>

<template>
  <HStack :gap="3">
    <SelectableCard v-for="addOn in addOns" :key="addOn.id" :label="addOn.name" :width="180"
      :is-selected="selected.has(addOn.id)" @change="(isNow: boolean) => toggle(addOn.id, isNow)">
      <VStack :gap="1">
        <Heading :level="4">{{ addOn.name }}</Heading>
        <Text type="large" weight="bold">{{ addOn.price }}</Text>
        <Text type="supporting" color="secondary">{{ addOn.desc }}</Text>
      </VStack>
    </SelectableCard>
  </HStack>
</template>
