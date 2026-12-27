<script setup lang="ts">
import {h, ref} from 'vue';
import {Avatar} from '@syntrofic/core/Avatar';
import {Badge} from '@syntrofic/core/Badge';
import {Button} from '@syntrofic/core/Button';
import {List, ListItem} from '@syntrofic/core/List';
import {Card} from '@syntrofic/core/Card';
import {Divider} from '@syntrofic/core/Divider';
import {DropdownMenu} from '@syntrofic/core/DropdownMenu';
import {Icon} from '@syntrofic/core/Icon';
import {Grid, GridSpan} from '@syntrofic/core/Grid';
import {Layout, LayoutContent} from '@syntrofic/core/Layout';
import {Link} from '@syntrofic/core/Link';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Table, pixel, proportional} from '@syntrofic/core/Table';
import type {TableColumn} from '@syntrofic/core/Table';
import {Heading, Text} from '@syntrofic/core/Text';
import {useToast} from '@syntrofic/core/Toast';
import DashboardLineChart from '../shared/DashboardLineChart.vue';
import {ArrowDownIcon, ArrowUpIcon} from '../shared/templateIcons';
import {marketIndices, metrics, portfolioData, topAssets, trendingStocks, xAxisLabels, xAxisTicks} from './data';
import type {StockRow} from './data';

const showToast = useToast();
const timeRange = ref('1 year');
const ranges = ['1 month', '3 months', '6 months', '1 year', '5 years', 'All time'];
const rangeItems = ranges.map(label => ({label, onClick: () => { timeRange.value = label; }}));
const positive = 'var(--color-data-categorical-green)';
const negative = 'var(--color-data-categorical-red)';
const portfolioTicks = xAxisTicks.map(month =>
  portfolioData.findIndex(point => point.month >= month)).filter(index => index >= 0);
const portfolioLabels = portfolioData.map(point => point.label);
portfolioTicks.forEach((index, tick) => { portfolioLabels[index] = xAxisLabels[tick * 3]; });

const colored = (number: number, suffix = '', digits = 2) => h(Badge, {
  label: (number >= 0 ? '+' : '') + number.toFixed(digits) + suffix,
  variant: number >= 0 ? 'green' : 'red',
});
const columns: TableColumn<StockRow>[] = [
  {key: 'ticker', header: 'Ticker', width: proportional(1), renderCell: row => h(Text, {type: 'body', weight: 'bold'}, () => row.ticker)},
  {key: 'price', header: 'Price', width: proportional(1)},
  {key: 'dailyPts', header: 'Daily Chg (pts)', width: proportional(1), renderCell: row => colored(row.dailyPts)},
  {key: 'dailyPct', header: 'Daily Chg (%)', width: proportional(1), renderCell: row => colored(row.dailyPct, '%')},
  {key: 'weekChg', header: '52W Chg (%)', width: proportional(1), renderCell: row => colored(row.weekChg, '%', 1)},
  {key: 'spark', header: '24h Trend', width: pixel(140), renderCell: row => h(DashboardLineChart, {
    compact: true, height: 28, label: row.ticker + ' 24-hour trend',
    series: [{label: row.ticker, color: row.dailyPct >= 0 ? positive : negative, values: row.spark}],
  })},
];

function viewMarket() {
  showToast({body: 'Demo: the full market overview would open here', uniqueID: 'more-market'});
}
</script>

<template>
  <Layout height="fill">
    <template #content>
      <LayoutContent role="main" :padding="6">
        <VStack :gap="6">
          <HStack h-align="between" vAlign="center" wrap="wrap" :gap="3">
            <Heading :level="1">My Portfolio</Heading>
            <DropdownMenu :button="{label: timeRange, variant: 'secondary', size: 'lg'}" has-chevron :items="rangeItems" />
          </HStack>
          <Grid :columns="{minWidth: 280, max: 2, repeat: 'fit'}" :gap="4">
            <Grid v-for="pairIndex in Math.ceil(metrics.length / 2)" :key="pairIndex"
              :columns="{minWidth: 280, max: 2, repeat: 'fit'}" :gap="4">
              <Card v-for="metric in metrics.slice((pairIndex - 1) * 2, pairIndex * 2)" :key="metric.label">
                <VStack :gap="1">
                  <HStack :gap="3" vAlign="center">
                    <Text type="display-3" weight="bold">{{ metric.value }}</Text>
                    <HStack :gap="1" vAlign="center">
                      <Icon :icon="metric.change.startsWith('-') ? ArrowDownIcon : ArrowUpIcon" size="xsm"
                        :color="metric.change.startsWith('-') ? 'error' : 'success'" />
                      <Text type="body" color="secondary">{{ metric.change }}</Text>
                    </HStack>
                  </HStack>
                  <Text type="body" color="secondary">{{ metric.label }}</Text>
                </VStack>
              </Card>
            </Grid>
          </Grid>
          <Grid :columns="{minWidth: 280, max: 4}" :gap="4">
            <GridSpan :columns="3">
              <Card>
                <VStack :gap="4">
                  <HStack h-align="between" vAlign="center">
                    <Heading :level="3" :accessibility-level="2">Portfolio Value</Heading>
                    <Link href="#">View details</Link>
                  </HStack>
                  <DashboardLineChart :height="300" label="Portfolio Value" :labels="portfolioLabels" :ticks="portfolioTicks"
                    prefix="$" :domain="[200000, 320000]" :y-ticks="[200000, 240000, 280000, 320000]"
                    :axis-formatter="(value: number) => '$' + (value / 1000).toFixed(0) + 'k'" :series="[
                      {label: 'Portfolio Value', color: positive, values: portfolioData.map(point => point.value), area: true},
                    ]" />
                </VStack>
              </Card>
            </GridSpan>
            <GridSpan :columns="1">
              <Card>
                <VStack :gap="4">
                  <HStack h-align="between" vAlign="center">
                    <Heading :level="3" :accessibility-level="2">Top Assets</Heading>
                    <Link href="#">View all</Link>
                  </HStack>
                  <List density="spacious">
                    <ListItem v-for="asset in topAssets" :key="asset.ticker" href="#" @click.prevent>
                      <template #label><Text weight="bold">{{ asset.ticker }}</Text></template>
                      <template #description>{{ asset.name }}</template>
                      <template #start><Avatar :name="asset.ticker" size="md" /></template>
                      <template #end>
                        <VStack :gap="0" h-align="end">
                          <Text type="body">{{ asset.value }}</Text>
                          <Badge :label="asset.change" :variant="asset.change.startsWith('-') ? 'red' : 'green'" />
                        </VStack>
                      </template>
                    </ListItem>
                  </List>
                </VStack>
              </Card>
            </GridSpan>
          </Grid>
          <Divider />
          <HStack h-align="between" vAlign="start" wrap="wrap" :gap="3">
            <VStack :gap="1">
              <Heading :level="1" :accessibility-level="2">Market Today</Heading>
              <Text color="secondary">Past 24 hours</Text>
            </VStack>
            <Button label="View more" variant="secondary" size="lg" @click="viewMarket" />
          </HStack>
          <Grid :columns="{minWidth: 320, max: 8, repeat: 'fit'}" :gap="4">
            <Card v-for="index in marketIndices" :key="index.ticker">
              <VStack :gap="4">
                <VStack :gap="0">
                  <Heading :level="3">{{ index.name }}</Heading>
                  <Text type="supporting" color="secondary">{{ index.ticker }}</Text>
                </VStack>
                <DashboardLineChart compact :height="40" :label="index.name + ' trend'"
                  :series="[{label: index.ticker, color: index.positive ? positive : negative, values: index.spark}]" />
                <HStack :gap="3" vAlign="center">
                  <Text type="display-3" weight="bold">{{ index.price }}</Text>
                  <HStack :gap="1" vAlign="center">
                    <Icon :icon="index.positive ? ArrowUpIcon : ArrowDownIcon" size="xsm"
                      :color="index.positive ? 'success' : 'error'" />
                    <Text type="body" color="secondary">{{ index.change }}</Text>
                  </HStack>
                </HStack>
              </VStack>
            </Card>
          </Grid>
          <Card>
            <VStack :gap="4">
              <Heading :level="3" :accessibility-level="2">Trending Stocks</Heading>
              <Table :data="trendingStocks" :columns="columns" id-key="id" dividers="rows" has-hover />
            </VStack>
          </Card>
        </VStack>
      </LayoutContent>
    </template>
  </Layout>
</template>

<style scoped>
.tpl-portfolio-positive {color: var(--color-data-categorical-green);}
</style>
