<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {Card} from '@syntrofic/core/Card';
import {VStack} from '@syntrofic/core/Stack';
import {Text} from '@syntrofic/core/Text';
</script>

<template>
  <VStack :gap="4" :max-width="400">
    <VStack :gap="2">
      <Text type="label">Break-word (default for all truncation)</Text>
      <Card :width="200">
        <Text type="body" :max-lines="2" word-break="break-word">
          This is a verylongunbreakableword for a break-word example
        </Text>
      </Card>
    </VStack>
    <VStack :gap="2">
      <Text type="label">Break-all (explicit opt-in)</Text>
      <Card :width="200">
        <Text type="body" :max-lines="2" word-break="break-all">
          Breaks anywhere: abcdefghijklmnopqrstuvwxyz0123456789
        </Text>
      </Card>
    </VStack>
  </VStack>
</template>
