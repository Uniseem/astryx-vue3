// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自上游 c753a1b4 BaseTypeahead.incremental.test.tsx 中 ee597f6d
// 「ignore selection from stale results」新增的用例。

/**
 * @file BaseTypeahead.incremental.test.ts
 * @input BaseTypeahead + 测试可控 settle 时机的 pending source
 * @output 增量结果 + 陈旧行选择防护（spec:AST-092 / 上游 ee597f6d）验证
 * @position BaseTypeahead 的异步行为验证。
 *
 * 与上游的差异（已登记）：
 * - 「does not select an old row while the new answer waits to render」未移植：
 *   该用例依赖 React startTransition/Suspense 的渲染时序（已提交的状态更新
 *   在 DOM 上滞后）；Vue 状态与 DOM 同步提交，真实用户事件在宏任务边界到达，
 *   不可能看到滞后 DOM，该时序窗口不存在。
 * - jsdom 不实现 mousedown 的焦点激活，「行在按下时获得焦点」由测试显式
 *   `option.focus()` 模拟浏览器行为（上游由 user-event 模拟）。
 */

import {afterEach, describe, expect, it, vi} from 'vitest';
import {nextTick, type Component} from 'vue';
import {flushPromises, mount, type VueWrapper} from '@vue/test-utils';
import BaseTypeahead from './BaseTypeahead.vue';
import type {SearchContext, SearchSource, SearchableItem} from './Typeahead.types';

const benOrtiz = {id: 'u2', label: 'Ben Ortiz'};
const beaLin = {id: 'u1', label: 'Bea Lin'};

interface PendingSearch {
  query: string;
  context: SearchContext<SearchableItem> | undefined;
  resolve: (items: SearchableItem[]) => void;
  reject: (error: unknown) => void;
}

/**
 * 上游同名 helper：每个 search 都保持 pending，直到测试 settle 它。
 * 给出 local matches 时先通过 `update` 展示（模拟有缓存的 source）。
 */
function createPendingSource(local: Record<string, SearchableItem[]> = {}) {
  const searches: PendingSearch[] = [];
  const source: SearchSource<SearchableItem> = {
    bootstrap: () => [],
    search(query, context) {
      const localMatches = local[query];
      if (localMatches) {
        context?.update(localMatches);
      }
      return new Promise<SearchableItem[]>((resolve, reject) => {
        searches.push({query, context, resolve, reject});
      });
    },
  };
  const latest = () => searches[searches.length - 1] as PendingSearch;
  return {source, searches, latest};
}

let wrapper: VueWrapper | null = null;

function mountTypeahead(props: Record<string, unknown>): VueWrapper {
  wrapper = mount(BaseTypeahead as Component, {
    props: {
      'aria-label': 'Assign to',
      value: null,
      debounceMs: 0,
      ...props,
    },
    attachTo: document.body,
  });
  return wrapper;
}

afterEach(() => {
  wrapper?.unmount();
  wrapper = null;
  document.body.innerHTML = '';
});

function input(): HTMLInputElement {
  return document.querySelector('input[role="combobox"]') as HTMLInputElement;
}

function optionLabels(): Array<string | null> {
  return [...document.querySelectorAll('[role="option"]')].map(option => option.textContent);
}

function findOption(name: string): HTMLElement | null {
  return ([...document.querySelectorAll('[role="option"]')] as HTMLElement[])
    .find(option => option.textContent === name) ?? null;
}

async function type(value: string): Promise<void> {
  input().value = value;
  input().dispatchEvent(new Event('input', {bubbles: true}));
  await flushPromises();
  await nextTick();
}

async function settle(search: PendingSearch, items: SearchableItem[]): Promise<void> {
  search.resolve(items);
  await flushPromises();
  await nextTick();
}

describe('BaseTypeahead stale rows (upstream ee597f6d)', () => {
  it('ignores a click on held rows until the current query shows its own rows', async () => {
    const onChange = vi.fn();
    const onChangeQuery = vi.fn();
    const onOpenChange = vi.fn();
    const cancel = vi.fn();
    const {source, latest} = createPendingSource({be: [beaLin], ben: []});
    mountTypeahead({
      searchSource: {...source, cancel},
      onChange,
      onChangeQuery,
      onOpenChange,
    });
    input().focus();
    await flushPromises();
    await type('be');
    await settle(latest(), [beaLin]);
    expect(optionLabels()).toEqual(['Bea Lin']);

    await type('ben');
    const current = latest();
    cancel.mockClear();
    onOpenChange.mockClear();

    // 行还回答 'be'，输入已是 'ben'：点击被忽略，且不取消进行中的搜索。
    findOption('Bea Lin')?.dispatchEvent(new MouseEvent('click', {bubbles: true}));
    await flushPromises();
    expect(onChange).not.toHaveBeenCalled();
    expect(onChangeQuery.mock.calls).toEqual([['be'], ['ben']]);
    expect(onOpenChange).not.toHaveBeenCalled();
    expect(cancel).not.toHaveBeenCalled();
    expect(input().value).toBe('ben');
    expect(document.activeElement).toBe(input());
    expect(input().getAttribute('aria-expanded')).toBe('true');
    expect(input().getAttribute('aria-busy')).toBe('true');
    expect(optionLabels()).toEqual(['Bea Lin']);

    // 当前查询的行就位后可正常选择。
    current.context?.update([benOrtiz]);
    await flushPromises();
    await nextTick();
    expect(optionLabels()).toEqual(['Ben Ortiz']);
    findOption('Ben Ortiz')?.dispatchEvent(new MouseEvent('click', {bubbles: true}));
    await flushPromises();
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith(benOrtiz);
    expect(input().value).toBe('');
    expect(document.activeElement).toBe(input());
    expect(input().getAttribute('aria-expanded')).toBe('false');
  });

  it.each([
    ['typed search', false],
    ['focus bootstrap', true],
  ] as const)(
    'keeps visible %s rows selectable when the caller recreates the source',
    async (mode, entriesOnFocus) => {
      const onChange = vi.fn();
      const source: SearchSource<SearchableItem> = {
        search: () => [benOrtiz],
        bootstrap: () => [benOrtiz],
      };
      // 每次渲染都重建 source 对象（上游 rerender(field()) 语义）。
      const field = () => ({searchSource: {...source}, hasEntriesOnFocus: entriesOnFocus});
      const w = mountTypeahead({...field(), onChange});
      input().focus();
      await flushPromises();
      if (mode === 'typed search') {
        await type('ben');
      }
      await flushPromises();
      await nextTick();
      const option = findOption('Ben Ortiz');
      expect(option).not.toBeNull();

      await w.setProps(field());
      await nextTick();
      option!.dispatchEvent(new MouseEvent('click', {bubbles: true}));
      await flushPromises();
      expect(onChange).toHaveBeenCalledTimes(1);
      expect(onChange).toHaveBeenCalledWith(benOrtiz);
      expect(document.activeElement).toBe(input());
      expect(input().getAttribute('aria-expanded')).toBe('false');
    },
  );

  it.each(['option', 'another control'] as const)(
    'rejects a row that becomes stale while pressed, with focus on %s',
    async focus => {
      const onChange = vi.fn();
      const onChangeQuery = vi.fn();
      const {source, latest} = createPendingSource({be: [beaLin]});
      const w = mount(
        {
          components: {BaseTypeahead},
          template: `
            <div>
              <BaseTypeahead
                aria-label="Assign to"
                :search-source="source"
                :value="null"
                :debounce-ms="0"
                @change="onChange"
                @change-query="onChangeQuery" />
              <button type="button">Next field</button>
            </div>`,
          data() {
            return {source};
          },
          methods: {
            onChange,
            onChangeQuery,
          },
        },
        {attachTo: document.body},
      );
      wrapper = w;
      const other = [...document.querySelectorAll('button')].find(
        button => button.textContent === 'Next field',
      ) as HTMLButtonElement;
      input().focus();
      await flushPromises();
      await type('be');
      await settle(latest(), [beaLin]);
      const option = findOption('Bea Lin');
      expect(option).not.toBeNull();

      // 按下：行当前有效，mousedown 不阻止夺焦（jsdom 不实现焦点激活，
      // 显式 focus 模拟浏览器「按下获得焦点」）。
      option!.dispatchEvent(new MouseEvent('mousedown', {bubbles: true, cancelable: true}));
      option!.focus();
      expect(document.activeElement).toBe(option);
      // 按下期间继续输入，行变陈旧。
      await type('ben');
      expect(document.activeElement).toBe(option);
      // 让输入框的 blur 定时器在焦点仍在行上时落定（焦点在层内不关闭
      // 菜单）；否则它可能在焦点移走后触发，误关菜单造成时序抖动。
      await new Promise(resolve => setTimeout(resolve, 0));
      if (focus === 'another control') {
        other.focus();
      }
      option!.dispatchEvent(new MouseEvent('mouseup', {bubbles: true, cancelable: true}));
      option!.dispatchEvent(new MouseEvent('click', {bubbles: true}));
      await flushPromises();

      expect(onChange).not.toHaveBeenCalled();
      expect(onChangeQuery.mock.calls).toEqual([['be'], ['ben']]);
      expect(input().value).toBe('ben');
      expect(input().getAttribute('aria-expanded')).toBe('true');
      // 焦点在行上时忽略点击把焦点交还输入框；焦点已移走时不动焦点。
      expect(document.activeElement).toBe(focus === 'option' ? input() : other);
    },
  );
});
