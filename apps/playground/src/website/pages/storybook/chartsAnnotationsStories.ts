// Copyright (c) Meta Platforms, Inc. and affiliates.
import {h} from 'vue';
import {Chart, bar, line, band, dot, errorBar, follow, referenceLine, trendLine, ChartGrid} from '@syntrofic/charts';
import {
  apiErrorRateData,
  checkoutFlowByDeviceData,
  conversionTestData,
  cpuUtilizationData,
  dailyVisitorsWithGapData,
  latencyByConcurrencyData,
  pageWeightLoadTimeData,
  salesData,
  signupForecastData,
} from './chartsStoryData';
import {chartFixture, axes} from './chartsMarkStorySupport';
import type {Fixture} from './storyCatalog';

const renderReferenceLine = () =>
  h(Chart, {
    data: apiErrorRateData,
    xKey: 'hour',
    title: 'API error rate',
    subtitle: 'Percent of requests that failed, by hour of day',
    series: [
      bar('errorRate', {color: '#3b82f6', label: 'Error rate'}),
      referenceLine({y: 1, label: 'SLO 1%', color: '#ef4444'}),
    ],
    grid: h(ChartGrid, null),
    axes: axes(),
    height: 300,
  });

const renderReferenceRange = () =>
  h(Chart, {
    data: cpuUtilizationData,
    xKey: 'hour',
    title: 'CPU utilization',
    subtitle: 'Percent of capacity, by hour of day. Shaded: healthy range, 40–70%',
    series: [
      referenceLine({
        y: 40,
        y2: 70,
        label: 'Healthy',
        color: '#22c55e',
        bandOpacity: 0.12,
      }),
      line('cpu', {color: '#3b82f6', label: 'CPU'}),
    ],
    grid: h(ChartGrid, null),
    axes: axes(),
    height: 300,
  });

const renderVerticalReferenceLine = () =>
  h(Chart, {
    data: latencyByConcurrencyData,
    xKey: 'users',
    title: 'Latency under load',
    subtitle: '95th-percentile response time (ms) by concurrent users',
    series: [
      line('p95LatencyMs', {
        color: '#3b82f6',
        dots: true,
        label: 'p95 latency',
      }),
      referenceLine({x: 800, label: 'Capacity', color: '#6b1efd'}),
    ],
    grid: h(ChartGrid, null),
    axes: axes(),
    height: 300,
  });

const renderConfidenceBand = () =>
  h(Chart, {
    data: signupForecastData,
    xKey: 'week',
    title: 'Weekly signups',
    subtitle: 'Signups per week. Weeks 1–8 actual; weeks 9–20 forecast with 80% and 95% intervals',
    series: [
      band({
        upper: 'upper95',
        lower: 'lower95',
        color: '#f59e0b',
        opacity: 0.12,
      }),
      band({
        upper: 'upper80',
        lower: 'lower80',
        color: '#f59e0b',
        opacity: 0.22,
      }),
      line('actual', {color: '#3b82f6', strokeWidth: 2, label: 'Actual'}),
      line('forecast', {color: '#f59e0b', strokeWidth: 2, label: 'Forecast'}),
    ],
    legend: true,
    grid: h(ChartGrid, null),
    axes: axes(),
    height: 320,
  });

const renderErrorBars = () =>
  h(Chart, {
    data: conversionTestData,
    xKey: 'variant',
    title: 'Checkout conversion by variant',
    subtitle: 'Percent of sessions that converted, with 95% confidence intervals',
    series: [
      bar('conversionRate', {color: '#3b82f6', label: 'Conversion rate'}),
      errorBar({high: 'ciHigh', low: 'ciLow', color: '#1e3a5f'}),
    ],
    grid: h(ChartGrid, null),
    axes: axes(),
    height: 320,
  });

const renderLayering = () => {
  const data = salesData.map((d, i, arr) => {
    const avg = arr.slice(0, i + 1).reduce((s, v) => s + v.sales, 0) / (i + 1);
    return {
      ...d,
      runAvg: Math.round(avg * 10) / 10,
      upper: Math.round((avg + 8) * 10) / 10,
      lower: Math.round((avg - 8) * 10) / 10,
    };
  });
  return h(Chart, {
    data: data,
    xKey: 'month',
    title: 'Kitchen sink',
    series: [
      bar('sales', {color: '#3b82f6', label: 'Sales'}),
      referenceLine({y: 40, y2: 60, color: '#22c55e', bandOpacity: 0.08}),
      band({
        upper: 'upper',
        lower: 'lower',
        color: '#f59e0b',
        opacity: 0.15,
      }),
      referenceLine({y: 50, label: 'Target', color: '#ef4444'}),
      line('runAvg', {color: '#f59e0b', strokeWidth: 2, label: 'Run avg'}),
      errorBar({high: 'errorHigh', low: 'errorLow', color: '#1e3a5f'}),
    ],
    grid: h(ChartGrid, null),
    axes: axes(),
    height: 400,
  });
};

const renderVerticalReferenceRange = () =>
  h(Chart, {
    data: dailyVisitorsWithGapData,
    xKey: 'day',
    title: 'Daily website visitors',
    subtitle: 'Unique visitors per day, Jun 2–15. Shaded: tracking outage, Jun 10–11; visitor counts unavailable',
    series: [
      referenceLine({
        x: 'Jun 10',
        x2: 'Jun 11',
        label: 'Tracking outage',
        color: 'var(--color-text-secondary)',
      }),
      line('visitors', {dots: true, label: 'Visitors'}),
    ],
    grid: h(ChartGrid, null),
    axes: axes(),
    height: 300,
  });

const renderGroupedErrorBars = () => {
  const current = bar('current', {group: 'flow', label: 'Current'});
  const onePage = bar('onePage', {group: 'flow', label: 'One-page'});
  const express = bar('express', {group: 'flow', label: 'Express'});
  return h(Chart, {
    data: checkoutFlowByDeviceData,
    xKey: 'device',
    title: 'Checkout conversion by device and flow',
    subtitle: 'Illustrative checkout data, with 95% confidence intervals. On mobile, the One-page interval (3.4–3.8%) is above Current (2.7–3.1%); those two intervals overlap on desktop and tablet.',
    series: [
      current,
      onePage,
      express,
      errorBar({series: follow(current), high: 'currentHigh', low: 'currentLow'}),
      errorBar({series: follow(onePage), high: 'onePageHigh', low: 'onePageLow'}),
      errorBar({series: follow(express), high: 'expressHigh', low: 'expressLow'}),
    ],
    legend: true,
    grid: h(ChartGrid, null),
    axes: axes(),
    height: 320,
  });
};

// A least-squares fit of load time on page weight, computed here: the chart
// draws the values it is given and computes no fit itself.
const trendData = (() => {
  const rows = [...pageWeightLoadTimeData].sort(
    (a, b) => a.pageWeightKb - b.pageWeightKb,
  );
  const meanX = rows.reduce((s, d) => s + d.pageWeightKb, 0) / rows.length;
  const meanY = rows.reduce((s, d) => s + d.loadTimeMs, 0) / rows.length;
  let sxy = 0;
  let sxx = 0;
  for (const d of rows) {
    sxy += (d.pageWeightKb - meanX) * (d.loadTimeMs - meanY);
    sxx += (d.pageWeightKb - meanX) ** 2;
  }
  const slope = sxy / sxx;
  return {
    msPer100Kb: Math.round(slope * 100),
    rows: rows.map(d => ({
      ...d,
      trendMs: meanY + slope * (d.pageWeightKb - meanX),
    })),
  };
})();

const renderTrendLine = () =>
  h(Chart, {
    data: trendData.rows,
    xKey: 'pageWeightKb',
    title: 'Page load time by page weight',
    subtitle: `Load time (ms) against page weight (KB), 60 pages. The dashed trend line shows load time rising about ${trendData.msPer100Kb} ms per 100 KB.`,
    series: [
      dot('loadTimeMs', {radius: 4, opacity: 0.7, label: 'Load time'}),
      trendLine('trendMs', {label: 'Trend'}),
    ],
    tooltip: true,
    grid: h(ChartGrid, {horizontal: true, vertical: true}),
    axes: axes(),
    height: 360,
  });

const stories: readonly Fixture[] = [
  chartFixture('ReferenceLine', renderReferenceLine),
  chartFixture('ReferenceRange', renderReferenceRange),
  chartFixture('VerticalReferenceLine', renderVerticalReferenceLine),
  chartFixture('VerticalReferenceRange', renderVerticalReferenceRange),
  chartFixture('ConfidenceBand', renderConfidenceBand),
  chartFixture('ErrorBars', renderErrorBars),
  chartFixture('GroupedErrorBars', renderGroupedErrorBars),
  chartFixture('TrendLine', renderTrendLine),
  chartFixture('Layering', renderLayering),
];
export default stories;
