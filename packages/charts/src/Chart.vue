<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {computed, defineComponent, h, ref, shallowRef, toRaw, useAttrs, useId, useTemplateRef, watch} from 'vue';
import {HStack} from '@syntrofic/core/HStack';
import {Text} from '@syntrofic/core/Text';
import {VStack} from '@syntrofic/core/VStack';
import {VisuallyHidden} from '@syntrofic/core/VisuallyHidden';
import {registerEnglishFallback, useCalendarSystem, useLocale, useTranslator} from '@syntrofic/core/i18n';
import {createDevWarnings} from '@syntrofic/core/composables';
import {cx, mergeRefs, observeResize, toStyle, type ClassInput} from '@syntrofic/core/utils';
import {cutTextDirection} from '@syntrofic/core/internal/text-direction';
import {buildNearestX, needsIndex, scanNearestX} from './nearestX';
import {provideChart, providePointMode} from './ChartContext';
import ChartLegend from './ChartLegend.vue';
import ChartTooltip from './ChartTooltip.vue';
import type {ChartProps} from './Chart.types';
import {
  addTitleAllowance,
  AxisTitles,
  AxisTitleTargets,
  axisTitleEntries,
  fitAxisTitles,
} from './axisTitle';
import {CategoryLabelTargetLayer} from './categoryLabelTargets';
import {
  applyLabelRooms,
  createLabelRoomStore,
  labelRoomCaps,
  provideChartLabelRoom,
  sideAxisPlotHeight,
  useLabelRoomSnapshot,
  type ChartLabelRoomValue,
} from './labelRoom';
import {deriveLegendItems} from './legend';
import {computeLayout} from './layout';
import {useChartColors} from './useChartColors';
import {formatList} from './formatters';
import {isUtilityMarkType, type ChartMargin, type ChartPointerEvent, type ChartValueFormat, type SeriesContext} from './types';
import {linkHook} from './marks/linkHook';
import {formatValueText, type ValueTextContext} from './valueText';
import {isBandScale} from './utils';

defineOptions({inheritAttrs: false});
const props = withDefaults(defineProps<ChartProps>(), {height: 300, legend: false, tooltip: false});
const attrs = useAttrs();
const root = useTemplateRef<HTMLDivElement>('root');
const svgRef = useTemplateRef<SVGSVGElement>('svg');
defineExpose({el: root, svgRef});
const id = useId();
const clipId = 'plot-' + id.replaceAll(':', '');
const descriptionId = id + '-desc';
const locale = useLocale();
const calendar = useCalendarSystem(undefined, 'Chart');
registerEnglishFallback({
  '@astryx.chart.noData': 'No data',
  '@astryx.chart.bottomAxisTitle': 'Bottom axis: {title}',
  '@astryx.chart.leftAxisTitle': 'Left axis: {title}',
});
const t = useTranslator();
const textContext: ValueTextContext = {
  get locale() { return locale.value; },
  get calendar() { return calendar.value; },
  get noDataText() { return t('@astryx.chart.noData'); },
};
const colors = useChartColors();
const handlers = new Set<(event: ChartPointerEvent) => void>();
const hasSideLegend = computed(() => typeof props.legend === 'object' &&
  (props.legend?.position === 'start' || props.legend?.position === 'end'));
const chartAreaRef = shallowRef<HTMLDivElement | null>(null);
const measureTarget = computed(() => hasSideLegend.value ? chartAreaRef.value : root.value);
const containerWidth = ref(0);
const size = (value: number) => Number.isFinite(value) ? Math.max(0, value) : 0;
const chartHeight = computed(() => size(props.height));

// Category axes report the room their labels need when they commit. Each
// edge's inset is that room, between its base inset and its cap; the title
// allowance adds outside it.
const DEFAULT_MARGIN: ChartMargin = {top: 24, right: 24, bottom: 32, left: 48};
const labelStore = createLabelRoomStore();
const labelRooms = useLabelRoomSnapshot(labelStore, () => labelStore.getRooms());
const baseMargin = computed<ChartMargin>(() => ({...DEFAULT_MARGIN, ...props.margin}));
const labelCaps = computed(() => labelRoomCaps(baseMargin.value, chartHeight.value, size(containerWidth.value)));
const labelMargin = computed(() => applyLabelRooms(baseMargin.value, labelRooms.value, labelCaps.value));
const axisTitles = computed(() => ({bottom: props.bottomAxisTitle, left: props.leftAxisTitle}));
const hasAxisTitle = computed(() => Boolean(props.bottomAxisTitle || props.leftAxisTitle));
const margin = computed(() => addTitleAllowance(labelMargin.value, axisTitles.value));
const sidePlotHeight = computed(() => sideAxisPlotHeight({
  height: chartHeight.value,
  base: baseMargin.value,
  caps: labelCaps.value,
  rooms: labelRooms.value,
  allowance: {
    top: margin.value.top - labelMargin.value.top,
    bottom: margin.value.bottom - labelMargin.value.bottom,
  },
}));
const width = computed(() => size(containerWidth.value - margin.value.left - margin.value.right));
const height = computed(() => size(chartHeight.value - margin.value.top - margin.value.bottom));

// A side legend uses part of the root width. Measure its neighbouring
// flex item and discard stale widths before rendering a moved legend.
watch(measureTarget, (element, _previous, cleanup) => {
  containerWidth.value = 0;
  if (!element) return;
  const Observer = element.ownerDocument.defaultView?.ResizeObserver ?? globalThis.ResizeObserver;
  if (!Observer) {
    containerWidth.value = size(element.clientWidth);
    return;
  }
  let active = true;
  const record = (entry?: ResizeObserverEntry) => {
    if (active && entry?.contentRect) containerWidth.value = size(entry.contentRect.width);
  };
  if (hasSideLegend.value) {
    const unsubscribe = observeResize(element, record);
    cleanup(() => { active = false; unsubscribe(); });
  } else {
    // A forwarded root ref may already have a shared observer. Our own
    // subscription must still receive the first width on every move.
    const observer = new Observer(([entry]) => record(entry));
    observer.observe(element);
    cleanup(() => { active = false; observer.disconnect(); });
  }
}, {flush: 'sync'});

watch([root, () => props.containerRef], ([element, target], _previous, cleanup) => {
  if (!element || target == null) return;
  const detach = mergeRefs(target)(element);
  if (detach) cleanup(detach);
}, {flush: 'post'});

function rootAttrs() {
  const {class: callerClass, style, ...rest} = attrs;
  const placeholderStyle = containerWidth.value === 0 && !hasSideLegend.value ? {height: `${chartHeight.value}px`} : undefined;
  return {
    ...rest,
    class: cx(props.className, callerClass as ClassInput) || undefined,
    style: [toStyle({width: '100%'}, props.xstyle, placeholderStyle), style],
  };
}

const layout = computed(() => computeLayout({
  data: props.data, xKey: props.xKey, series: props.series,
  width: width.value, height: height.value, yBaseline: props.yBaseline, yDomain: props.yDomain, xDomain: props.xDomain,
}));
const primary = computed(() => props.series.filter(series => !isUtilityMarkType(series.type)));
const tableFormats = computed(() => {
  const formats = new Map<string, ChartValueFormat | undefined>();
  for (const series of primary.value) {
    for (const key of series.dataKeys) {
      if (!formats.has(key)) formats.set(key, series.formatValue);
    }
  }
  return formats;
});
const tableKeys = computed(() => Array.from(tableFormats.value.keys()));
const showTable = computed(() => props.data.length > 0 && tableKeys.value.length > 0 &&
  props.data.length * tableKeys.value.length <= 100);
const accessibleLabel = computed(() => props.title ?? (primary.value.length > 0
  ? t('@astryx.chart.labelWithSeries', {series: formatList(primary.value.map(s => s.label ?? s.key), locale.value), xKey: props.xKey})
  : t('@astryx.chart.label')));

// ─── Axis titles + label room (upstream Chart.tsx accessibility block) ──
function axisTitleEntryId(edge: 'bottom' | 'left') {
  return `${id}-${edge}-axis-title`;
}
const plotAnchorName = `--astryx-chart-plot-${id.replaceAll(/[^\w-]/g, '')}`;
const hasCategoryScale = computed(() => isBandScale(layout.value.xScale) || layout.value.yBandScale != null);
const labelRoomValue: ChartLabelRoomValue = {
  store: labelStore,
  get caps() { return labelCaps.value; },
  get sidePlotHeight() { return sidePlotHeight.value; },
  get base() { return baseMargin.value; },
  get anchorName() { return plotAnchorName; },
};
provideChartLabelRoom(labelRoomValue);
const axisTitleFit = computed(() => fitAxisTitles(axisTitles.value, width.value, height.value));
const titleEntries = computed(() => axisTitleEntries(axisTitles.value, (edge, axisTitle) =>
  edge === 'bottom'
    ? t('@astryx.chart.bottomAxisTitle', {title: axisTitle})
    : t('@astryx.chart.leftAxisTitle', {title: axisTitle})));
// The caller's subtitle stays first; each axis title's entry follows it.
const describedBy = computed(() =>
  [
    ...(props.subtitle ? [descriptionId] : []),
    ...titleEntries.value.map(entry => axisTitleEntryId(entry.edge)),
  ].join(' ') || undefined);

// The targets of shortened category labels, after the svg. It reads them
// from the axes' reports on its own, so a change of targets re-renders only
// this layer. (上游 Chart.tsx 的 CategoryLabelTargets 函数组件。)
const ChartCategoryLabelTargets = defineComponent(
  (componentProps: {anchorName: string}) => {
    const targets = useLabelRoomSnapshot(labelStore, () => labelStore.getTargets());
    return () => h(CategoryLabelTargetLayer, {
      targets: targets.value,
      anchorName: componentProps.anchorName,
    });
  },
  {props: ['anchorName'], name: 'ChartCategoryLabelTargets'},
);

const coloredSeries = computed(() => {
  const needsColor = primary.value.filter(series => series.color == null);
  const palette = colors.categorical(Math.max(needsColor.length, 1));
  needsColor.forEach((series, index) => { toRaw(series)._resolvedColor = palette[index % palette.length]; });
  return props.series.slice();
});
const chartLegend = computed(() => {
  if (!props.legend) return null;
  const config = props.legend === true ? {} : props.legend;
  return {...config, items: config.items ?? deriveLegendItems(coloredSeries.value), position: config.position ?? 'bottom'};
});
const ChartLayout = defineComponent({
  setup(_props, {slots}) {
    return () => {
      const plot = containerWidth.value > 0
        ? slots.default?.() ?? []
        : [h('div', {style: {height: chartHeight.value + 'px'}})];
      const legend = chartLegend.value;
      if (!legend) return plot;
      const horizontal = legend.position === 'start' || legend.position === 'end';
      const before = legend.position === 'top' || legend.position === 'start';
      const chartArea = horizontal ? [h('div', {ref: chartAreaRef, style: {flex: 1, minWidth: 0, overflow: 'clip'}}, plot)] : plot;
      const legendNode = h(ChartLegend, legend);
      return h(horizontal ? HStack : VStack, {gap: 4}, {
        default: () => before ? [legendNode, ...chartArea] : [...chartArea, legendNode],
      });
    };
  },
});
const tooltipConfig = computed(() => typeof props.tooltip === 'object' ? props.tooltip : {});

const seriesContext = computed<SeriesContext>(() => ({
  data: props.data, xKey: props.xKey, xScale: layout.value.xScale, yScale: layout.value.yScale,
  yBandScale: layout.value.yBandScale, width: width.value, height: height.value,
}));
const warn = createDevWarnings();
const renderSeries = () => {
  const {resolved} = layout.value;
  // Resolve after assigning the palette. A reactive array wraps each mark,
  // but follow() refers to the original definition even across proxy boundaries.
  const definitions = coloredSeries.value.map(series => toRaw(series));
  const links = linkHook.resolve?.(definitions, resolved);
  links?.warnings.forEach((message, kind) => warn('Chart', message, kind));
  return definitions.map(series => {
    const points = series._uid === undefined ? undefined : resolved.get(series._uid);
    if (!points) return null;
    const context = seriesContext.value;
    return h('g', {key: series._uid}, [
      series.render(links?.points(series) ?? points, links?.context(series, context) ?? context),
    ]);
  });
};
const renderGrid = () => props.grid;
const renderAxes = () => props.axes;
const renderInteractions = () => props.interactions;
const renderChildren = () => props.children;
const dispatch = (event: ChartPointerEvent) => { handlers.forEach(handler => handler(event)); };

let lastPointer: PointerEvent | null = null;
providePointMode({
  get series() { return props.series; },
  get input() { return lastPointer; },
});
const nearestX = computed(() => {
  const points = layout.value.resolved;
  return needsIndex(points) ? buildNearestX(points) : (x: number) => scanNearestX(points, x);
});
function pointerMove(event: PointerEvent) {
  if (!handlers.size) return;
  const node = event.currentTarget as SVGRectElement;
  const svg = node.ownerSVGElement;
  const transform = node.getScreenCTM()?.inverse();
  if (!svg || !transform) return;
  const cursor = svg.createSVGPoint();
  cursor.x = event.clientX;
  cursor.y = event.clientY;
  const {x, y} = cursor.matrixTransform(transform);
  lastPointer = event;
  const nearest = nearestX.value(x);
  dispatch({x, y, nearest, active: event.buttons > 0});
}

function pointerLeave() {
  lastPointer = null;
  if (!handlers.size) return;
  dispatch({x: -1, y: -1, nearest: null, active: false});
}

provideChart({
  get width() { return width.value; },
  get height() { return height.value; },
  get margin() { return margin.value; },
  get data() { return props.data; },
  get xKey() { return props.xKey; },
  get formatXValue() { return props.formatXValue; },
  get xScale() { return layout.value.xScale; },
  get yScale() { return layout.value.yScale; },
  get yBandScale() { return layout.value.yBandScale; },
  get resolved() { return layout.value.resolved; },
  onPointer(handler) {
    handlers.add(handler);
    return () => { handlers.delete(handler); };
  },
  svgRef,
}, textContext);
</script>

<template>
  <div ref="root" v-bind="rootAttrs()">
    <template v-if="containerWidth > 0 || hasSideLegend">
      <div v-if="title || subtitle" style="margin-block-end: var(--spacing-4)">
        <Text v-if="title" type="body" weight="semibold" display="block"><span :dir="cutTextDirection(title).dir">{{ title }}</span></Text>
        <Text v-if="subtitle" type="supporting" display="block"><span :dir="cutTextDirection(subtitle).dir">{{ subtitle }}</span></Text>
      </div>
      <ChartLayout>
        <svg ref="svg" width="100%" :height="chartHeight" role="img"
          :aria-label="accessibleLabel" :aria-describedby="describedBy"
          :style="(hasAxisTitle || hasCategoryScale) ? {anchorName: plotAnchorName} : undefined">
          <title v-if="title">{{ title }}</title>
          <desc v-if="subtitle" :id="descriptionId">{{ subtitle }}</desc>
          <defs><clipPath :id="clipId"><rect x="0" y="0" :width="width" :height="height" /></clipPath></defs>
          <g :transform="`translate(${margin.left},${margin.top})`">
            <slot name="grid"><component :is="renderGrid" v-if="grid" /></slot>
            <g :clip-path="`url(#${clipId})`"><component :is="renderSeries" /></g>
            <slot name="axes"><component :is="renderAxes" v-if="axes" /></slot>
            <AxisTitles :titles="axisTitles" :fit="axisTitleFit" :margin="margin" :width="width" :height="height" />
            <rect x="0" y="0" :width="width" :height="height" fill="transparent"
              @pointermove="pointerMove" @pointerleave="pointerLeave" />
            <slot name="interactions"><component :is="renderInteractions" v-if="interactions" /></slot>
            <ChartTooltip v-if="tooltip" v-bind="tooltipConfig" :series="coloredSeries" />
            <slot><component :is="renderChildren" v-if="children" /></slot>
          </g>
        </svg>
        <!-- The targets follow the SVG as siblings, so adding or removing a
             title keeps the SVG and everything inside it mounted. -->
        <AxisTitleTargets v-if="hasAxisTitle" :anchor-name="plotAnchorName" :titles="axisTitles"
          :fit="axisTitleFit" :margin="margin" :width="width" :height="height" />
        <ChartCategoryLabelTargets v-if="hasCategoryScale" :anchor-name="plotAnchorName" />
      </ChartLayout>
      <span v-for="entry in titleEntries" :key="entry.edge" :id="axisTitleEntryId(entry.edge)" hidden>{{ entry.text }}</span>
      <VisuallyHidden v-if="showTable" as="div">
        <table>
          <caption>{{ t('@astryx.chart.dataTableCaption', {label: accessibleLabel}) }}</caption>
          <thead><tr><th scope="col">{{ xKey }}</th><th v-for="key in tableKeys" :key="key" scope="col">{{ key }}</th></tr></thead>
          <tbody><tr v-for="(datum, index) in data" :key="index">
            <th scope="row">{{ formatValueText(datum[xKey], formatXValue, textContext) }}</th>
            <td v-for="key in tableKeys" :key="key">{{ formatValueText(datum[key], tableFormats.get(key), textContext) }}</td>
          </tr></tbody>
        </table>
      </VisuallyHidden>
    </template>
  </div>
</template>
