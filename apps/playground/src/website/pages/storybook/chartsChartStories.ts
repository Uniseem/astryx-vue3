// Copyright (c) Meta Platforms, Inc. and affiliates.
import {h} from 'vue';
import {
  Chart, ChartAxis, ChartGrid, area, band, bar, dot, line, referenceLine, useChartColors,
  compactNumber, currency, percent, shortDate,
  type ChartValueFormat, type LegendAlignment, type LegendPosition, type SeriesDef, type YBaseline,
} from '@syntrofic/charts';
import {Grid, VStack} from '@syntrofic/core';
import {
  cpuUtilizationData, dailyVisitorsByDateWithGapData, departmentSpendData, latencyByConcurrencyData,
  monthlyData, monthlyRevenueData, subscriberGrowthData, visitsByDeviceData,
} from './chartsStoryData';
import {story} from './tableSatelliteStoryHelpers';
import type {Fixture} from './storyCatalog';

const markOptions = ['bar', 'line', 'area', 'dot'] as const;
type Mark = typeof markOptions[number];
interface Args {
  dataState: 'default' | 'empty' | 'large';
  titleState: 'default' | 'none' | 'long';
  revenueMark: Mark;
  trendMark: Mark;
  seriesLayout: 'grouped' | 'stacked';
  curve: 'linear' | 'monotone' | 'natural' | 'step';
  lineDots: boolean;
  hasTooltip: boolean;
  hoverIndicator: boolean;
  showHoverDots: boolean;
  targetLine: boolean;
  targetRange: boolean;
  trendBand: boolean;
  horizontalGrid: boolean;
  verticalGrid: boolean;
  bottomAxisLine: boolean;
  leftAxisLine: boolean;
  showTicks: boolean;
  yBaseline: YBaseline;
  fixedYDomain: boolean;
  yDomainMin: number;
  yDomainMax: number;
  legendPosition: LegendPosition | 'off';
  legendAlignment: LegendAlignment;
  height: number;
}
const defaults: Args = {
  dataState: 'default', titleState: 'default', revenueMark: 'bar', trendMark: 'line', seriesLayout: 'grouped',
  curve: 'monotone', lineDots: false, hasTooltip: true, hoverIndicator: true, showHoverDots: true,
  targetLine: false, targetRange: false, trendBand: false, horizontalGrid: true, verticalGrid: false,
  bottomAxisLine: true, leftAxisLine: false, showTicks: false, yBaseline: 'auto', fixedYDomain: false,
  yDomainMin: 0, yDomainMax: 100, legendPosition: 'bottom', legendAlignment: 'start', height: 300,
};
const longData = Array.from({length: 51}, (_, index) => ({
  month: 'Period ' + (index + 1), revenue: 40 + index % 8 * 6, trend: 42 + index * 0.75,
}));
const longTitle = 'Monthly revenue across every regional sales program and reporting period';
const longSubtitle = 'A deliberately expanded description that verifies the chart heading wraps without hiding the plot or creating horizontal scrolling.';

function makeMark(dataKey: string, label: string, mark: Mark, color: string, args: Args): SeriesDef {
  const stacked = args.seriesLayout === 'stacked';
  switch (mark) {
    case 'bar': return bar(dataKey, stacked ? {color, label, stack: 'bars'} : {color, label, group: 'comparison'});
    case 'line': return line(dataKey, {color, label, curve: args.curve, dots: args.lineDots});
    case 'area': return area(dataKey, {color, label, curve: args.curve, stack: stacked ? 'areas' : undefined});
    case 'dot': return dot(dataKey, {color, label});
  }
}

const playgroundStories = [
  story('Playground', attrs => {
    const colors = useChartColors();
    return () => {
      const args = {...defaults, ...attrs} as Args;
      const [revenueColor, trendColor] = colors.categorical(2);
      const rows = args.dataState === 'empty' ? [] : args.dataState === 'large' ? longData : monthlyData;
      const data = args.trendBand ? rows.map(row => ({...row, trendUpper: row.trend + 6, trendLower: row.trend - 6})) : rows;
      const marks = [
        makeMark('revenue', 'Revenue', args.revenueMark, revenueColor!, args),
        makeMark('trend', 'Trend', args.trendMark, trendColor!, args),
      ];
      const series = marks.filter(mark => mark.type === 'bar');
      if (args.targetRange) series.push(referenceLine({
        y: 40, y2: 50, label: 'Acceptable', color: 'var(--color-data-gray-3)', bandOpacity: 0.15,
      }));
      if (args.trendBand) series.push(band({upper: 'trendUpper', lower: 'trendLower', color: trendColor, opacity: 0.2}));
      if (args.targetLine) series.push(referenceLine({y: 60, label: 'Target', color: 'var(--color-data-gray-4)'}));
      series.push(...marks.filter(mark => mark.type !== 'bar'));

      return h(Chart, {
        data, series, xKey: 'month', height: args.height, yBaseline: args.yBaseline,
        yDomain: args.fixedYDomain ? [args.yDomainMin, args.yDomainMax] : undefined,
        title: args.titleState === 'none' ? undefined : args.titleState === 'long' ? longTitle : 'Monthly revenue',
        subtitle: args.titleState === 'long' ? longSubtitle : undefined,
        legend: args.legendPosition === 'off' ? false : {position: args.legendPosition, alignment: args.legendAlignment},
        tooltip: args.hasTooltip && {hoverIndicator: args.hoverIndicator, showHoverDots: args.showHoverDots},
      }, {
        grid: () => h(ChartGrid, {horizontal: args.horizontalGrid, vertical: args.verticalGrid}),
        axes: () => [
          h(ChartAxis, {position: 'bottom', showAxisLine: args.bottomAxisLine, showTicks: args.showTicks}),
          h(ChartAxis, {position: 'left', showAxisLine: args.leftAxisLine, showTicks: args.showTicks}),
        ],
      });
    };
  }, {
    props: {...defaults},
    fullscreenArgs: Object.keys(defaults),
    argOptions: {
      dataState: ['default', 'empty', 'large'], titleState: ['default', 'none', 'long'],
      revenueMark: markOptions, trendMark: markOptions, seriesLayout: ['grouped', 'stacked'],
      curve: ['linear', 'monotone', 'natural', 'step'], yBaseline: ['auto', 'zero', 'data'],
      legendPosition: ['off', 'top', 'bottom', 'start', 'end'], legendAlignment: ['start', 'center', 'end'],
    },
  }),
] satisfies readonly Fixture[];

// ---------------------------------------------------------------------------
// Fixed scenarios ported from charts/Chart.stories.tsx (controls disabled).
// ---------------------------------------------------------------------------

const compactAxes = () => [
  h(ChartAxis, {position: 'bottom'}),
  h(ChartAxis, {position: 'left', formatTick: compactNumber}),
];

const Y_BASELINES = [
  {yBaseline: 'auto', title: 'yBaseline="auto" (default)'},
  {yBaseline: 'zero', title: 'yBaseline="zero"'},
  {yBaseline: 'data', title: 'yBaseline="data"'},
] as const;

const CASH_FLOW_MONTHS = [
  {month: 'Jan', productSales: 62000, services: 18000, payroll: -41000, suppliers: -20600},
  {month: 'Feb', productSales: 48000, services: 15000, payroll: -41000, suppliers: -28200},
  {month: 'Mar', productSales: 66000, services: 19500, payroll: -42000, suppliers: -19400},
  {month: 'Apr', productSales: 51000, services: 16200, payroll: -42000, suppliers: -38000},
  {month: 'May', productSales: 58000, services: 17100, payroll: -43000, suppliers: -22400},
  {month: 'Jun', productSales: 54000, services: 16600, payroll: -43000, suppliers: -31000},
];

/** Cash in and out per month in US dollars. Money out is negative. */
const cashFlowData = CASH_FLOW_MONTHS.map(row => ({
  ...row,
  net: row.productSales + row.services + row.payroll + row.suppliers,
}));

/** At most 358 px wide: a 390 px phone screen less the page padding. */
const phoneWidth = {width: '100%', maxWidth: '358px'};

/**
 * Reads a value on a 0–100 scale as a percent, such as 34 as 34%. Like the
 * built-in formatters, it keeps an empty value empty and shows a value that is
 * not a finite number as it is.
 */
const percentOf100: ChartValueFormat = (value, locale) => {
  if (value == null) {
    return undefined;
  }
  return Number.isFinite(Number(value))
    ? percent(Number(value) / 100, locale)
    : String(value);
};

const axisTitleScripts = [
  ['Latin', 'Monthly recurring revenue per active customer'],
  ['CJK', '每位活跃客户的月度经常性收入（美元）'],
  ['Arabic', 'الإيرادات الشهرية المتكررة لكل عميل نشط بالدولار'],
  ['Emoji', '📈 Revenue 💵 per 👩‍💻 active user 🇺🇸 and 🇫🇷'],
  ['Digits', '2024–2025 · 2026–2027 · 2028–2029 · 2030'],
  ['Mixed', 'Revenue الإيرادات per customer لكل عميل (USD)'],
  ['Digits, then Arabic', '12345678901234567890 الإيرادات الشهرية'],
] as const;

const fixedStories: readonly Fixture[] = [
  story('YBaselineLine', () => () => h(Grid, {columns: {minWidth: 280, max: 3}, gap: 6}, {default: () =>
    Y_BASELINES.map(({yBaseline, title}) => h(Chart, {
      key: yBaseline,
      data: subscriberGrowthData,
      xKey: 'month',
      title,
      subtitle: 'Newsletter subscribers at the end of each month',
      series: [line('subscribers', {label: 'Subscribers'})],
      yBaseline,
      tooltip: true,
      grid: h(ChartGrid),
      axes: compactAxes(),
      height: 220,
    })),
  }), {title: 'Y baseline: line'}),
  story('YBaselineBar', () => () => h(Grid, {columns: {minWidth: 280, max: 3}, gap: 6}, {default: () =>
    Y_BASELINES.map(({yBaseline, title}) => h(Chart, {
      key: yBaseline,
      data: monthlyRevenueData,
      xKey: 'month',
      title,
      subtitle: 'Monthly revenue in US dollars',
      series: [bar('revenue', {label: 'Revenue'})],
      yBaseline,
      tooltip: true,
      grid: h(ChartGrid),
      axes: compactAxes(),
      height: 220,
    })),
  }), {title: 'Y baseline: bars'}),
  story('FixedYDomain', () => () => h(Chart, {
    data: latencyByConcurrencyData,
    xKey: 'users',
    title: 'Response time under load',
    subtitle: '95th-percentile response time in milliseconds, by concurrent users. The y axis is fixed at 0–300 ms',
    series: [line('p95LatencyMs', {label: 'p95 response time'})],
    yDomain: [0, 300],
    tooltip: true,
    grid: h(ChartGrid),
    axes: [
      h(ChartAxis, {position: 'bottom'}),
      h(ChartAxis, {position: 'left'}),
    ],
    height: 300,
  }), {title: 'Fixed y domain'}),
  story('MixedSignStacks', () => () => h(Chart, {
    data: cashFlowData,
    xKey: 'month',
    title: 'Monthly cash flow',
    subtitle: 'Money in and out in US dollars, January to June. Money out is negative',
    series: [
      bar('productSales', {label: 'Product sales', stack: 'in'}),
      bar('services', {label: 'Services', stack: 'in'}),
      bar('payroll', {label: 'Payroll', stack: 'out'}),
      bar('suppliers', {label: 'Suppliers', stack: 'out'}),
      line('net', {label: 'Net cash flow', dots: true}),
    ],
    legend: true,
    tooltip: true,
    grid: h(ChartGrid),
    axes: compactAxes(),
    height: 320,
  }), {title: 'Mixed signs: two stacks'}),
  story('NarrowSideLegend', () => () => h(VStack, {gap: 8, xstyle: phoneWidth}, {default: () =>
    (['bottom', 'end'] as const).map(position => h(Chart, {
      key: position,
      'data-testid': `legend-${position}`,
      data: visitsByDeviceData,
      xKey: 'month',
      title: `Legend: ${position}`,
      subtitle: 'Website visits per month, by device',
      series: [
        bar('mobile', {label: 'Mobile', group: 'device'}),
        bar('desktop', {label: 'Desktop', group: 'device'}),
      ],
      legend: {position},
      tooltip: true,
      grid: h(ChartGrid),
      axes: compactAxes(),
      height: 240,
    })),
  }), {title: 'Narrow width: side legend'}),
  story('ValueFormatCurrency', () => () => h(Chart, {
    data: departmentSpendData,
    xKey: 'department',
    title: 'Q3 spend by department',
    subtitle: 'Budget and actual spend, US dollars',
    series: [
      bar('budget', {label: 'Budget', group: 'spend', formatValue: currency('$')}),
      bar('actual', {label: 'Actual', group: 'spend', formatValue: currency('$')}),
    ],
    legend: true,
    tooltip: true,
    grid: h(ChartGrid),
    axes: [
      h(ChartAxis, {position: 'bottom'}),
      h(ChartAxis, {position: 'left', formatTick: currency('$')}),
    ],
    height: 300,
  }), {title: 'Value format: currency'}),
  story('ValueFormatPercent', () => () => h(Chart, {
    data: cpuUtilizationData,
    xKey: 'hour',
    title: 'Server CPU utilization',
    subtitle: 'Percent of CPU in use, by hour of day',
    series: [
      line('cpu', {label: 'CPU', dots: true, formatValue: percentOf100}),
    ],
    tooltip: true,
    grid: h(ChartGrid),
    axes: [
      h(ChartAxis, {position: 'bottom'}),
      h(ChartAxis, {position: 'left', formatTick: percentOf100}),
    ],
    height: 300,
  }), {title: 'Value format: percent'}),
  story('ValueFormatDates', () => () => h(Chart, {
    data: dailyVisitorsByDateWithGapData,
    xKey: 'date',
    formatXValue: shortDate,
    title: 'Daily website visitors',
    subtitle: 'Unique visitors per day, June 2–15. No data for June 10–11 (tracking outage)',
    series: [
      line('visitors', {label: 'Visitors', dots: true, formatValue: compactNumber}),
    ],
    tooltip: true,
    grid: h(ChartGrid),
    axes: [
      h(ChartAxis, {position: 'bottom', formatTick: shortDate}),
      h(ChartAxis, {position: 'left', formatTick: compactNumber}),
    ],
    height: 300,
  }), {title: 'Value format: dates and missing values'}),
  story('AxisTitles', () => () => h(Chart, {
    data: monthlyData,
    xKey: 'month',
    title: 'Revenue by month',
    subtitle: 'Revenue rose in April.',
    series: [bar('revenue', {label: 'Revenue'})],
    grid: h(ChartGrid),
    axes: compactAxes(),
    bottomAxisTitle: 'Month',
    leftAxisTitle: 'Revenue (thousands of USD)',
    height: 300,
  } as never), {title: 'Axis titles'}),
  story('NarrowAxisTitles', () => () => h(VStack, {gap: 8, xstyle: phoneWidth}, {default: () => [
    h(Chart, {
      data: monthlyData,
      xKey: 'month',
      title: 'Recurring revenue',
      series: [line('revenue', {label: 'Revenue'})],
      grid: h(ChartGrid),
      axes: compactAxes(),
      bottomAxisTitle: 'Monthly recurring revenue per active customer, by billing month',
      leftAxisTitle: 'Monthly recurring revenue (USD)',
      height: 240,
    } as never),
  ]}), {title: 'Narrow width: axis titles'}),
  story('AxisTitleScripts', () => () => h(VStack, {gap: 8, xstyle: phoneWidth}, {default: () =>
    axisTitleScripts.map(([script, axisTitle]) => h(Chart, {
      key: script,
      'data-testid': `axis-title-${script}`,
      data: monthlyData,
      xKey: 'month',
      title: script,
      series: [line('revenue', {label: 'Revenue'})],
      axes: compactAxes(),
      bottomAxisTitle: axisTitle,
      leftAxisTitle: axisTitle,
      height: 200,
    } as never)),
  }), {title: 'Narrow width: axis titles in several scripts'}),
];

export default [...playgroundStories, ...fixedStories] satisfies readonly Fixture[];
