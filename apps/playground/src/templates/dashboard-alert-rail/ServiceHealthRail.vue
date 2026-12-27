<script setup lang="ts">
import {computed} from 'vue';
import {Badge} from '@syntrofic/core/Badge';
import {EmptyState} from '@syntrofic/core/EmptyState';
import {Icon} from '@syntrofic/core/Icon';
import {List, ListItem} from '@syntrofic/core/List';
import {HStack, StackItem, VStack} from '@syntrofic/core/Stack';
import {StatusDot} from '@syntrofic/core/StatusDot';
import {Heading, Text} from '@syntrofic/core/Text';
import {Timestamp} from '@syntrofic/core/Timestamp';
import {Token} from '@syntrofic/core/Token';
import {NotificationActiveIcon, ServerIcon, SuccessIcon} from '../shared/templateIcons';
import {ALERT_ORDER, ALERT_STATE_TOKEN, ALERTS, SEVERITY_RANK, STATUS_DOT, STATUS_LABEL} from './data';
import type {HostRow} from './data';

const props = defineProps<{rows: HostRow[]; context: string; sticky?: boolean; section: 'alerts' | 'services'}>();
const firing = ALERTS.filter(alert => alert.state === 'firing').length;
const groups = ALERT_ORDER.map(state => ({state, items: ALERTS.filter(alert => alert.state === state)}))
  .filter(group => group.items.length > 0);
const services = computed(() => [...props.rows].sort((a, b) =>
  SEVERITY_RANK[a.status] - SEVERITY_RANK[b.status] || b.errorRate - a.errorRate));
function errorColor(rate: number): 'red' | 'yellow' | 'green' {
  if (rate >= 5) return 'red';
  return rate >= 1.5 ? 'yellow' : 'green';
}
function formatRpm(rpm: number): string {
  return rpm >= 1000 ? `${(rpm / 1000).toFixed(1)}k rpm` : `${rpm} rpm`;
}
</script>

<template>
  <VStack :gap="0">
    <VStack :gap="0" :class="{'tpl-health-sticky-wrap': sticky}">
      <VStack :gap="1" :padding="4" class="tpl-health-band">
        <HStack :gap="2" vAlign="center">
          <Icon :icon="section === 'alerts' ? NotificationActiveIcon : ServerIcon" size="sm"
            :color="section === 'alerts' && firing > 0 ? 'error' : 'secondary'" />
          <StackItem size="fill">
            <Heading :level="3">{{ section === 'alerts' ? 'Active alerts' : 'Service breakdown' }}</Heading>
          </StackItem>
          <Badge v-if="section === 'alerts'" :label="firing + ' firing'" :variant="firing > 0 ? 'error' : 'neutral'" />
          <Badge v-else :label="String(rows.length)" variant="neutral" />
        </HStack>
        <Text type="supporting" color="secondary">
          {{ section === 'alerts' ? ALERTS.length + ' in the last 24h · newest first' : context }}
        </Text>
      </VStack>
    </VStack>

    <template v-if="section === 'alerts'">
      <EmptyState v-if="groups.length === 0" title="All clear"
        description="No active alerts across the selected environment." is-compact>
        <template #icon><Icon :icon="SuccessIcon" size="lg" color="success" /></template>
      </EmptyState>
      <List v-for="group in groups" v-else :key="group.state" density="compact" has-dividers>
        <ListItem v-for="alert in group.items" :key="alert.id" :label="alert.title" :description="alert.service">
          <template #start>
            <StatusDot :variant="STATUS_DOT[alert.severity]" :label="alert.severity"
              :is-pulsing="alert.state === 'firing' && alert.severity === 'critical'" />
          </template>
          <template #end>
            <VStack :gap="1" h-align="end">
              <Token size="sm" :color="ALERT_STATE_TOKEN[alert.state].color" :label="ALERT_STATE_TOKEN[alert.state].label" />
              <Timestamp :value="alert.at" format="relative" color="secondary" />
            </VStack>
          </template>
        </ListItem>
      </List>
    </template>

    <template v-else>
      <EmptyState v-if="services.length === 0" title="No services in this view"
        description="Nothing reports in the selected environment and region. Try widening the region filter." is-compact>
        <template #icon><Icon :icon="ServerIcon" size="lg" /></template>
      </EmptyState>
      <List v-else density="compact" has-dividers>
        <ListItem v-for="row in services" :key="row.id" :label="row.service"
          :description="row.region + ' · ' + row.instances + ' hosts · ' + formatRpm(row.rpm)">
          <template #start>
            <StatusDot :variant="STATUS_DOT[row.status]" :label="STATUS_LABEL[row.status]" :is-pulsing="row.status === 'critical'" />
          </template>
          <template #end>
            <VStack :gap="1" h-align="end">
              <HStack :gap="1" vAlign="center">
                <Text type="supporting" color="secondary">p99</Text>
                <Text type="body" weight="semibold">{{ row.p99 }} ms</Text>
              </HStack>
              <Token size="sm" :color="errorColor(row.errorRate)" :label="row.errorRate.toFixed(1) + '% err'" />
            </VStack>
          </template>
        </ListItem>
      </List>
    </template>
  </VStack>
</template>

<style scoped>
.tpl-health-band {background: color-mix(in srgb, var(--color-background-muted) 50%, transparent);}
.tpl-health-sticky-wrap {position: sticky; top: 0; z-index: 1; background: var(--color-background-surface);}
</style>
