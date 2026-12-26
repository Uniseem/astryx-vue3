// Copyright (c) Meta Platforms, Inc. and affiliates.
// BaseTypeahead 测试：SSR 输入语义 / bootstrap / 搜索 / 键盘 / aria。

import {describe, expect, it, vi} from 'vitest';
import {createSSRApp, h, type Component} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {flushPromises, mount} from '@vue/test-utils';
import BaseTypeahead from './BaseTypeahead.vue';
import type {SearchableItem, SearchSource} from './Typeahead.types';

const items: SearchableItem[] = [
  {id: 'jane', label: 'Jane Doe'},
  {id: 'sam', label: 'Sam Lee'},
];

function makeSource(): SearchSource {
  return {
    bootstrap: () => items,
    search: (query: string) =>
      items.filter(item => item.label.toLowerCase().includes(query.toLowerCase())),
    cancel: () => {},
  };
}

async function render(props: Record<string, unknown> = {}): Promise<string> {
  const app = createSSRApp({
    render: () => h(BaseTypeahead as Component, {searchSource: makeSource(), ...props}),
  });
  return renderToString(app);
}

function mountBase(props: Record<string, unknown> = {}) {
  return mount(BaseTypeahead as Component, {
    props: {searchSource: makeSource(), hasEntriesOnFocus: true, ...props},
    attachTo: document.body,
  });
}

// 上游 spec：context Layer 常驻挂载（usePopover 不传 lazyMount），关闭后
// listbox 仍在 DOM，靠原生 popover 隐藏（jsdom 无 Popover API，回退容器 display:none）。
function listboxHidden(): boolean {
  const popover = document.querySelector('[role="listbox"]')?.closest<HTMLElement>('[popover]');
  return popover?.style.display === 'none';
}

describe('BaseTypeahead', () => {
  it('SSR renders a bare combobox input', async () => {
    const html = await render();
    expect(html).toContain('role="combobox"');
    expect(html).toContain('aria-autocomplete="list"');
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain('aria-controls=');
    expect(html).toContain('placeholder="Search…"');
    expect(html).toContain('autocomplete="off"');
    expect(html).toContain('<template class="astryx-layer__marker">');
    expect(html).not.toContain('role="listbox"');
  });

  it('forwards unknown attrs to the input (official rest behavior)', async () => {
    const html = await render({label: 'Search', 'data-testid': 'ta'});
    expect(html).toContain('label="Search"');
    expect(html).toContain('data-testid="ta"');
  });

  it('isDisabled renders a natively disabled input', async () => {
    const html = await render({isDisabled: true});
    expect(html).toContain('disabled');
    expect(html).not.toContain('aria-disabled');
  });

  it('isFocusableDisabled renders readonly + aria-disabled', async () => {
    const html = await render({isDisabled: true, isFocusableDisabled: true});
    expect(html).toContain('readonly');
    expect(html).toContain('aria-disabled="true"');
    expect(html).not.toContain(' disabled=""');
  });

  it('honours inputTabIndex and aria wiring', async () => {
    const html = await render({
      inputTabIndex: -1,
      ariaLabelledBy: 'lbl',
      ariaDescribedBy: 'desc',
    });
    expect(html).toContain('tabindex="-1"');
    expect(html).toContain('aria-labelledby="lbl"');
    expect(html).toContain('aria-describedby="desc"');
  });

  it('bootstraps on focus and renders options', async () => {
    const wrapper = mountBase();
    await wrapper.get('input').trigger('focus');
    await flushPromises();
    await wrapper.vm.$nextTick();
    expect(document.querySelectorAll('[role="option"]')).toHaveLength(2);
    wrapper.unmount();
  });

  it('search replaces results and renders group headings', async () => {
    const source: SearchSource = {
      bootstrap: () => [],
      search: () => [
        {id: 'a', label: 'Alpha', auxiliaryData: {group: 'A'}},
        {id: 'b', label: 'Beta', auxiliaryData: {group: 'B'}},
      ],
    };
    const wrapper = mountBase({searchSource: source});
    const input = wrapper.get('input');
    await input.trigger('focus');
    await flushPromises();
    (input.element as HTMLInputElement).value = 'a';
    await input.trigger('input');
    await new Promise(resolve => setTimeout(resolve, 200));
    await flushPromises();
    await wrapper.vm.$nextTick();
    expect(document.querySelectorAll('[role="option"]')).toHaveLength(2);
    expect(document.querySelectorAll('.astryx-base-typeahead__group-heading')).toHaveLength(2);
    wrapper.unmount();
  });

  it('minQueryLength below threshold clears results', async () => {
    const wrapper = mountBase({minQueryLength: 3});
    const input = wrapper.get('input');
    await input.trigger('focus');
    await flushPromises();
    (input.element as HTMLInputElement).value = 'ja';
    await input.trigger('input');
    await new Promise(resolve => setTimeout(resolve, 200));
    await flushPromises();
    await wrapper.vm.$nextTick();
    expect(document.querySelectorAll('[role="option"]')).toHaveLength(0);
    wrapper.unmount();
  });

  it('Enter selects the highlighted option', async () => {
    const wrapper = mountBase();
    const input = wrapper.get('input');
    await input.trigger('focus');
    await flushPromises();
    await wrapper.vm.$nextTick();
    await input.trigger('keydown', {key: 'ArrowDown'});
    await input.trigger('keydown', {key: 'Enter'});
    expect(wrapper.emitted('change')?.[0]).toEqual([{id: 'sam', label: 'Sam Lee'}]);
    wrapper.unmount();
  });

  it('keeps string output for a caller that passes a string value', async () => {
    const wrapper = mountBase({value: ''});
    const input = wrapper.get('input');
    await input.trigger('focus');
    await flushPromises();
    await wrapper.vm.$nextTick();
    await input.trigger('keydown', {key: 'ArrowDown'});
    await input.trigger('keydown', {key: 'Enter'});
    expect(wrapper.emitted('change')?.[0]).toEqual(['sam']);
    wrapper.unmount();
  });

  it('onChange / onChangeQuery / onOpenChange props fire', async () => {
    const onChange = vi.fn();
    const onChangeQuery = vi.fn();
    const onOpenChange = vi.fn();
    const wrapper = mountBase({onChange, onChangeQuery, onOpenChange});
    const input = wrapper.get('input');
    await input.trigger('focus');
    await flushPromises();
    expect(onOpenChange).toHaveBeenCalledWith(true);
    (input.element as HTMLInputElement).value = 'j';
    await input.trigger('input');
    expect(onChangeQuery).toHaveBeenCalledWith('j');
    // 上游 ee597f6d 语义：debounce 未到时旧行已陈旧，Enter 不再选中——
    // 必须先等防抖与搜索完成，让当前查询的行就位。
    await new Promise(resolve => setTimeout(resolve, 200));
    await flushPromises();
    await wrapper.vm.$nextTick();
    await input.trigger('keydown', {key: 'ArrowDown'});
    await input.trigger('keydown', {key: 'Enter'});
    // 'j' 的搜索完成后只剩 Jane——旧断言依赖的是修复前「陈旧行可选」的行为。
    expect(onChange).toHaveBeenCalledWith({id: 'jane', label: 'Jane Doe'});
    wrapper.unmount();
  });

  it('exposes focus/blur/open/close', async () => {
    const wrapper = mountBase();
    const exposed = wrapper.vm as unknown as {
      open: () => void;
      close: () => void;
      focus: () => void;
    };
    exposed.open();
    await wrapper.vm.$nextTick();
    expect(document.querySelector('[role="listbox"]')).not.toBeNull();
    exposed.close();
    await wrapper.vm.$nextTick();
    expect(document.querySelector('[role="listbox"]')).not.toBeNull();
    expect(listboxHidden()).toBe(true);
    exposed.focus();
    wrapper.unmount();
  });

  it('isDisabled blocks searching and opening', async () => {
    const wrapper = mountBase({isDisabled: true});
    const input = wrapper.get('input');
    await input.trigger('focus');
    await flushPromises();
    expect(document.querySelector('[role="listbox"]')).not.toBeNull();
    expect(listboxHidden()).toBe(true);
    wrapper.unmount();
  });
});

describe('BaseTypeahead pointer focus', () => {
  it.each(['pointerup', 'pointercancel'])('waits for the matching %s before showing a result list', async end => {
    const wrapper = mountBase({label: 'Contacts', 'aria-label': 'Native name'});
    try {
      const input = wrapper.get('input');
      expect(input.attributes('aria-label')).toBe('Contacts');
      await input.trigger('pointerdown', {pointerId: 3});
      input.element.focus();
      await flushPromises();
      expect(input.attributes('aria-expanded')).toBe('false');
      await input.trigger('pointerup', {pointerId: 4});
      await new Promise(requestAnimationFrame);
      expect(input.attributes('aria-expanded')).toBe('false');
      await input.trigger(end, {pointerId: 3});
      await new Promise(requestAnimationFrame);
      expect(input.attributes('aria-expanded')).toBe(String(end === 'pointerup'));
    } finally {
      wrapper.unmount();
    }
  });
});
