// Copyright (c) Meta Platforms, Inc. and affiliates.
import {inject, provide, type InjectionKey} from 'vue';
import type {ChartContext, SeriesDef} from './types';
import type {ValueTextContext} from './valueText';

const key: InjectionKey<ChartContext | null> = Symbol.for('@syntrofic/charts/chart-context/v1');

const textKey: InjectionKey<ValueTextContext> = Symbol.for('@syntrofic/charts/value-text/v1');

export function provideChart(chart: ChartContext, text: ValueTextContext) {
  provide(key, chart);
  provide(textKey, text);
}

export function useChartValueText(): ValueTextContext {
  const text = inject(textKey);
  if (!text) throw new Error('Must be used inside <Chart>');
  return text;
}

export function useChart(): ChartContext {
  const chart = inject(key, null);
  if (!chart) throw new Error('Must be used inside <Chart>');
  return chart;
}

interface PointModeContext {
  readonly series: readonly SeriesDef[];
  readonly input: PointerEvent | null;
}
const pointModeKey: InjectionKey<PointModeContext> = Symbol.for('@syntrofic/charts/point-mode/v1');
export const providePointMode = (context: PointModeContext) => provide(pointModeKey, context);
export const usePointMode = () => inject(pointModeKey, null);
