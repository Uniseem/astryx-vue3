<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {ref} from 'vue';
import {Stack, TextInput} from '@syntrofic/core';
import {SearchIcon} from '../../../../../templates/shared/templateIcons';

const query = ref('');
const filter = ref('design systems');
</script>

<template>
  <div style="width: 300px">
    <Stack direction="vertical" :gap="3">
      <TextInput
        label="Search projects"
        is-label-hidden
        v-model:value="query"
        placeholder="Search projects…"
        :start-icon="SearchIcon"
        has-clear
      />
      <TextInput
        label="Filter projects"
        is-label-hidden
        v-model:value="filter"
        placeholder="Filter…"
        :start-icon="SearchIcon"
        has-clear
      />
    </Stack>
  </div>
</template>
