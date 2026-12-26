// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file ChartAxisTitles.test.ts
 * @input Uses vitest, @vue/test-utils, Chart + ChartAxis
 * @output Vue regression mirror of the upstream axis-title tests
 *   (Chart.test.tsx "Chart axis titles") and category label fit integration
 *   tests (ChartAxis.test.tsx "category label fit"): the title allowance in
 *   the margin pipeline, the drawn titles, the accessible description
 *   entries, label-room inset growth on wrap, rotation on narrow charts and
 *   the hidden truncation targets of shortened labels
 * @position Testing; validates the labelRoom/axisTitle integration in
 *   Chart.vue + ChartAxis.vue
 */

import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {h, nextTick} from 'vue';
import {mount, type VueWrapper} from '@vue/test-utils';
import Chart from './Chart.vue';
import ChartAxis from './ChartAxis.vue';
import {bar} from './marks';

const data = [
  {month: 'Jan', revenue: 100, profit: 20},
  {month: 'Feb', revenue: 200, profit: 40},
  {month: 'Mar', revenue: 150, profit: 30},
];

const PRODUCTS = [
  'Enterprise Analytics Suite',
  'Cloud Storage Plus',
  'Mobile Device Management',
  'Customer Support Portal',
  'Data Warehouse Pro',
  'Security Operations Center',
  'Marketing Automation',
  'Developer Tools Bundle',
];
const productData = PRODUCTS.map((product, index) => ({product, revenue: index + 1}));

// Capture the ResizeObserver callback so tests can drive the reported width.
let resizeCallback: ResizeObserverCallback | undefined;
let observedElement: Element | undefined;

beforeEach(() => {
  resizeCallback = undefined;
  observedElement = undefined;
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(cb: ResizeObserverCallback) {
        resizeCallback = cb;
      }
      observe(element: Element) {
        observedElement = element;
      }
      unobserve() {}
      disconnect() {}
    },
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
  document.body.innerHTML = '';
});

const tick = (ms = 20) => new Promise(resolve => setTimeout(resolve, ms));

async function flush() {
  await nextTick();
  await tick();
  await nextTick();
}

async function reportWidth(width: number) {
  if (!observedElement) {
    throw new Error('Chart did not subscribe to ResizeObserver');
  }
  resizeCallback?.(
    [{target: observedElement, contentRect: {width}} as unknown as ResizeObserverEntry],
    {} as ResizeObserver,
  );
  await flush();
}

async function mountChart(props: Record<string, unknown> = {}) {
  const wrapper = mount(Chart as never, ({
    attachTo: document.body,
    props: {data, xKey: 'month', series: [bar('revenue')], ...props},
  }) as never);
  await flush();
  return wrapper;
}

async function mountProducts(width: number, props: Record<string, unknown> = {}) {
  const wrapper = mount(Chart as never, ({
    attachTo: document.body,
    props: {data: productData, xKey: 'product', series: [bar('revenue')], ...props},
  }) as never);
  await flush();
  await reportWidth(width);
  return wrapper;
}

// The mounted component type is erased (mount as never); reach the DOM
// through a single typed accessor.
function root(wrapper: VueWrapper): HTMLElement {
  return wrapper.element as HTMLElement;
}
function plotGroup(wrapper: VueWrapper): Element {
  return root(wrapper).querySelector('svg > g')!;
}
function clipRect(wrapper: VueWrapper): Element {
  return root(wrapper).querySelector('clipPath rect')!;
}
function drawnText(wrapper: VueWrapper, text: string): Element | undefined {
  return Array.from(root(wrapper).querySelectorAll('svg text')).find(
    node => node.textContent === text,
  );
}
function axis(wrapper: VueWrapper, name: string): Element {
  const found = Array.from(root(wrapper).querySelectorAll('[role="group"]')).find(
    node => node.getAttribute('aria-label') === name,
  );
  if (!found) throw new Error(`no ${name} axis`);
  return found;
}
// The bottom axis sits at the plot's bottom edge: 300 - top 24 - bottom.
function bottomInset(wrapper: VueWrapper): number {
  const transform = axis(wrapper, 'bottom axis').getAttribute('transform') ?? '';
  const plotHeight = Number(/translate\(0,([\d.]+)\)/.exec(transform)?.[1]);
  return 300 - 24 - plotHeight;
}
function labelTexts(wrapper: VueWrapper, name: string): string[][] {
  return Array.from(axis(wrapper, name).querySelectorAll('text'), text =>
    text.querySelectorAll('tspan').length > 0
      ? Array.from(text.querySelectorAll('tspan'), tspan => tspan.textContent ?? '')
      : [text.textContent ?? ''],
  );
}
function hiddenEntries(wrapper: VueWrapper): string[] {
  const svg = root(wrapper).querySelector('svg')!;
  const ids = (svg.getAttribute('aria-describedby') ?? '').split(' ').filter(Boolean);
  return ids.map((entryId: string) => document.getElementById(entryId)?.textContent ?? '');
}

describe('Chart axis titles', () => {
  it('draws each non-empty title and names it in the description', async () => {
    const wrapper = await mountChart({
      bottomAxisTitle: 'Month',
      leftAxisTitle: 'Revenue (USD)',
    });
    await reportWidth(600);
    expect(drawnText(wrapper, 'Month')).toBeDefined();
    expect(drawnText(wrapper, 'Revenue (USD)')).toBeDefined();
    expect(hiddenEntries(wrapper)).toEqual([
      'Bottom axis: Month',
      'Left axis: Revenue (USD)',
    ]);
    wrapper.unmount();
  });

  it('treats an empty title as no title', async () => {
    const untitled = await mountChart({});
    await reportWidth(600);
    const withoutIds = (html: string) => html.replaceAll(/v-\w+/g, 'ID');
    const untitledSvg = withoutIds(root(untitled).querySelector('svg')!.outerHTML);
    untitled.unmount();
    const empty = await mountChart({bottomAxisTitle: '', leftAxisTitle: ''});
    await reportWidth(600);
    expect(withoutIds(root(empty).querySelector('svg')!.outerHTML)).toBe(untitledSvg);
    expect(root(empty).querySelectorAll('span[hidden]')).toHaveLength(0);
    empty.unmount();
  });

  it('adds 24px outside the default base inset of each titled edge', async () => {
    const wrapper = await mountChart({
      bottomAxisTitle: 'Month',
      leftAxisTitle: 'Revenue (USD)',
    });
    await reportWidth(600);
    expect(plotGroup(wrapper).getAttribute('transform')).toBe('translate(72,24)');
    // 600 - 72 - 24 = 504 wide; 300 - 24 - 56 = 220 tall.
    expect(clipRect(wrapper).getAttribute('width')).toBe('504');
    expect(clipRect(wrapper).getAttribute('height')).toBe('220');
    expect(root(wrapper).querySelector('svg')!.getAttribute('height')).toBe('300');
    wrapper.unmount();
  });

  it('adds the allowance outside a caller margin, on the titled edge only', async () => {
    const wrapper = await mountChart({
      leftAxisTitle: 'Revenue (USD)',
      margin: {left: 60, bottom: 40},
    });
    await reportWidth(600);
    expect(plotGroup(wrapper).getAttribute('transform')).toBe('translate(84,24)');
    expect(clipRect(wrapper).getAttribute('height')).toBe(String(300 - 64));
    wrapper.unmount();
  });

  it('keeps the allowance and the entry of a title too long to draw any glyph', async () => {
    // Plot height 50 - 24 - 32 = -6 clamps to 0: no character fits.
    const wrapper = await mountChart({height: 50, leftAxisTitle: 'Revenue (USD)'});
    await reportWidth(600);
    expect(drawnText(wrapper, 'Revenue (USD)')).toBeUndefined();
    expect(root(wrapper).querySelectorAll('svg text')).toHaveLength(0);
    expect(plotGroup(wrapper).getAttribute('transform')).toBe('translate(72,24)');
    expect(hiddenEntries(wrapper)).toEqual(['Left axis: Revenue (USD)']);
    wrapper.unmount();
  });

  it('shrinks the plot to zero, not below, when the allowance fills the chart', async () => {
    const wrapper = await mountChart({height: 60, bottomAxisTitle: 'Month'});
    await reportWidth(600);
    expect(clipRect(wrapper).getAttribute('height')).toBe('0');
    expect(root(wrapper).innerHTML).not.toContain('NaN');
    wrapper.unmount();
  });
});

describe('ChartAxis category label fit (integration)', () => {
  const bottomAxis = () => h(ChartAxis, {position: 'bottom', animated: false});

  it('wraps long labels at their spaces and grows the bottom inset (FR4, FR9)', async () => {
    const wrapper = await mountProducts(1400, {axes: bottomAxis()});
    const labels = labelTexts(wrapper, 'bottom axis');
    expect(labels).toHaveLength(PRODUCTS.length);
    // Slot 1328 / 8 - 8 = 158: "Enterprise Analytics" fits, " Suite" does not.
    expect(labels[0]).toEqual(['Enterprise Analytics', 'Suite']);
    // Two lines: first baseline 18 + 14 + descent 6 = 38 > the base 32.
    expect(bottomInset(wrapper)).toBe(38);
    wrapper.unmount();
  });

  it('keeps one line and the base inset with maxLabelLines 1 (FR7)', async () => {
    const wrapper = await mountProducts(1400, {
      axes: h(ChartAxis, {position: 'bottom', animated: false, maxLabelLines: 1}),
    });
    expect(axis(wrapper, 'bottom axis').querySelectorAll('tspan')).toHaveLength(0);
    expect(bottomInset(wrapper)).toBe(32);
    wrapper.unmount();
  });

  it('turns the labels of a narrow chart toward the bottom left and keeps them all (FR4, FR12)', async () => {
    const wrapper = await mountProducts(390, {axes: bottomAxis()});
    const texts = Array.from(axis(wrapper, 'bottom axis').querySelectorAll('text'));
    expect(texts).toHaveLength(PRODUCTS.length);
    for (const text of texts) {
      expect(text.getAttribute('transform')).toMatch(/^translate\(0,10\) rotate\(-(\d+(\.\d+)?)\)$/);
    }
    // The room the turned labels need stays within a quarter of 300px.
    expect(bottomInset(wrapper)).toBeGreaterThan(32);
    expect(bottomInset(wrapper)).toBeLessThanOrEqual(75);
    wrapper.unmount();
  });

  it('turns a top axis label toward the top left (FR12)', async () => {
    const wrapper = await mountProducts(390, {
      axes: h(ChartAxis, {position: 'top', animated: false}),
    });
    for (const text of Array.from(axis(wrapper, 'top axis').querySelectorAll('text'))) {
      expect(text.getAttribute('transform')).toMatch(/^translate\(0,-10\) rotate\((\d+(\.\d+)?)\)$/);
    }
    wrapper.unmount();
  });

  it('keeps a caller margin above the room as the inset (FR9)', async () => {
    const wrapper = await mountProducts(390, {
      axes: bottomAxis(),
      margin: {bottom: 120},
    });
    expect(bottomInset(wrapper)).toBe(120);
    wrapper.unmount();
  });

  it('adds the title allowance outside the label room (FR9)', async () => {
    const wrapper = await mountProducts(1400, {
      axes: bottomAxis(),
      bottomAxisTitle: 'Product',
    });
    expect(bottomInset(wrapper)).toBe(38 + 24);
    wrapper.unmount();
  });

  it('draws no label outside a chart too short for one line of labels (FR8, FR9)', async () => {
    const wrapper = await mountProducts(1400, {
      axes: bottomAxis(),
      height: 60,
      margin: {top: 0, bottom: 0},
    });
    const drawn = Array.from(axis(wrapper, 'bottom axis').querySelectorAll('text'), t => t.textContent);
    expect(drawn).toEqual([]);
    expect(plotGroup(wrapper).getAttribute('transform')).toBe('translate(48,0)');
    wrapper.unmount();
  });

  it('keeps every label of a dense daily axis on a wide chart once rotated (many-categories parity)', async () => {
    const days = Array.from({length: 60}, (_, i) => ({day: `Day ${i + 1}`, visits: (i * 7) % 23 + 20}));
    const wrapper = mount(Chart as never, ({
      attachTo: document.body,
      props: {
        data: days, xKey: 'day', series: [bar('visits')],
        axes: h(ChartAxis, {position: 'bottom', animated: false}),
      },
    }) as never);
    await flush();
    // The storybook canvas is 1248px wide; rotation keeps every label there.
    await reportWidth(1248);
    const texts = Array.from(axis(wrapper, 'bottom axis').querySelectorAll('text'));
    expect(texts).toHaveLength(60);
    expect(texts[0]!.textContent).toBe('Day 1');
    expect(texts.at(-1)!.textContent).toBe('Day 60');
    for (const text of texts) {
      expect(text.getAttribute('transform')).toMatch(/rotate\(-/);
    }
    (wrapper as VueWrapper).unmount();
  });
});
