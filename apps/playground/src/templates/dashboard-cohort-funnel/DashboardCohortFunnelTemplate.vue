<script setup lang="ts">
import {computed, h, ref} from 'vue';
import {Button} from '@syntrofic/core/Button';
import {Card} from '@syntrofic/core/Card';
import {Divider} from '@syntrofic/core/Divider';
import {Grid} from '@syntrofic/core/Grid';
import {Layout, LayoutContent, LayoutHeader} from '@syntrofic/core/Layout';
import {SegmentedControl, SegmentedControlItem} from '@syntrofic/core/SegmentedControl';
import {Selector} from '@syntrofic/core/Selector';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Table, pixel} from '@syntrofic/core/Table';
import type {TableColumn} from '@syntrofic/core/Table';
import {Heading, Text} from '@syntrofic/core/Text';
import {useToast} from '@syntrofic/core/Toast';
import {Token} from '@syntrofic/core/Token';
import {Tooltip} from '@syntrofic/core/Tooltip';
import {Icon} from '@syntrofic/core/Icon';
import DashboardLineChart from '../shared/DashboardLineChart.vue';
import {ArrowDownIcon, ArrowUpIcon, TrendDownIcon} from '../shared/templateIcons';
import {
  COHORTS, FUNNEL_COLORS, FUNNEL_STAGES, KPIS, MAX_WEEKS, SEGMENT_OPTIONS, TREND, TREND_SERIES,
  TREND_TICKS, WINDOW_FACTOR, retentionColor,
} from './data';
import type {FunnelWindow, Segment} from './data';
import {niceTicks, tickText} from '../shared/rechartsTicks';

const segment = ref<Segment>('all');
const funnelWindow = ref<FunnelWindow>('30d');
const windows: FunnelWindow[] = ['7d', '30d', '90d'];
const showToast = useToast();
const visitors = computed(() => FUNNEL_STAGES[0].users[segment.value]);
const headlineVisitors = computed(() => Math.round(visitors.value * WINDOW_FACTOR[funnelWindow.value]));
const conversion = computed(() =>
  FUNNEL_STAGES[FUNNEL_STAGES.length - 1].users[segment.value] / visitors.value * 100);
const bars = computed(() => FUNNEL_STAGES.map((stage, index) => {
  const users = stage.users[segment.value];
  const previous = FUNNEL_STAGES[index - 1];
  return {...stage, users,
    // tooltip 文案仍是「% of top」（上游 pctOfTop = users/visitors）；
    // 条形宽度按 recharts 轴域（niceTicks 扩展后的最大值）缩放。
    share: users / visitors.value * 100,
    width: users / funnelAxisMax.value * 100,
    step: previous ? {label: previous.label + ' → ' + stage.label, amount: users / previous.users[segment.value] * 100} : null,
    color: FUNNEL_COLORS[index % FUNNEL_COLORS.length]};
}));
const trendDates = TREND.map(point => point.label);
const trendSeries = TREND_SERIES.map(line => ({
  label: line.name, color: line.color, values: TREND.map(point => point[line.key]),
}));
const formatCount = (value: number) => value.toLocaleString('en-US');
// 上游 funnel 用 recharts `<XAxis type="number">`：domain [0,'auto'] = [0, 最大值]，
// 自适应 niceTicks 生成数值刻度（30d all-segments → 0/35000/70000/105000/140000）。
const funnelTicks = computed(() => niceTicks(0, visitors.value));
// recharts 的 niceTicks 会扩展 domain 到刻度范围（combineAxisDomainWithNiceTicks），
// 条形与刻度共用同一比例尺：x = value / tickMax。
const funnelAxisMax = computed(() => funnelTicks.value[funnelTicks.value.length - 1] || 1);
const funnelTickItems = computed(() => funnelTicks.value.map(tick => ({
  text: tickText(tick),
  x: tick / funnelAxisMax.value * 100,
})));

const cohortRows = COHORTS.map((row, index) => ({...row, id: 'cohort-' + index}));
type CohortRow = typeof cohortRows[number] & Record<string, unknown>;
const cohortColumns: TableColumn<CohortRow>[] = [
  {key: 'label', header: 'Cohort', width: pixel(150)},
  {key: 'size', header: 'Users', width: pixel(90), renderCell: row => formatCount(row.size)},
  ...Array.from({length: MAX_WEEKS}, (_, week): TableColumn<CohortRow> => ({
    key: 'w' + week, header: 'W' + week, width: pixel(72),
    renderCell: row => {
      const percentage = row.retention[week];
      return percentage === undefined
        ? h(Text, {type: 'supporting', color: 'secondary'}, () => '—')
        : h(Token, {size: 'sm', color: retentionColor(percentage), label: percentage + '%'});
    },
  })),
];
const legend = [
  {label: '< 32%', color: 'red'}, {label: '32–40%', color: 'orange'},
  {label: '40–50%', color: 'yellow'}, {label: '50–70%', color: 'teal'},
  {label: '≥ 70%', color: 'green'},
] as const;

function exportFunnel() {
  showToast({body: 'Demo: this funnel and cohort report would export here', uniqueID: 'export-funnel'});
}
</script>

<template>
  <Layout height="fill" :padding="4" :content-width="1440">
    <template #header>
      <LayoutHeader has-divider>
        <HStack :gap="3" vAlign="center" h-align="between" wrap="wrap">
          <VStack>
            <Heading :level="1">Funnel &amp; cohort analytics</Heading>
            <Text type="supporting" color="secondary">
              {{ formatCount(headlineVisitors) }} visitors · {{ conversion.toFixed(1) }}% end-to-end conversion
            </Text>
          </VStack>
          <HStack :gap="2" wrap="wrap">
            <SegmentedControl label="Funnel window" :value="funnelWindow" @update:value="funnelWindow = $event as FunnelWindow">
              <SegmentedControlItem v-for="option in windows" :key="option" :label="option" :value="option" />
            </SegmentedControl>
            <Selector label="Segment" is-label-hidden :options="SEGMENT_OPTIONS" :value="segment" @update:value="segment = $event as Segment" />
            <Button label="Export" variant="secondary" @click="exportFunnel" />
          </HStack>
        </HStack>
      </LayoutHeader>
    </template>
    <template #content>
      <LayoutContent role="main">
        <VStack :gap="10">
          <VStack :gap="4">
            <Grid :columns="{minWidth: 240, repeat: 'fit'}" :gap="3">
              <Card v-for="kpi in KPIS[segment]" :key="kpi.key" :padding="4">
                <VStack :gap="1">
                  <Text type="label" color="secondary">{{ kpi.label }}</Text>
                  <HStack :gap="3">
                    <Heading :level="1" :accessibility-level="2">{{ kpi.value }}</Heading>
                    <HStack :gap="1" vAlign="center">
                      <Icon :icon="kpi.delta >= 0 ? ArrowUpIcon : ArrowDownIcon" size="xsm"
                        :color="(kpi.higherIsBetter ? kpi.delta >= 0 : kpi.delta <= 0) ? 'success' : 'error'" />
                      <Text type="supporting" color="secondary">
                        {{ (kpi.delta >= 0 ? '+' : '') + kpi.delta.toFixed(1) }} pts vs. prior
                      </Text>
                    </HStack>
                  </HStack>
                </VStack>
              </Card>
            </Grid>
            <Card :padding="6">
              <VStack :gap="6">
                <HStack :gap="3" vAlign="center" wrap="wrap">
                  <Heading :level="2">Conversion funnel</Heading>
                  <Text type="supporting" color="secondary">{{ SEGMENT_OPTIONS.find(option => option.value === segment)?.label }} · {{ funnelWindow }}</Text>
                </HStack>
                <div class="tpl-funnel-chart" role="list" aria-label="Conversion funnel stage users">
                  <!-- 上游 recharts `<XAxis>` 刻度在 SVG DOM 中先于所有图形元素
                       （innerText 顺序：刻度 → 条目标签）；视觉位置用 order 保持在底部。 -->
                  <div class="tpl-funnel-row tpl-funnel-axis-row" aria-hidden="true">
                    <span />
                    <div class="tpl-funnel-axis">
                      <span v-for="tick in funnelTickItems" :key="tick.text" class="tpl-funnel-tick"
                        :style="{insetInlineStart: tick.x + '%'}">{{ tick.text }}</span>
                    </div>
                  </div>
                  <div v-for="stage in bars" :key="stage.key" class="tpl-funnel-row" role="listitem">
                    <Text type="supporting">{{ stage.label }}</Text>
                    <Tooltip :content="`${stage.label} · ${formatCount(stage.users)} users · ${stage.share.toFixed(1)}% of top${stage.step ? ' · ' + stage.step.amount.toFixed(1) + '% from previous step' : ''}`">
                      <div class="tpl-funnel-track" tabindex="0">
                        <div :style="{width: stage.width + '%', background: stage.color}" />
                      </div>
                    </Tooltip>
                  </div>
                </div>
                <Divider />
                <Grid :columns="{minWidth: 200, repeat: 'fit'}" :gap="3">
                  <template v-for="stage in bars" :key="stage.key">
                    <VStack v-if="stage.step" :gap="1">
                      <Text type="label" color="secondary">{{ stage.step.label }}</Text>
                      <HStack :gap="2" vAlign="center">
                        <Heading :level="2" :accessibility-level="3">{{ stage.step.amount.toFixed(1) }}%</Heading>
                        <Token size="sm" :color="(100 - stage.step.amount) >= 55 ? 'red' : 'green'"
                          :label="'-' + (100 - stage.step.amount).toFixed(0) + '%'">
                          <template #icon><Icon :icon="TrendDownIcon" size="xsm" color="inherit" /></template>
                        </Token>
                      </HStack>
                    </VStack>
                  </template>
                </Grid>
              </VStack>
            </Card>
            <Card :padding="6">
              <VStack :gap="6">
                <HStack :gap="3" vAlign="center" wrap="wrap">
                  <Heading :level="2">Conversion over time</Heading>
                  <Text type="supporting" color="secondary">Stage conversion rates · trailing {{ TREND.length }} weeks</Text>
                </HStack>
                <DashboardLineChart label="Conversion over time" :height="280" :labels="trendDates" :ticks="TREND_TICKS" :series="trendSeries" unit="%" />
              </VStack>
            </Card>
          </VStack>
          <Divider />
          <VStack :gap="6">
            <HStack :gap="3" vAlign="center" wrap="wrap">
              <Heading :level="2">Weekly retention cohorts</Heading>
              <Text type="supporting" color="secondary">Signup week × weeks since signup</Text>
            </HStack>
            <Card :padding="6">
              <VStack :gap="6">
                <Table :data="cohortRows" :columns="cohortColumns" id-key="id" density="balanced" dividers="rows" />
                <HStack :gap="2" vAlign="center" wrap="wrap">
                  <Text type="supporting" color="secondary">Retention:</Text>
                  <Token v-for="item in legend" :key="item.color" size="sm" :color="item.color" :label="item.label" />
                </HStack>
              </VStack>
            </Card>
          </VStack>
        </VStack>
      </LayoutContent>
    </template>
  </Layout>
</template>

<style scoped>
.tpl-funnel-chart {display: grid; gap: 12px;}
.tpl-funnel-row {display: grid; grid-template-columns: minmax(76px, 110px) minmax(20px, 1fr); gap: 8px; align-items: center;}
.tpl-funnel-track {border-inline-start: 1px solid var(--color-border);}
.tpl-funnel-track div {height: 28px; border-radius: 0 4px 4px 0;}
.tpl-funnel-axis-row {align-items: start; order: 2;}
.tpl-funnel-axis {position: relative; height: 18px; border-inline-start: 1px solid transparent;}
.tpl-funnel-tick {
  position: absolute; top: 0; transform: translateX(-50%);
  font-size: var(--font-size-sm, 12px); color: var(--color-text-secondary);
  white-space: nowrap;
}
.tpl-funnel-tick:first-child {transform: none;}
.tpl-funnel-tick:last-child {transform: translateX(-100%);}
</style>
