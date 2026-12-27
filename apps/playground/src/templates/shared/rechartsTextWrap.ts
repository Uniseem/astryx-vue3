/**
 * recharts 3.x `<Text>` 换行算法的复刻（`component/Text.js` 的
 * `calculateWordWidths` + `calculate`）。用于模板图表中与上游 recharts
 * 渲染出完全一致的轴标签换行——含 innerText 拼接伪影（`<tspan>` 行间无空格）。
 *
 * 关键事实（live 站实测验证，output/batch-audit/upstream-chart-spec 语料）：
 * - recharts 的测量 span 挂在 `document.body` 且不带组件字体样式——tick 的
 *   `fontSize`/`fill` 是 SVG 表现属性而非 style，所以测量使用 body 继承字号
 *   （模板站 16px），而实际渲染是 12px。换行结论按 16px 测量 + 轴宽 148 得出。
 * - 行宽判断是严格小于：`currentLine.width + width + spaceWidth < lineWidth`。
 * - 空格宽按 `\u00A0` 测量。
 */

let measureSpan: HTMLSpanElement | null = null;
const widthCache = new Map<string, number>();

function measureWidth(text: string): number {
  if (typeof document === 'undefined' || !document.body) return 0;
  if (!measureSpan) {
    measureSpan = document.createElement('span');
    measureSpan.setAttribute('aria-hidden', 'true');
    Object.assign(measureSpan.style, {
      position: 'absolute',
      top: '-20000px',
      left: '0',
      padding: '0',
      margin: '0',
      border: 'none',
      whiteSpace: 'pre',
    });
    document.body.appendChild(measureSpan);
  }
  const cached = widthCache.get(text);
  if (cached != null) return cached;
  measureSpan.textContent = text;
  const width = measureSpan.getBoundingClientRect().width;
  widthCache.set(text, width);
  return width;
}

/**
 * `calculate()`：逐词填充行，超出行宽即换行（严格小于才续行）。
 * 无 DOM 环境（SSR/测试）回退单行——上游 SSR 同样不换行
 * （`getWordsByLines` 在 `Global.isSsr` 时跳过测量）。
 */
export function rechartsWrapText(text: string, lineWidth: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  if (typeof document === 'undefined' || !document.body) return [text];
  const spaceWidth = measureWidth('\u00A0');
  const lines: Array<{words: string[]; width: number}> = [];
  for (const word of words) {
    const width = measureWidth(word);
    const current = lines[lines.length - 1];
    if (current && width != null && current.width + width + spaceWidth < lineWidth) {
      current.words.push(word);
      current.width += width + spaceWidth;
    } else {
      lines.push({words: [word], width});
    }
  }
  return lines.map(line => line.words.join(' '));
}

/**
 * recharts `verticalAnchor="middle"` 的首行 `startDy`：
 * `(lines - 1) / 2 * -lineHeight + capHeight / 2`，lineHeight=1em、capHeight=0.71em。
 */
export function rechartsMiddleStartDy(lineCount: number): string {
  return (0.355 - (lineCount - 1) / 2) + 'em';
}
