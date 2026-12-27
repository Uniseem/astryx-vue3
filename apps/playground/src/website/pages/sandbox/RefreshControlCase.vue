<script setup lang="ts">
// Adapted from meta/astryx apps/sandbox (raw)/pages/refresh-control/page.tsx,
// © Meta Platforms, Inc. and affiliates (MIT).
//
// A bare page with a RefreshControl list in a fixed-height card, above rows
// that make the document scroll. A pull past the trigger refreshes for
// 1.5 s: the list settles below the spinner, then returns to the top.
import {ref} from 'vue';
import {REFRESH_REVEAL_VAR, useRefreshControl} from '@syntrofic/lab';
import {Card} from '@syntrofic/core/Card';
import {VStack} from '@syntrofic/core/Stack';
import {List, ListItem} from '@syntrofic/core/List';
import {Spinner} from '@syntrofic/core/Spinner';
import {Heading, Text} from '@syntrofic/core/Text';

const REFRESH_MS = 1500;
const LIST_ROWS = Array.from({length: 30}, (_, index) => `Message ${index + 1}`);
const PAGE_ROWS = Array.from({length: 30}, (_, index) => `Row ${index + 1}`);

const count = ref(0);
async function onRefresh() {
  await new Promise<void>(resolve => setTimeout(resolve, REFRESH_MS));
  count.value += 1;
}
const control = useRefreshControl({onRefresh, announce: 'Refreshing'});
</script>

<template>
  <VStack :gap="4" :padding="4">
    <VStack :gap="1">
      <Heading :level="1">Refresh control</Heading>
      <Text color="secondary">
        With the messages at the top, pull them down past the spinner and let
        go. They wait below the spinner while the refresh runs, then go back
        to the top.
      </Text>
    </VStack>
    <Text>Refreshed {{ count }} times</Text>
    <Card height="60dvh" :padding="0">
      <div class="rc-scroller" role="region" aria-label="Messages" tabindex="0">
        <div :ref="control.contentRef" class="rc-content" :aria-busy="control.isRefreshing.value || undefined">
          <List has-dividers>
            <ListItem v-for="row in LIST_ROWS" :key="row" :label="row" />
          </List>
          <div class="rc-band">
            <div :ref="control.indicatorRef" aria-hidden="true" class="rc-indicator">
              <span :style="{opacity: `var(${REFRESH_REVEAL_VAR}, 0)`}">
                <Spinner size="lg" shade="subtle" />
              </span>
            </div>
          </div>
        </div>
      </div>
    </Card>
    <VStack :gap="2">
      <Text v-for="row in PAGE_ROWS" :key="row" color="secondary">{{ row }}</Text>
    </VStack>
  </VStack>
</template>

<style scoped>
.rc-scroller {
  height: 100%;
  overflow-y: auto;
}
.rc-content {
  position: relative;
}
/* The indicator's band sits above the content, inside a box that clips it. */
.rc-band {
  position: absolute;
  inset-inline: 0;
  bottom: 100%;
  height: 100lvh;
  overflow: hidden;
  pointer-events: none;
}
.rc-indicator {
  position: absolute;
  inset-inline: 0;
  bottom: 0;
  height: 60px;
  display: flex;
  align-items: center;
  justify-content: center;
}
</style>
