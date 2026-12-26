<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
/**
 * @file ChartAxis.vue — 完整移植上游 packages/charts/src/ChartAxis.tsx (v2)
 *
 * The axis edge line and tick marks are independently toggleable. Without
 * `formatTick`, a continuous tick shows the shared default value text and a
 * band tick shows its category. Continuous labels are auto-thinned to the
 * available width or height; category labels wrap, shorten, rotate and, last,
 * thin to fit (categoryLabelFit.ts). The axis reports the room its labels
 * need to Chart and the targets that show a shortened label in full.
 *
 * Ticks use CSS transitions for smooth sliding during streaming updates.
 */
import {computed, onBeforeUpdate, onMounted, onUnmounted, onUpdated, shallowRef, useAttrs, useId} from 'vue';
import {useCalendarSystem, useLocale} from '@syntrofic/core/i18n';
import {characterCount, truncateCharacters} from '@syntrofic/core/utils';
import {scaleExtent} from '@syntrofic/core/internal/chartScales';
import {cutTextDirection} from '@syntrofic/core/internal/text-direction';
import {useChart} from './ChartContext';
import {safeTickCount} from './chartTicks';
import {
  FLAT_BASELINE,
  LABEL_FONT_SIZE,
  LABEL_LINE_HEIGHT,
  LABEL_OFFSET,
  TICK_SIZE,
  TOP_BASELINE,
  planCategoryLabels,
  resolveMaxLabelLines,
  thinTicks,
  type CategoryLabelInput,
  type CategoryLabelPlan,
  type PlannedLabel,
} from './categoryLabelFit';
import {useChartLabelRoom, sideBandCenters, type LabelTarget} from './labelRoom';
import {CategoryLabelTargetsInSvg} from './categoryLabelTargets';
import type {ChartAxisProps, LegacyChartAxisProps} from './chrome.types';
import {isBandScale} from './utils';
import {defaultValueText} from './valueText';
import type {ChartValueFormat} from './types';

defineOptions({inheritAttrs: false});
const props = withDefaults(defineProps<ChartAxisProps>(), {tickCount: 5, animated: true, showAxisLine: undefined});
// The 0.7.17 alias can arrive as either a bound attribute or a VNode prop.
const attrs = useAttrs();
function oldFormat() {
  const value = attrs.tickFormat ?? attrs['tick-format'];
  return typeof value === 'function' ? value as LegacyChartAxisProps['tickFormat'] : undefined;
}
function axisAttrs() {
  const {tickFormat, 'tick-format': _kebab, ...rest} = attrs;
  return rest;
}
const legacy = shallowRef(oldFormat());
onBeforeUpdate(() => { legacy.value = oldFormat(); });

const chart = useChart();
const labelRoom = useChartLabelRoom();
const axisId = useId();
const locale = useLocale();
const calendar = useCalendarSystem(undefined, 'Chart');

const horizontal = computed(() => props.position === 'top' || props.position === 'bottom');
// Tick marks need an axis line to anchor against; force it on when ticks are
// enabled so the two visuals stay coherent.
const renderAxisLine = computed(() => props.showTicks || (props.showAxisLine ?? props.position === 'bottom'));
// A categorical y-axis is exposed as `yBandScale`; prefer it over the linear
// yScale so a left/right axis renders the row categories aligned to each band.
const scale = computed(() => horizontal.value ? chart.xScale : chart.yBandScale ?? chart.yScale);
const origin = computed(() => {
  if (props.position === 'bottom') return `translate(0,${chart.height})`;
  if (props.position === 'right') return `translate(${chart.width},0)`;
  return undefined;
});
// For the bottom axis, draw the axis line at y=0 when the domain spans
// negative values (so the axis line still represents zero, not the chart edge).
const axisLineY = computed(() => {
  if (props.position !== 'bottom' || chart.yBandScale) return 0;
  const [min, max] = scaleExtent(chart.yScale);
  return min < 0 && max > 0 ? chart.yScale(0) - chart.height : 0;
});
const tickTransition = computed(() => props.animated ? 'transform 150ms linear, opacity 150ms ease' : undefined);

function format(value: unknown): string {
  const str = (props.formatTick
    ? props.formatTick(value, locale.value, calendar.value)
    : legacy.value?.(value)) ?? defaultValueText(value);
  if (!props.truncate) return str;
  const shortened = truncateCharacters(str, props.truncate, '');
  return shortened === str ? str : shortened + '…';
}

// ─── Category axis planning (upstream `category` useMemo) ───────────────
const category = computed(() => {
  const current = scale.value;
  if (!isBandScale(current)) return null;
  const bandScale = current;
  // Format each category once; the fit and the tooltip share the text.
  const values = current.domain();
  const margin = chart.margin;
  const labels: CategoryLabelInput[] = values.map(d => {
    const rawFormat = props.formatTick as ChartValueFormat | undefined;
    const fullText = rawFormat
      ? rawFormat(d, locale.value, calendar.value) ?? defaultValueText(d)
      : legacy.value?.(d) ?? defaultValueText(d);
    const shortened = props.truncate ? truncateCharacters(fullText, props.truncate, '') : fullText;
    const truncated = shortened !== fullText;
    return {
      fullText,
      text: truncated ? shortened + '…' : fullText,
      truncated,
      offset: (current(d) ?? 0) + current.bandwidth() / 2,
    };
  });
  const roomCap = labelRoom ? labelRoom.caps[props.position] : margin[props.position];
  // The planner clamps the line limit to the lines the room cap holds.
  const maxLines = resolveMaxLabelLines(props.maxLabelLines);
  let plan: CategoryLabelPlan;
  if (horizontal.value) {
    plan = planCategoryLabels({
      edge: props.position,
      labels,
      length: chart.width,
      insetStart: margin.left,
      insetEnd: margin.right,
      roomCap,
      maxLines,
      maxTicks: props.maxTicks,
      locale: locale.value,
    });
  } else if (!labelRoom) {
    plan = planCategoryLabels({
      edge: props.position,
      labels,
      length: chart.height,
      insetStart: margin.top,
      insetEnd: margin.bottom,
      roomCap,
      maxLines,
      maxTicks: props.maxTicks,
      locale: locale.value,
    });
  } else {
    // A side axis plans its bands at the plot height Chart gives it, which
    // the top and bottom rooms do not change, so the rooms settle. The
    // drawn labels keep the drawn band centers.
    const planHeight = labelRoom.sidePlotHeight;
    const centers = sideBandCenters(bandScale, planHeight);
    plan = planCategoryLabels({
      edge: props.position,
      labels: labels.map((label, i) => ({...label, offset: centers[i]!})),
      length: planHeight,
      insetStart: labelRoom.base.top,
      insetEnd: labelRoom.base.bottom,
      roomCap,
      maxLines,
      maxTicks: props.maxTicks,
      locale: locale.value,
    });
  }
  return {values, labels, plan};
});

/**
 * The targets of the shortened labels that draw a glyph, in the axis's own
 * coordinates: each covers its label's estimated box and turns with it.
 */
function categoryTargets(
  plan: CategoryLabelPlan,
  labels: readonly CategoryLabelInput[],
): LabelTarget[] {
  const targets: LabelTarget[] = [];
  for (const label of plan.labels) {
    if (!label.shortened || label.lines.length === 0) continue;
    const input = labels[label.index]!;
    const n = label.lines.length;
    const key = `${axisId}-${label.index}`;
    const w = label.width;
    if (plan.angle > 0) {
      const y = props.position === 'bottom'
        ? LABEL_OFFSET - LABEL_LINE_HEIGHT / 2
        : -LABEL_OFFSET - LABEL_LINE_HEIGHT / 2;
      targets.push({
        key,
        box: {x: input.offset - w, y, width: w, height: LABEL_LINE_HEIGHT},
        rotation: {
          angle: props.position === 'bottom' ? -plan.angle : plan.angle,
          originX: w,
          originY: LABEL_LINE_HEIGHT / 2,
        },
        text: input.fullText,
      });
      continue;
    }
    const blockHeight = (n - 1) * LABEL_LINE_HEIGHT + LABEL_FONT_SIZE + 4;
    if (props.position === 'bottom' || props.position === 'top') {
      const y = props.position === 'bottom'
        ? FLAT_BASELINE - LABEL_FONT_SIZE
        : -(TOP_BASELINE + (n - 1) * LABEL_LINE_HEIGHT) - LABEL_FONT_SIZE;
      targets.push({
        key,
        box: {x: input.offset - w / 2, y, width: w, height: blockHeight},
        text: input.fullText,
      });
      continue;
    }
    targets.push({
      key,
      box: {
        x: props.position === 'left' ? -LABEL_OFFSET - w : LABEL_OFFSET,
        y: input.offset - (n * LABEL_LINE_HEIGHT) / 2,
        width: w,
        height: n * LABEL_LINE_HEIGHT,
      },
      text: input.fullText,
    });
  }
  return targets;
}

const labelTargets = computed(() =>
  category.value ? categoryTargets(category.value.plan, category.value.labels) : []);

// ─── Label-room reporting ────────────────────────────────────────────────
// The axis reports its labels' room and targets when it commits, so Chart
// applies the room before the chart paints. Unmounting removes the report.
// Vue 适配：上游 React ref-callback（挂载报告 + cleanup 移除）→
// onMounted/onUpdated 报告 + onUnmounted 移除；category 变 null 时同样移除，
// 对应上游 ref-cleanup 在回调身份变化时执行。
let reportActive = false;
function reportRoom() {
  if (reportActive && (!labelRoom || !category.value)) {
    labelRoom?.store.remove(axisId);
    reportActive = false;
    return;
  }
  if (!labelRoom || !category.value) return;
  const margin = chart.margin;
  const originX = margin.left + (props.position === 'right' ? chart.width : 0);
  const originY = margin.top + (props.position === 'bottom' ? chart.height : 0);
  labelRoom.store.set(axisId, {
    edge: props.position,
    room: category.value.plan.room,
    targets: labelTargets.value.map(target => ({
      ...target,
      box: {...target.box, x: target.box.x + originX, y: target.box.y + originY},
    })),
  });
  reportActive = true;
}
onMounted(reportRoom);
onUpdated(reportRoom);
onUnmounted(() => {
  if (reportActive) {
    labelRoom?.store.remove(axisId);
    reportActive = false;
  }
});

// ─── Continuous ticks (upstream `ticks` useMemo) ────────────────────────
interface ContinuousTick {
  value: unknown;
  offset: number;
  label: string;
}
const continuousTicks = computed<ContinuousTick[]>(() => {
  const current = scale.value;
  if (isBandScale(current)) return [];
  // Format each generated tick once so density and rendering share the same
  // grapheme-safe label instead of repeating consumer formatting/segmentation.
  const linear = current as unknown as {
    ticks: (count: number) => number[];
    (value: number): number;
  };
  let allTicks: ContinuousTick[] = linear.ticks(safeTickCount(props.tickCount)).map(d => ({
    value: d,
    offset: linear(d),
    label: format(d),
  }));

  // Cap label count to avoid overlap. An explicit `maxTicks` always wins.
  // Otherwise derive a cap from the available space and label size so dense
  // axes don't smear into an unreadable blur: width ÷ widest-label for
  // horizontal, height ÷ line-height for vertical. Labels are thinned down
  // to the cap; the first and last labels stay.
  let cap = props.maxTicks;
  if (cap == null && allTicks.length > 1) {
    if (horizontal.value && chart.width > 0) {
      const widestChars = allTicks.reduce((m, tick) => Math.max(m, characterCount(tick.label)), 1);
      const approxLabelPx = widestChars * 7 + 16;
      cap = Math.max(1, Math.floor(chart.width / approxLabelPx));
    } else if (!horizontal.value && chart.height > 0) {
      // ~12px glyph + breathing room keeps stacked labels from touching.
      cap = Math.max(1, Math.floor(chart.height / 18));
    }
  }
  if (cap && allTicks.length > cap) {
    allTicks = thinTicks(allTicks, cap);
  }
  return allTicks;
});

function isVisible(offset: number): boolean {
  return horizontal.value
    ? offset >= -10 && offset <= chart.width + 10
    : offset >= -10 && offset <= chart.height + 10;
}

// ─── Category tick rendering (upstream CategoryTick / CategoryText) ─────
/** A label's own direction; undefined when it follows the page. */
type Direction = 'ltr' | 'rtl' | undefined;

/**
 * The anchor that puts a label's physical right end at its tick: `end` for
 * left-to-right text and `start` for right-to-left text. A label that
 * follows the page takes its anchor from the page's direction in CSS.
 */
function rightEndAnchor(direction: Direction): Record<string, string> {
  return direction === undefined
    ? {class: 'astryx-charts__axis-left'}
    : {'text-anchor': direction === 'rtl' ? 'start' : 'end'};
}
function leftEndAnchor(direction: Direction): Record<string, string> {
  return direction === undefined
    ? {class: 'astryx-charts__axis-right'}
    : {'text-anchor': direction === 'rtl' ? 'end' : 'start'};
}

interface RenderedCategoryLabel {
  key: string;
  input: CategoryLabelInput;
  plan: PlannedLabel;
  blankCategory: boolean;
  direction: Direction;
}
const renderedCategoryLabels = computed<RenderedCategoryLabel[]>(() => {
  const current = category.value;
  if (!current) return [];
  return current.plan.labels.flatMap(label => {
    const value = current.values[label.index];
    const input = current.labels[label.index]!;
    const blankCategory = typeof value === 'string' && value.trim() === '';
    // A label that draws no glyph and has no tick mark needs no node, so a
    // format that returns empty text adds nothing per category.
    if (!props.showTicks && label.lines.length === 0 && !blankCategory) return [];
    return [{
      key: String(value),
      input,
      plan: label,
      blankCategory,
      // The full text decides the direction, by Core's rule for a label that
      // cuts its own text. A shortened label keeps its ellipsis at the end.
      direction: cutTextDirection(input.fullText).dir,
    }];
  });
});

// The text a category label draws: its planned lines, or the full text for a
// blank category, which draws nothing either way.
function labelLines(item: RenderedCategoryLabel): readonly string[] {
  return item.plan.lines.length > 0 ? item.plan.lines : [item.input.fullText];
}
// A blank raw category keeps a label element, which draws nothing; a label
// with no room has none.
function drawsText(item: RenderedCategoryLabel): boolean {
  return item.plan.lines.length > 0 ||
    (item.blankCategory && item.input.fullText.trim() === '');
}
</script>

<template>
  <!-- ─── Category axis ─── -->
  <g v-if="category" v-bind="axisAttrs()" :transform="origin" role="group" :aria-label="position + ' axis'">
    <line v-if="renderAxisLine" x1="0" :x2="horizontal ? chart.width : 0" :y1="horizontal ? axisLineY : 0"
      :y2="horizontal ? axisLineY : chart.height" stroke="var(--color-text-primary)" stroke-width="1" />
    <g v-for="item in renderedCategoryLabels" :key="item.key"
      :style="{transform: horizontal ? `translateX(${item.input.offset}px)` : `translateY(${item.input.offset}px)`,
        transition: tickTransition}">
      <line v-if="showTicks"
        :x2="horizontal ? undefined : (position === 'left' ? -TICK_SIZE : TICK_SIZE)"
        :y2="horizontal ? (position === 'bottom' ? TICK_SIZE : -TICK_SIZE) : undefined"
        stroke="var(--color-text-primary)" stroke-width="1" />
      <!-- Rotated label: ends at its tick and reaches away from the plot toward
           the axis's left end — a bottom label turns counterclockwise, a top
           label clockwise. -->
      <text v-if="category.plan.angle > 0 && drawsText(item)"
        :transform="position === 'bottom' ? `translate(0,${LABEL_OFFSET}) rotate(${-category.plan.angle})` : `translate(0,${-LABEL_OFFSET}) rotate(${category.plan.angle})`"
        dy="0.32em"
        v-bind="rightEndAnchor(item.direction)"
        fill="var(--color-text-secondary)" :font-size="LABEL_FONT_SIZE" :direction="item.direction">{{ labelLines(item)[0] }}</text>
      <!-- Flat horizontal-edge label: centered lines. -->
      <text v-else-if="(position === 'bottom' || position === 'top') && drawsText(item)"
        :y="position === 'bottom' ? FLAT_BASELINE : -(TOP_BASELINE + (labelLines(item).length - 1) * LABEL_LINE_HEIGHT)"
        text-anchor="middle"
        fill="var(--color-text-secondary)" :font-size="LABEL_FONT_SIZE" :direction="item.direction">
        <template v-if="labelLines(item).length === 1">{{ labelLines(item)[0] }}</template>
        <tspan v-else v-for="(line, i) in labelLines(item)" :key="i" x="0" :dy="i === 0 ? undefined : LABEL_LINE_HEIGHT">{{ line }}</tspan>
      </text>
      <!-- Side-edge label: horizontal lines centered on the band. -->
      <text v-else-if="drawsText(item)"
        :x="position === 'left' ? -LABEL_OFFSET : LABEL_OFFSET"
        :y="(-(labelLines(item).length - 1) * LABEL_LINE_HEIGHT) / 2"
        :dy="labelLines(item).length === 1 ? '0.32em' : undefined"
        v-bind="position === 'left' ? rightEndAnchor(item.direction) : leftEndAnchor(item.direction)"
        fill="var(--color-text-secondary)" :font-size="LABEL_FONT_SIZE" :direction="item.direction">
        <template v-if="labelLines(item).length === 1">{{ labelLines(item)[0] }}</template>
        <tspan v-else v-for="(line, i) in labelLines(item)" :key="i"
          :x="position === 'left' ? -LABEL_OFFSET : LABEL_OFFSET" :dy="i === 0 ? '0.32em' : LABEL_LINE_HEIGHT">{{ line }}</tspan>
      </text>
    </g>
    <CategoryLabelTargetsInSvg :targets="labelTargets" />
  </g>

  <!-- ─── Continuous axis ─── -->
  <g v-else v-bind="axisAttrs()" :transform="origin" role="group" :aria-label="position + ' axis'">
    <line v-if="renderAxisLine" x1="0" :x2="horizontal ? chart.width : 0" :y1="horizontal ? axisLineY : 0"
      :y2="horizontal ? axisLineY : chart.height" stroke="var(--color-text-primary)" stroke-width="1" />
    <g v-for="tick in continuousTicks" :key="String(tick.value)"
      :style="{transform: horizontal ? `translateX(${tick.offset}px)` : `translateY(${tick.offset}px)`,
        transition: tickTransition, opacity: isVisible(tick.offset) ? 1 : 0}">
      <line v-if="showTicks"
        :x2="horizontal ? undefined : (position === 'left' ? -TICK_SIZE : TICK_SIZE)"
        :y2="horizontal ? (position === 'bottom' ? TICK_SIZE : -TICK_SIZE) : undefined"
        stroke="var(--color-text-primary)" stroke-width="1" />
      <text v-if="horizontal" :y="position === 'bottom' ? TICK_SIZE + 12 : -(TICK_SIZE + 4)"
        text-anchor="middle" fill="var(--color-text-secondary)" font-size="12">{{ tick.label }}</text>
      <text v-else :x="position === 'left' ? -(TICK_SIZE + 4) : TICK_SIZE + 4" dy="0.32em"
        v-bind="position === 'left' ? rightEndAnchor(undefined) : leftEndAnchor(undefined)"
        fill="var(--color-text-secondary)" font-size="12">{{ tick.label }}</text>
    </g>
  </g>
</template>

<style>
/* SVG resolves `start` and `end` against the text's direction. The axis edge
   is physical, so a left label ends at its tick and a right label starts at
   it in both directions. Mirrors upstream stylex leftLabel/rightLabel. */
.astryx-charts__axis-left, .astryx-charts__axis-right:dir(rtl) { text-anchor: end; }
.astryx-charts__axis-right, .astryx-charts__axis-left:dir(rtl) { text-anchor: start; }
</style>
