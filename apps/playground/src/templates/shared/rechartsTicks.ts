/**
 * recharts 3.x（`util/scale/getNiceTickValues`）坐标轴刻度算法的逐行复刻。
 * 模板图表需要与上游 recharts 渲染出完全一致的轴刻度文本——实测依据为
 * live 站模板抓取的轴文本语料（output/batch-audit/upstream-chart-spec/live-axes.json）。
 *
 * 对应关系：
 * - `niceTicks(0, max)` 对应 `<XAxis/YAxis type="number" domain={[0,'auto']}>` 默认 tickCount=5
 *   的路径（`getNiceTickValues(domain, 5, true, 'adaptive')`）
 * - recharts 内部用 decimal.js-light 规避浮点误差；模板数据都是整数或简单小数，
 *   原生 number 运算在同等输入下结果一致（用例覆盖验证）。
 */

function digitCount(value: number): number {
  if (value === 0) return 1;
  return Math.floor(Math.log10(Math.abs(value))) + 1;
}

/** `getAdaptiveStep`：把粗步长修正为易读步长（10/20/25/50…）。 */
function adaptiveStep(roughStep: number, allowDecimals: boolean, correctionFactor: number): number {
  if (roughStep <= 0) return 0;
  const digits = digitCount(roughStep);
  const digitValue = 10 ** digits;
  const stepRatio = roughStep / digitValue;
  const ratioScale = digits !== 1 ? 0.05 : 0.1;
  const amendRatio = (Math.ceil(stepRatio / ratioScale) + correctionFactor) * ratioScale;
  const step = amendRatio * digitValue;
  return allowDecimals ? step : Math.ceil(step);
}

/** `_calculateStep` 递归求步长与覆盖范围。 */
function calculateStep(
  min: number,
  max: number,
  tickCount: number,
  correctionFactor = 0,
): {step: number; tickMin: number; tickMax: number} {
  if (!Number.isFinite((max - min) / (tickCount - 1))) {
    return {step: 0, tickMin: 0, tickMax: 0};
  }
  const step = adaptiveStep((max - min) / (tickCount - 1), true, correctionFactor);
  let middle: number;
  if (min <= 0 && max >= 0) {
    middle = 0;
  } else {
    middle = (min + max) / 2;
    middle -= middle % step;
  }
  let belowCount = Math.ceil((middle - min) / step);
  let upCount = Math.ceil((max - middle) / step);
  const scaleCount = belowCount + upCount + 1;
  if (scaleCount > tickCount) {
    return calculateStep(min, max, tickCount, correctionFactor + 1);
  }
  if (scaleCount < tickCount) {
    upCount = max > 0 ? upCount + (tickCount - scaleCount) : upCount;
    belowCount = max > 0 ? belowCount : belowCount + (tickCount - scaleCount);
  }
  return {step, tickMin: middle - belowCount * step, tickMax: middle + upCount * step};
}

/**
 * `getNiceTickValues`（min=max 单值情形对模板无意义，退化为 [min]）：
 * 返回可以超出 [min,max] 的圆整刻度数组。tickCount 默认 5（recharts 轴默认）。
 */
export function niceTicks(min: number, max: number, tickCount = 5): number[] {
  const count = Math.max(tickCount, 2);
  if (min === max) return [min];
  const lo = Math.min(min, max);
  const hi = Math.max(min, max);
  if (!Number.isFinite(lo) || !Number.isFinite(hi)) return [lo, hi];
  const {step, tickMin, tickMax} = calculateStep(lo, hi, count);
  if (step <= 0) return [lo, hi];
  const values: number[] = [];
  // rangeStep(tickMin, tickMax, step) + 尾部补 tickMax。
  // recharts 用 decimal.js 累加，原生 number 累加会漂移（350.00000000000006）——
  // 用乘法索引 + precision 圆整对齐 decimal 输出。
  const digits = Math.max(0, -Math.floor(Math.log10(step)) + 2);
  const round = (v: number) => Number(v.toFixed(Math.min(digits, 12)));
  for (let v = tickMin, index = 0; v < tickMax && index < 100000; index++) {
    values.push(round(v));
    v = tickMin + (index + 1) * step;
  }
  values.push(round(tickMax));
  return values;
}

/** 数列的最大值（recharts 'auto' domain = 数据极值）。 */
export function dataMax(series: readonly {values: readonly number[]}[]): number {
  let max = -Infinity;
  for (const line of series) {
    for (const v of line.values) if (v > max) max = v;
  }
  return max === -Infinity ? 0 : max;
}

/**
 * recharts Y 轴默认 domain [0,'auto'] 的刻度：niceTicks(0, dataMax)。
 * 数据含负数时 recharts 行为更复杂（allowDataOverflow/domain 合并），模板无此场景。
 */
export function autoYTicks(series: readonly {values: readonly number[]}[], tickCount = 5): number[] {
  return niceTicks(0, dataMax(series), tickCount);
}

/** recharts 默认轴 tick 的数值转字符串：`String(v)`，去除浮点尾差。 */
export function tickText(value: number): string {
  // decimal.js 输出无浮点尾差；原生 number 用 12 位有效数字对齐其表现。
  return String(Number(value.toPrecision(12)));
}
