<script setup lang="ts">
import {computed, onMounted, onUnmounted, ref, useId} from 'vue';
import {autoYTicks, niceTicks, tickText} from './rechartsTicks';

/**
 * recharts `<LineChart>/<AreaChart>` 的 Vue/SVG 复刻（模板层）。
 * 轴刻度用 recharts 的 adaptive niceTicks 算法（./rechartsTicks.ts，
 * 已用 live 站语料 10/10 验证）；DOM 文本（刻度/图例）与上游 recharts 输出一致。
 * props 保持原有 DashboardLineChart 签名，新增：
 * - `axisCompactScale`：y 刻度先乘倍率再用 compact 记数法（对应上游 scorecard 的
 *   `compactTick.format(value * UNIT_SCALE[unit])`）
 */
const props = withDefaults(defineProps<{
  label: string;
  labels?: string[];
  series: {label: string; color: string; values: number[]; area?: boolean; dashed?: boolean}[];
  height?: number;
  unit?: string;
  axisUnit?: string;
  tooltipDigits?: number;
  prefix?: string;
  domain?: [number, number];
  ticks?: number[];
  compact?: boolean;
  axisCompactScale?: number;
  /** 显式 y 刻度（对应上游 `ticks={[...]}`），优先于自动 niceTicks。 */
  yTicks?: number[];
  /** 显式 y 刻度格式化（对应上游 `tickFormatter`），优先于 prefix/compact 链。 */
  axisFormatter?: (value: number) => string;
}>(), {height: 208, unit: '', prefix: ''});

const detailsId = useId();
const gradientId = useId().replace(/[^a-zA-Z0-9]/g, '');
const frame = ref<HTMLElement>();
const width = ref(0);
const cursor = ref(-1);
const count = computed(() => props.series[0]?.values.length ?? 0);
const active = computed(() => Math.min(cursor.value, count.value - 1));
let observer: ResizeObserver | undefined;

onMounted(() => {
  if (!frame.value) return;
  width.value = frame.value.clientWidth;
  if (typeof ResizeObserver !== 'undefined') {
    observer = new ResizeObserver(() => {
      width.value = frame.value?.clientWidth ?? 0;
    });
    observer.observe(frame.value);
  }
});
onUnmounted(() => observer?.disconnect());

// ---- geometry（对齐上游 recharts margin 习惯） ------------------------------
const layout = computed(() => {
  if (props.compact) {
    return {left: 2, right: 2, top: 4, bottom: 2};
  }
  return {left: 56, right: 16, top: 12, bottom: 30};
});
const plotWidth = computed(() => Math.max(1, width.value - layout.value.left - layout.value.right));
const plotHeight = computed(() => Math.max(1, props.height - layout.value.top - layout.value.bottom));

// ---- domain/ticks ------------------------------------------------------------
const values = computed(() => props.series.flatMap(line => line.values));
const yDomain = computed<[number, number]>(() => {
  if (props.domain) return props.domain;
  if (props.compact) {
    // 上游 sparkline 用 domain=['dataMin','dataMax'] 贴合数据。
    const min = Math.min(...values.value);
    const max = Math.max(...values.value);
    return min === max ? [min - 1, max + 1] : [min, max];
  }
  const ticks = niceTicks(0, Math.max(...values.value, 0));
  return [ticks[0] ?? 0, ticks[ticks.length - 1] ?? 1];
});
const yTicks = computed<number[]>(() => {
  if (props.compact) return [];
  if (props.yTicks) return props.yTicks;
  if (props.domain) {
    return niceTicks(props.domain[0], props.domain[1]);
  }
  return autoYTicks(props.series);
});

const xDomain = computed<[number, number]>(() => [0, Math.max(1, count.value - 1)]);

function xAt(index: number): number {
  const [min, max] = xDomain.value;
  return layout.value.left + plotWidth.value * (index - min) / Math.max(1, max - min);
}
function yAt(value: number): number {
  const [min, max] = yDomain.value;
  return layout.value.top + plotHeight.value * (1 - (value - min) / Math.max(1e-9, max - min));
}

// ---- 刻度文本格式化 ----------------------------------------------------------
const axisCompact = new Intl.NumberFormat('en-US', {notation: 'compact', maximumFractionDigits: 1});
const tooltipFormat = computed(() => new Intl.NumberFormat('en-US', {maximumFractionDigits: props.tooltipDigits ?? 2}));

function axisTickText(value: number): string {
  if (props.axisFormatter) return props.axisFormatter(value);
  const scaled = props.axisCompactScale ? value * props.axisCompactScale : value;
  const text = props.axisCompactScale ? axisCompact.format(scaled) : tickText(scaled);
  return props.prefix + text + (props.axisUnit ?? props.unit);
}
function valueText(value: number, isAxis = false) {
  if (isAxis) return axisTickText(value);
  return props.prefix + tooltipFormat.value.format(value) + props.unit;
}

const xTickItems = computed(() => {
  if (props.compact) return [];
  const ticks = props.ticks ?? Array.from({length: Math.min(5, count.value)}, (_, i) =>
    Math.round(i * (count.value - 1) / Math.max(1, Math.min(5, count.value) - 1)));
  return ticks.map(tick => ({x: xAt(tick), label: props.labels?.[tick] ?? ''}));
});
const yTickItems = computed(() => yTicks.value.map(tick => ({
  y: yAt(tick),
  label: axisTickText(tick),
  inside: tick >= yDomain.value[0] && tick <= yDomain.value[1],
})));

// ---- series paths -------------------------------------------------------------
const lines = computed(() => props.series.map((line, index) => {
  const points = line.values.map((value, i) => [xAt(i), yAt(value)] as const);
  const path = points.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(2)},${y.toFixed(2)}`).join('');
  let areaPath: string | undefined;
  if (line.area && !props.compact || line.area) {
    const bottom = yAt(yDomain.value[0]);
    const first = points[0];
    const last = points[points.length - 1];
    if (first && last) {
      areaPath = `${path}L${last[0].toFixed(2)},${bottom.toFixed(2)}L${first[0].toFixed(2)},${bottom.toFixed(2)}Z`;
    }
  }
  return {...line, path, areaPath, index, gid: `dlg-${gradientId}-${index}`};
}));

// ---- 交互 ----------------------------------------------------------------------
const cursorX = computed(() => active.value >= 0 ? xAt(active.value) : -1);

function pointAt(event: PointerEvent) {
  if (props.compact || !width.value) return;
  const position = (event.offsetX - layout.value.left) / plotWidth.value;
  cursor.value = Math.max(0, Math.min(count.value - 1, Math.round(position * (count.value - 1))));
}
function move(step: number) {
  cursor.value = active.value < 0
    ? 0
    : Math.max(0, Math.min(count.value - 1, active.value + step));
}
</script>

<template>
  <figure class="tpl-dashboard-chart">
    <div ref="frame" class="tpl-dashboard-chart__frame">
      <svg v-if="width || compact" :width="compact ? '100%' : width" :height="height"
        :viewBox="compact ? undefined : `0 0 ${width} ${height}`"
        :preserveAspectRatio="compact ? 'none' : undefined"
        role="img" :aria-label="label"
        :aria-describedby="compact ? undefined : detailsId"
        :tabindex="compact ? undefined : 0"
        class="tpl-dashboard-chart__svg"
        @focus="move(0)"
        @pointermove="pointAt" @pointerleave="cursor = -1"
        @keydown.left.prevent="move(-1)" @keydown.right.prevent="move(1)"
        @keydown.home.prevent="cursor = 0" @keydown.end.prevent="cursor = count - 1" @keydown.esc="cursor = -1"
        @blur="cursor = -1">
        <defs>
          <linearGradient v-for="line in lines.filter(l => l.area)" :key="line.gid" :id="line.gid" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" :stop-color="line.color" stop-opacity="0.3" />
            <stop offset="95%" :stop-color="line.color" stop-opacity="0.04" />
          </linearGradient>
        </defs>
        <!-- horizontal gridlines（上游 CartesianGrid horizontal vertical={false}） -->
        <g v-if="!compact" class="tpl-dashboard-chart__grid">
          <line v-for="tick in yTickItems" :key="'g' + tick.y"
            :x1="layout.left" :x2="width - layout.right" :y1="tick.y" :y2="tick.y" />
        </g>
        <!-- series -->
        <template v-for="line in lines" :key="line.label">
          <path v-if="line.areaPath" :d="line.areaPath" :fill="`url(#${line.gid})`" stroke="none" />
          <path :d="line.path" fill="none" :stroke="line.color" :stroke-width="compact ? 1.25 : line.area ? 1.5 : 2"
            :stroke-dasharray="line.dashed ? '4 4' : undefined" stroke-linejoin="miter" stroke-linecap="butt" />
        </template>
        <!-- hover cursor + dots -->
        <g v-if="!compact && cursorX >= 0">
          <line :x1="cursorX" :x2="cursorX" :y1="layout.top" :y2="height - layout.bottom"
            class="tpl-dashboard-chart__cursor" />
          <circle v-for="line in lines" :key="'d' + line.label"
            :cx="cursorX" :cy="yAt(line.values[active] ?? 0)" r="4" :fill="line.color" />
        </g>
        <!-- axis ticks -->
        <g v-if="!compact" class="tpl-dashboard-chart__axis">
          <text v-for="tick in xTickItems" :key="'x' + tick.x + tick.label"
            :x="tick.x" :y="height - 8" text-anchor="middle" dy="-0.1em">{{ tick.label }}</text>
          <text v-for="tick in yTickItems.filter(t => t.inside)" :key="'y' + tick.label + tick.y"
            :x="layout.left - 8" :y="tick.y" text-anchor="end" dy="0.355em">{{ tick.label }}</text>
        </g>
      </svg>
    </div>
    <!-- 上游 LegendDot 列表按视觉顺序（Current 在前）书写，模板 series 数组常把
         prior/dashed 参考线放前面。DOM 保持 series 顺序、视觉用 order 反转，
         对齐上游 innerText（Current Prior / Actual remaining Ideal burndown）。 -->
    <figcaption v-if="!compact && series.length > 1" class="tpl-dashboard-chart__legend">
      <span v-for="(line, index) in series" :key="line.label" :style="{order: series.length - index}">
        <i :style="{background: line.color}" />{{ line.label }}</span>
    </figcaption>
    <div v-if="!compact" :id="detailsId" class="tpl-dashboard-chart__details"
      :hidden="active < 0" aria-live="polite">
      <strong>{{ labels?.[active] }}</strong>
      <span v-for="line in series" :key="line.label">
        {{ line.label }} · {{ valueText(line.values[active] ?? 0) }}
      </span>
    </div>
  </figure>
</template>

<style scoped>
.tpl-dashboard-chart {position: relative; min-width: 0; margin: 0; width: 100%;}
.tpl-dashboard-chart__frame {width: 100%;}
.tpl-dashboard-chart__svg {display: block; width: 100%; outline-offset: 2px;}
.tpl-dashboard-chart__grid line {stroke: var(--color-border); stroke-width: 1;}
.tpl-dashboard-chart__cursor {stroke: var(--color-border); stroke-width: 1;}
.tpl-dashboard-chart__axis text {
  fill: var(--color-text-secondary);
  font-size: var(--font-size-sm, 12px);
  font-family: inherit;
}
.tpl-dashboard-chart__legend {display: flex; flex-wrap: wrap; justify-content: center; gap: 12px; color: var(--color-text-secondary); font-size: 12px;}
.tpl-dashboard-chart__legend i {display: inline-block; width: 8px; height: 8px; margin-inline-end: 6px; border-radius: 50%;}
.tpl-dashboard-chart__details {position: absolute; top: 8px; inset-inline-end: 8px; padding: 8px 12px; border-radius: 8px; background: var(--color-bg-surface, var(--color-bg-page)); border: 1px solid var(--color-border); font-size: 12px; pointer-events: none;}
.tpl-dashboard-chart__details span {display: block;}
</style>
