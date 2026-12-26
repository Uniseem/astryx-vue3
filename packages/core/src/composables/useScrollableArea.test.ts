// Copyright (c) Meta Platforms, Inc. and affiliates.
import {mount} from '@vue/test-utils';
import {afterEach, describe, expect, it, vi} from 'vitest';
import {defineComponent, h, nextTick} from 'vue';
import {useScrollableArea} from './useScrollableArea';

/** 15px vertical and 10px horizontal gutter with asymmetric borders. */
function mountViewport(direction: string, offsetWidth = 121, scrollWidth = 150) {
  const viewport = document.createElement('div');
  const content = document.createElement('div');
  viewport.append(content);
  document.body.append(viewport);
  viewport.style.cssText = 'border: solid; border-width: 3px 4px 1px 2px; overflow-x: auto';
  viewport.style.direction = direction;
  Object.defineProperties(viewport, {
    clientWidth: {value: 100}, clientHeight: {value: 64}, scrollHeight: {value: 100},
    offsetHeight: {value: 78}, offsetWidth: {value: offsetWidth}, scrollWidth: {value: scrollWidth},
  });
  const wrapper = mount(defineComponent({
    setup() {
      const area = useScrollableArea({axis: 'both', keyboardAccess: {owner: 'viewport', label: 'Viewport'}});
      area.viewportRef.value = viewport;
      area.contentRef.value = content;
      return () => h('div');
    },
  }));
  return {wrapper, viewport, style: viewport.style};
}

afterEach(() => vi.restoreAllMocks());

describe('useScrollableArea scrollbar sizes', () => {
  it.each([['ltr', '19px'], ['rtl', '17px']])('protects the scrollbar and its outer border in %s', async (dir, expected) => {
    const {wrapper, viewport, style} = mountViewport(dir!);
    try {
      await nextTick();
      expect(style.getPropertyValue('--_scroll-bar-x')).toBe(expected);
      expect(style.getPropertyValue('--_scroll-bar-y')).toBe('11px');
    } finally { wrapper.unmount(); viewport.remove(); }
    expect(style.getPropertyValue('--_scroll-bar-x')).toBe('');
    expect(style.getPropertyValue('--_scroll-bar-y')).toBe('');
    expect(style.direction).toBe(dir);
  });

  it('treats an overlay bar and a fitting horizontal axis as zero, without rewriting unchanged values', async () => {
    const {wrapper, viewport, style} = mountViewport('ltr', 106, 100);
    try {
      await nextTick();
      expect(style.getPropertyValue('--_scroll-bar-x')).toBe('0px');
      expect(style.getPropertyValue('--_scroll-bar-y')).toBe('0px');
      const write = vi.spyOn(style, 'setProperty');
      window.dispatchEvent(new Event('resize'));
      await new Promise(resolve => setTimeout(resolve, 35));
      expect(write.mock.calls.some(([key]) => key.startsWith('--_scroll-bar-'))).toBe(false);
    } finally { wrapper.unmount(); viewport.remove(); }
  });
});
