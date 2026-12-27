<script setup lang="ts">
import {computed} from 'vue';
import {Icon} from '@syntrofic/core/Icon';
import {HStack} from '@syntrofic/core/Stack';
import {Text} from '@syntrofic/core/Text';
import {VisuallyHidden} from '@syntrofic/core/VisuallyHidden';
import {StarIcon, StarSolidIcon} from '../shared/templateIcons';

const props = defineProps<{rating: number; count?: number}>();
const filled = computed(() => Math.round(props.rating));
const empty = computed(() => 5 - filled.value);
</script>

<template>
  <HStack :gap="1" vAlign="center">
    <Icon v-for="i in filled" :key="'full-' + i" :icon="StarSolidIcon" size="sm" />
    <Icon v-for="i in empty" :key="'empty-' + i" :icon="StarIcon" size="sm" />
    <VisuallyHidden v-if="count === undefined">{{ 'Rated ' + rating + ' out of 5' }}</VisuallyHidden>
    <Text v-else type="body" color="secondary">{{ rating }} ({{ count.toLocaleString('en-US') }})</Text>
  </HStack>
</template>
