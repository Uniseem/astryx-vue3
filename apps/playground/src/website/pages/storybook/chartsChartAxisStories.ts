// Copyright (c) Meta Platforms, Inc. and affiliates.
import {h} from 'vue';
import {Chart, ChartAxis, bar, type ChartAxisProps} from '@syntrofic/charts';
import {story} from './tableSatelliteStoryHelpers';
import type {Fixture} from './storyCatalog';

const data = [
  {month: 'January', value: 18}, {month: 'February', value: 31},
  {month: 'March', value: 24}, {month: 'April', value: 42},
];
const graphemes = [
  {month: '👨‍👩‍👧‍👦 Family', value: 18}, {month: '👩🏽‍🚀 Space', value: 31},
  {month: '🇯🇵 Japan', value: 24}, {month: 'éclair', value: 42},
];
const positions = ['top', 'right', 'bottom', 'left'] as const;

const productData = [
  {product: 'Enterprise Analytics Suite', revenue: 42},
  {product: 'Cloud Storage Plus', revenue: 31},
  {product: 'Mobile Device Management', revenue: 27},
  {product: 'Customer Support Portal', revenue: 24},
  {product: 'Data Warehouse Pro', revenue: 19},
  {product: 'Security Operations Center', revenue: 16},
  {product: 'Marketing Automation', revenue: 12},
  {product: 'Developer Tools Bundle', revenue: 9},
];

const dailyData = Array.from({length: 60}, (_, index) => ({
  day: `Day ${index + 1}`,
  visits: 20 + ((index * 37) % 23),
}));

export default [
  story('Playground', attrs => () => h(Chart, {data, xKey: 'month', series: [bar('value')], height: 300}, {
    axes: () => h(ChartAxis, {position: 'bottom', ...attrs} as ChartAxisProps),
  }), {
    props: {position: 'bottom', tickCount: 5, maxTicks: 0, truncate: 0, animated: true, showAxisLine: true, showTicks: false},
    argOptions: {position: positions},
    fullscreenArgs: ['tickCount', 'maxTicks', 'truncate', 'animated', 'showAxisLine', 'showTicks'],
  }),
  story('AllPositions', () => () => h(Chart, {data, xKey: 'month', series: [bar('value')], height: 300}, {
    axes: () => positions.map(position => h(ChartAxis, {key: position, position, showAxisLine: true, showTicks: true})),
  })),
  story('GraphemeTruncation', attrs => () => h(Chart, {data: graphemes, xKey: 'month', series: [bar('value')], height: 300}, {
    axes: () => h(ChartAxis, {position: 'bottom', truncate: 1, animated: false, ...attrs} as ChartAxisProps),
  }), {
    props: {position: 'bottom', truncate: 1, animated: false}, argOptions: {position: positions},
    fullscreenArgs: ['truncate', 'animated'],
  }),
  // NOTE: upstream passes maxLabelLines: 2 and relies on the wrap/rotate label-fit
  // engine; the Vue ChartAxis port does not implement it (see report), so the
  // story renders with the current truncation behavior.
  story('CategoryLabelFit', attrs => () => h(Chart, {data: productData, xKey: 'product', series: [bar('revenue')], height: 300}, {
    axes: () => [
      h(ChartAxis, {position: 'bottom', animated: false, ...attrs} as ChartAxisProps),
      h(ChartAxis, {position: 'left'}),
    ],
  }), {
    props: {position: 'bottom', animated: false},
    argOptions: {position: ['bottom', 'top']},
    fullscreenArgs: ['animated'],
  }),
  story('ManyCategories', () => () => h(Chart, {data: dailyData, xKey: 'day', series: [bar('visits')], height: 300}, {
    axes: () => [
      h(ChartAxis, {position: 'bottom', animated: false}),
      h(ChartAxis, {position: 'left'}),
    ],
  })),
] satisfies readonly Fixture[];
