// Copyright (c) Meta Platforms, Inc. and affiliates.
import type {VNodeChild} from 'vue';
import type {BaseProps} from '@syntrofic/core/BaseProps';
import type {VueRef} from '@syntrofic/core/composables';
import type {ChartLegendProps, ChartTooltipProps} from './chrome.types';
import type {ChartMargin, ChartValueFormat, SeriesDef, YBaseline} from './types';

export interface ChartProps extends /* @vue-ignore */ BaseProps<HTMLDivElement> {
  /** Ref forwarded to the root chart container. */
  containerRef?: VueRef<HTMLDivElement>;
  data: Record<string, unknown>[];
  xKey: string;
  formatXValue?: ChartValueFormat;
  series: SeriesDef[];
  height?: number;
  margin?: Partial<ChartMargin>;
  yBaseline?: YBaseline;
  xDomain?: [number, number];
  yDomain?: [number, number];
  grid?: VNodeChild;
  axes?: VNodeChild;
  legend?: boolean | ChartLegendProps;
  tooltip?: boolean | Omit<ChartTooltipProps, 'series'>;
  interactions?: VNodeChild;
  children?: VNodeChild;
  title?: string;
  subtitle?: string;
  /**
   * What the bottom axis measures, such as "Month". It draws centered below
   * the plot, in one line of room that the chart adds outside the bottom
   * inset, and the chart's accessible description reads it in full after the
   * subtitle. The chart estimates the title's width: a title longer than the
   * plot is wide ends in an ellipsis, and a hover or a tap shows it in full in
   * a tooltip. A keyboard cannot open that tooltip, and a plot too narrow for
   * one character and the ellipsis draws no title text. An empty string adds
   * no title.
   */
  bottomAxisTitle?: string;
  /**
   * What the left axis measures, such as "Revenue (USD)". It draws rotated to
   * read bottom to top, centered beside the plot, in one line of room that the
   * chart adds outside the left inset, and the chart's accessible description
   * reads it in full after the bottom title. The chart estimates the title's
   * width: a title longer than the plot is tall ends in an ellipsis, and a
   * hover or a tap shows it in full in a tooltip. A keyboard cannot open that
   * tooltip, and a plot too short for one character and the ellipsis draws no
   * title text. An empty string adds no title.
   */
  leftAxisTitle?: string;
  className?: string;
  xstyle?: BaseProps<HTMLDivElement>['xstyle'];
}
