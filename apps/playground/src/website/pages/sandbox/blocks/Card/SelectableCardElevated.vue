<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {ref} from 'vue';
import {Grid} from '@syntrofic/core/Grid';
import {SelectableCard} from '@syntrofic/core/SelectableCard';
import {Text} from '@syntrofic/core/Text';

const UPDATES = [
  {id: 'email', name: 'Email updates'},
  {id: 'digest', name: 'Weekly digest'},
];
const selected = ref(new Set(['digest']));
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
  <Grid :columns="2" :gap="3" :width="420" max-width="100%">
    <SelectableCard v-for="update in UPDATES" :key="update.id" :label="update.name"
      :is-selected="selected.has(update.id)" elevation="low"
      @change="(isNow: boolean) => toggle(update.id, isNow)">
      <Text type="body" weight="bold">{{ update.name }}</Text>
      <Text type="supporting" color="secondary">The resting shadow stays put — the selection ring layers on top.</Text>
    </SelectableCard>
  </Grid>
</template>
