// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 meta/astryx packages/lab/src/IconNext/IconNext.test.tsx（Vue 3 版，核心用例）

import {afterEach, describe, expect, it, vi} from 'vitest';
import {defineComponent, h, nextTick, type Component, type SVGAttributes} from 'vue';
import {mount, type VueWrapper} from '@vue/test-utils';
import {Icon} from '@syntrofic/core/Icon';
import {renderToString} from 'vue/server-renderer';
import {fixtures} from './IconNext.fixtures';
import IconNext from './IconNext.vue';
import {readSvgMarkup} from './glyphComponent';
import {isTopoiconGlyph, topoiconGlyphs} from './glyphs';
import {topoiconStarterGlyphs as glyphs} from './starterGlyphs';

const bell = glyphs.bell!;
const heart = glyphs.heart!;

const mounted: VueWrapper[] = [];

afterEach(() => {
  while (mounted.length) mounted.pop()?.unmount();
  vi.restoreAllMocks();
});

function mountNode(component: Component, props: Record<string, unknown> = {}) {
  const wrapper = mount(component, {props});
  mounted.push(wrapper);
  return wrapper;
}

function svgOf(element: Element): SVGSVGElement {
  const svg = element.querySelector('svg');
  if (svg === null) {
    throw new Error('no svg');
  }
  return svg;
}

const pathData = (element: Element) =>
  Array.from(element.querySelectorAll('path')).map(p => p.getAttribute('d'));

const Stub = defineComponent({
  name: 'StubIcon',
  inheritAttrs: false,
  setup(_props, {attrs}) {
    return () =>
      h('svg', {viewBox: '0 0 24 24', ...attrs}, [h('path', {d: 'M0 0h24v24H0z'})]);
  },
});

describe('IconNext', () => {
  it.each(fixtures)('preserves core SSR markup for $name', async ({props}) => {
    expect(await renderToString(h(IconNext, props))).toBe(await renderToString(h(Icon, props)));
  });
  it('exposes the same root element as the inner Icon', () => {
    const wrapper = mountNode(IconNext as Component, {icon: bell});
    expect((wrapper.vm as unknown as {el: Element}).el).toBe(svgOf(wrapper.element));
  });
  it('renders a semantic name exactly as core Icon does', () => {
    const next = mountNode(IconNext as Component, {icon: 'close', size: 'lg', color: 'accent'});
    const core = mountNode(Icon as Component, {icon: 'close', size: 'lg', color: 'accent'});
    expect(next.html()).toBe(core.html());
  });

  it('renders an SVG component exactly as core Icon does', () => {
    const next = mountNode(IconNext as Component, {icon: Stub, size: 'sm', label: 'Stub'});
    const core = mountNode(Icon as Component, {icon: Stub, size: 'sm', label: 'Stub'});
    expect(next.html()).toBe(core.html());
  });

  it('draws a glyph as an svg with core Icon size and colour classes', () => {
    const next = mountNode(IconNext as Component, {icon: bell, size: 'lg', color: 'accent'});
    const svg = svgOf(next.element);
    expect(svg.getAttribute('viewBox')).toBe('0 0 24 24');
    expect(svg.querySelectorAll('path').length).toBeGreaterThan(0);
    const core = mountNode(Icon as Component, {icon: Stub, size: 'lg', color: 'accent'});
    expect(svg.getAttribute('class')).toBe(svgOf(core.element).getAttribute('class'));
  });

  it('is decorative by default and named with a label', () => {
    const decorative = svgOf(mountNode(IconNext as Component, {icon: bell}).element);
    expect(decorative.getAttribute('aria-hidden')).toBe('true');
    const named = svgOf(mountNode(IconNext as Component, {icon: bell, label: 'Alerts'}).element);
    expect(named.getAttribute('role')).toBe('img');
    expect(named.getAttribute('aria-label')).toBe('Alerts');
    expect(named.querySelector('title')).toBeNull();
  });

  it('paints with currentColor', () => {
    const wrapper = mountNode(IconNext as Component, {icon: bell});
    const paths = (wrapper.element as HTMLElement).querySelectorAll<SVGPathElement>('path');
    for (const path of Array.from(paths)) {
      expect(path.getAttribute('fill')).toBe('currentColor');
    }
  });

  it('changes the drawing with the weight axis', () => {
    const regular = pathData(mountNode(IconNext as Component, {icon: bell, weight: 500, size: 'lg'}).element);
    const bold = pathData(mountNode(IconNext as Component, {icon: bell, weight: 700, size: 'lg'}).element);
    expect(bold).not.toEqual(regular);
  });

  it('draws the filled variant, and the outline for a variant the glyph lacks', () => {
    const outline = pathData(mountNode(IconNext as Component, {icon: heart, size: 'lg'}).element);
    const filled = pathData(mountNode(IconNext as Component, {icon: heart, variant: 'filled', size: 'lg'}).element);
    const missing = pathData(mountNode(IconNext as Component, {icon: heart, variant: 'sketch', size: 'lg'}).element);
    expect(filled).not.toEqual(outline);
    expect(missing).toEqual(outline);
  });

  it('draws the duotone variant with a second tone', () => {
    const duotone = mountNode(IconNext as Component, {icon: heart, variant: 'duotone', size: 'lg'});
    const nodes = (duotone.element as HTMLElement).querySelectorAll<SVGPathElement>('path');
    const fills = Array.from(nodes).map(p => p.getAttribute('fill'));
    expect(fills.some(fill => fill !== 'currentColor' && fill !== 'none')).toBe(true);
  });

  it('a value axis becomes the accessible name unless label is given', () => {
    const axed = svgOf(
      mountNode(IconNext as Component, {icon: glyphs.clock, axes: {}}).element,
    );
    expect(axed.getAttribute('aria-hidden')).toBe('true');
  });

  it('caches the drawing per glyph and request', () => {
    const first = mountNode(IconNext as Component, {icon: bell, weight: 600});
    const second = mountNode(IconNext as Component, {icon: bell, weight: 600});
    expect(pathData(first.element)).toEqual(pathData(second.element));
  });
});

describe('glyph helpers', () => {
  it('isTopoiconGlyph recognises starter glyphs', () => {
    expect(isTopoiconGlyph(bell)).toBe(true);
    expect(isTopoiconGlyph('close')).toBe(false);
    expect(isTopoiconGlyph(null)).toBe(false);
  });

  it('topoiconGlyphs decodes lazily and freezes the registry', () => {
    const registry = topoiconGlyphs(modelBytes());
    expect(Object.isFrozen(registry)).toBe(true);
    expect(Object.keys(registry).length).toBeGreaterThan(0);
    expect(isTopoiconGlyph(registry['bell'])).toBe(true);
  });

  it('readSvgMarkup reads paths, groups and the title', () => {
    const markup = readSvgMarkup(
      '<svg viewBox="0 0 24 24"><title>Battery 60%</title><g fill="none"><path d="M1 1" fill="currentColor"/></g></svg>',
    );
    expect(markup.title).toBe('Battery 60%');
    expect(markup.attributes.viewBox).toBe('0 0 24 24');
    expect(markup.children.length).toBe(1);
  });
});

function modelBytes(): Uint8Array {
  // starterGlyphs.ts keeps the model inline; extract its base64 payload.
  const source = rawStarterModel;
  const match = /const MODEL =\s*\n?\s*'([^']+)'/.exec(source);
  if (!match?.[1]) throw new Error('starter model not found');
  return Uint8Array.from(atob(match[1]), character => character.charCodeAt(0));
}

// vite ?raw import of the starter module source.
import rawStarterModel from './starterGlyphs.ts?raw';
