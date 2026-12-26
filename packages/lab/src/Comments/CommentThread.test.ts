// Copyright (c) Meta Platforms, Inc. and affiliates.
// CommentThread 线程表面（ThreadSurface）结构回归：对照上游
// packages/lab/src/Comments/CommentThread.test.tsx 的 thread 相关用例。

import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {nextTick, type Component} from 'vue';
import {mount, type VueWrapper} from '@vue/test-utils';
import CommentThread from './CommentThread.vue';
import type {CommentThreadData, CommentUser} from './types';

const mounted: VueWrapper[] = [];

class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}

beforeEach(() => {
  vi.stubGlobal('ResizeObserver', ResizeObserverStub);
  Element.prototype.scrollIntoView = () => {};
});

afterEach(() => {
  while (mounted.length) mounted.pop()?.unmount();
  document.body.innerHTML = '';
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

async function settle() {
  await nextTick();
  await nextTick();
  await new Promise<void>(resolve => setTimeout(resolve, 0));
  await nextTick();
}

const VIEWER: CommentUser = {id: 'avery', name: 'Avery Kim'};
const OTHER: CommentUser = {id: 'maya', name: 'Maya Chen'};

const THREAD: CommentThreadData = {
  id: 'margin',
  author: OTHER,
  body: 'Should this say three days?',
  createdAt: '2026-09-30T19:00:00Z',
  anchor: {quote: 'The final cohort completes rollout in two days.'},
  replies: [
    {
      id: 'margin-reply',
      author: VIEWER,
      body: 'Good catch, updating it.',
      createdAt: '2026-09-30T19:20:00Z',
    },
  ],
};

function mountThread(props: Record<string, unknown> = {}) {
  const wrapper = mount(CommentThread as Component, {
    attachTo: document.body,
    props: {comment: THREAD, ...props},
  });
  mounted.push(wrapper as VueWrapper);
  return wrapper;
}

/** The visually hidden toggle that names and presses the thread. */
function toggle(): HTMLButtonElement {
  const node = document.querySelector<HTMLButtonElement>(
    '.astryx-comment-thread button[aria-pressed]',
  );
  if (!node) throw new Error('thread toggle not found');
  return node;
}

function surface(): HTMLElement {
  const node = document.querySelector<HTMLElement>('[data-thread-surface]');
  if (!node) throw new Error('thread surface not found');
  return node;
}

/** A click with `detail: 1` is a pointer activation; `detail: 0` a keyboard one. */
async function click(node: HTMLElement, detail = 1) {
  node.dispatchEvent(new MouseEvent('click', {bubbles: true, cancelable: true, detail}));
  await settle();
}

describe('CommentThread thread surface（上游 CommentThread.test.tsx 回归）', () => {
  it('以 section 表面渲染折叠的线程：引用、View reply 披露、data 属性齐', async () => {
    mountThread({container: 'card'});
    await settle();
    const root = surface();
    expect(root.getAttribute('data-thread-surface')).toBe('section');
    expect(root.getAttribute('data-thread-id')).toBe('margin');
    expect(root.getAttribute('data-selected')).toBe('false');
    expect(root.className).toContain('astryx-comment-thread');
    expect(document.body.textContent).toContain(
      'The final cohort completes rollout in two days.',
    );
    expect(document.body.textContent).toContain('View 1 reply');
    expect(document.body.textContent).not.toContain('Good catch, updating it.');
    // 隐藏控件：空按钮，aria-label 承载名称，aria-pressed 承载开合态。
    const control = toggle();
    expect(control.getAttribute('aria-label')).toBe('Thread by Maya Chen');
    expect(control.getAttribute('aria-pressed')).toBe('false');
    expect(control.textContent?.trim()).toBe('');
    expect(control.type).toBe('button');
  });

  it('按下隐藏开合控件即打开：展示回复与回复编辑器，回传 onSelectedChange(true)', async () => {
    const selected: boolean[] = [];
    mountThread({
      currentUser: VIEWER,
      onSubmit: vi.fn(),
      onSelectedChange: (open: boolean) => selected.push(open),
    });
    await settle();
    await click(toggle());
    expect(selected).toEqual([true]);
    expect(document.body.textContent).toContain('Good catch, updating it.');
    expect(surface().getAttribute('data-selected')).toBe('true');
    expect(toggle().getAttribute('aria-pressed')).toBe('true');
    // 指针激活打开回复编辑器（上游 pointer → focusThreadReply）。
    expect(document.querySelector('.astryx-comment-composer')).not.toBeNull();
  });

  it('回复编辑器空白处的点击留在编辑器内，不收合线程（上游 composer stopPropagation）', async () => {
    const selected: boolean[] = [];
    mountThread({
      currentUser: VIEWER,
      onSubmit: vi.fn(),
      onSelectedChange: (open: boolean) => selected.push(open),
    });
    await settle();
    await click(toggle());
    expect(selected).toEqual([true]);
    const composer = document.querySelector<HTMLElement>('.astryx-comment-composer');
    expect(composer).not.toBeNull();
    await click(composer!);
    expect(selected).not.toContain(false);
    expect(document.querySelector('.astryx-comment-composer')).not.toBeNull();
  });

  it('宿主受控 isSelected 打开线程：展示回复但不开编辑器、不移焦点', async () => {
    mountThread({currentUser: VIEWER, onSubmit: vi.fn(), isSelected: true});
    await settle();
    expect(document.body.textContent).toContain('Good catch, updating it.');
    expect(document.querySelector('.astryx-comment-composer')).toBeNull();
    expect(document.activeElement).toBe(document.body);
  });

  it('表面非交互区域的点击开合线程；嵌套控件（Reply）的点击不触发开合', async () => {
    const selected: boolean[] = [];
    mountThread({
      currentUser: VIEWER,
      onSubmit: vi.fn(),
      onSelectedChange: (open: boolean) => selected.push(open),
    });
    await settle();
    // 线程表面正文（非交互元素）上的点击属于表面：开合一次。
    const body = document.querySelector<HTMLElement>('.astryx-comment-row__body');
    expect(body).not.toBeNull();
    await click(body!);
    expect(selected).toEqual([true]);
    // 再点同一非交互区域收合。
    await click(body!);
    expect(selected).toEqual([true, false]);
    // 嵌套控件上的点击不属于表面（上游 hasInteractiveAncestor 规则）：
    // Reply 按钮自身打开回复（经由线程的 reply 路径），但不会额外交合一次。
    const replyButton = Array.from(document.querySelectorAll<HTMLButtonElement>('button'))
      .find(button => button.getAttribute('aria-label') === 'Reply');
    expect(replyButton).toBeTruthy();
    await click(replyButton!);
    expect(selected).toEqual([true, false, true]);
  });

  it('键盘激活开合控件：detail 0 的点击不移焦点，焦点留在控件上', async () => {
    const selected: boolean[] = [];
    mountThread({
      currentUser: VIEWER,
      onSubmit: vi.fn(),
      onSelectedChange: (open: boolean) => selected.push(open),
    });
    await settle();
    const control = toggle();
    control.focus();
    expect(document.activeElement).toBe(control);
    // 键盘/辅助技术的 click 不携带点击次数（detail 0）。
    await click(control, 0);
    expect(selected).toEqual([true]);
    expect(document.querySelector('.astryx-comment-composer')).not.toBeNull();
    expect(document.activeElement).toBe(toggle());
    await click(toggle(), 0);
    expect(selected).toEqual([true, false]);
    expect(document.activeElement).toBe(toggle());
  });

  it('控件聚焦时表面绘制焦点环，blur 后消失', async () => {
    mountThread({currentUser: VIEWER, onSubmit: vi.fn(), isSelected: true});
    await settle();
    const control = toggle();
    expect(surface().className).not.toContain('astryx-comment-thread--control-focus');
    control.focus();
    await settle();
    expect(surface().className).toContain('astryx-comment-thread--control-focus');
    control.blur();
    await settle();
    expect(surface().className).not.toContain('astryx-comment-thread--control-focus');
  });

  it('聚焦的控件随 isSubmitting 卸载：焦点环清除，重挂后不再显示', async () => {
    const wrapper = mountThread({
      currentUser: VIEWER,
      onSubmit: vi.fn(),
      isSelected: true,
      isSubmitting: false,
    });
    await settle();
    const control = toggle();
    control.focus();
    await settle();
    expect(surface().className).toContain('astryx-comment-thread--control-focus');
    await wrapper.setProps({isSubmitting: true});
    await settle();
    // 提交中不可选：控件整体卸载（上游 canSelectThread → control null）。
    expect(document.querySelector('.astryx-comment-thread button[aria-pressed]')).toBeNull();
    expect(surface().className).not.toContain('astryx-comment-thread--control-focus');
    await wrapper.setProps({isSubmitting: false});
    await settle();
    // 重挂的控件不再有焦点：卸载已清除焦点态，环不能残留。
    expect(document.activeElement).not.toBe(toggle());
    expect(surface().className).not.toContain('astryx-comment-thread--control-focus');
  });

  it('编辑中不可选：隐藏控件卸载，表面点击不收合', async () => {
    const selected: boolean[] = [];
    mountThread({
      comment: {...THREAD, canEdit: true},
      currentUser: VIEWER,
      onSubmit: vi.fn(),
      onSaveEdit: vi.fn(),
      isSelected: true,
      onSelectedChange: (open: boolean) => selected.push(open),
    });
    await settle();
    const menuTrigger = Array.from(document.querySelectorAll<HTMLElement>('button'))
      .find(button => button.getAttribute('aria-label') === "Actions for Maya Chen's comment");
    expect(menuTrigger).toBeTruthy();
    await click(menuTrigger!);
    const edit = Array.from(document.querySelectorAll<HTMLElement>('[role="menuitem"], button'))
      .find(node => node.textContent?.trim() === 'Edit');
    expect(edit).toBeTruthy();
    await click(edit!);
    expect(document.querySelector('.astryx-comment-thread button[aria-pressed]')).toBeNull();
    // start() 打开编辑器时自身会 select(true)；基线之后不能再有任何开合事件。
    const baseline = selected.length;
    const body = document.querySelector<HTMLElement>('.astryx-comment-row__body');
    if (body) await click(body);
    expect(selected.length).toBe(baseline);
  });
});
