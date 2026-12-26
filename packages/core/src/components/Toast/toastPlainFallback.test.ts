// Copyright (c) Meta Platforms, Inc. and affiliates.
import {afterEach, describe, expect, it, vi} from 'vitest';
import {defineComponent, h, nextTick, ref} from 'vue';
import {mount} from '@vue/test-utils';
import {__resetLiveRegionsForTest} from '../../composables/useAnnounce';
import {notifyTopLayerEntry, useModalOutlet} from '../Layer/modalOutlet';
import {createToastQueue} from './toastContext';
import {createToastStore} from './toastStore';
import {__resetToastHostForTest, useToast} from './useToast';
import type {ToastEntry} from './Toast.types';

function entry(id: string, options: ToastEntry['options']): ToastEntry {
  return {id, options, createdAt: Date.now()};
}
const strip = () => document.querySelector<HTMLElement>('.astryx-toast__plain-strip');

function failMounts(times: number) {
  const append = document.body.appendChild.bind(document.body);
  return vi.spyOn(document.body, 'appendChild').mockImplementation(<T extends Node>(node: T): T => {
    if (node instanceof HTMLElement && node.hasAttribute('data-astryx-toast-fallback') && times-- > 0) {
      throw new Error('Viewport failed to mount');
    }
    return append(node);
  });
}

afterEach(() => {
  __resetToastHostForTest();
  __resetLiveRegionsForTest();
  document.body.replaceChildren();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('Toast while a viewport is unavailable', () => {
  it('shows the body on a mount failure and recovers in the viewport after a retry', async () => {
    vi.useFakeTimers();
    failMounts(1);
    useToast()({body: h('strong', 'Saved'), endContent: 'Undo', isAutoHide: false});
    await nextTick();
    expect(strip()?.textContent).toBe('Saved');
    expect(strip()?.getAttribute('popover')).toBe('manual');
    expect(strip()?.querySelector('[role]')).toBeNull();
    await vi.advanceTimersByTimeAsync(100);
    const region = document.querySelector('[data-astryx-live-region][role="status"]')!;
    expect(region.textContent).toBe('Saved');
    region.textContent = '';
    await vi.advanceTimersByTimeAsync(1000);
    expect(strip()).toBeNull();
    expect(document.querySelector('.astryx-toast__viewport')?.textContent).toContain('Saved');
    expect(region.textContent).toBe('');
  });

  it('retries after one and four seconds and finally on reconnect', async () => {
    vi.useFakeTimers();
    failMounts(3);
    useToast()({body: 'Waiting', type: 'error'});
    await nextTick();
    await vi.advanceTimersByTimeAsync(5000);
    expect(strip()?.textContent).toBe('Waiting');
    window.dispatchEvent(new Event('online'));
    await nextTick();
    expect(strip()).toBeNull();
    expect(document.querySelector('.astryx-toast__viewport')?.textContent).toContain('Waiting');
  });

  it('handles deduplication, automatic hide, manual dismiss and stale timers', async () => {
    vi.useFakeTimers();
    failMounts(Infinity);
    const toast = useToast();
    const onHide = vi.fn();
    const original = toast({body: 'First', uniqueID: 'one', autoHideDuration: 40, onHide});
    await nextTick();
    toast({body: 'Ignored', uniqueID: 'one', collisionBehavior: 'ignore', onHide});
    expect(strip()?.textContent).toBe('First');
    toast({body: 'Second', uniqueID: 'one', autoHideDuration: 100, onHide});
    const dismiss = toast({body: 'Error', type: 'error', onHide});
    original();
    await nextTick();
    expect(strip()?.textContent).toBe('SecondError');
    await vi.advanceTimersByTimeAsync(50);
    expect(onHide).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(50);
    expect(strip()?.textContent).toBe('Error');
    dismiss();
    dismiss();
    expect(strip()).toBeNull();
    expect(onHide.mock.calls).toEqual([['auto'], ['manual']]);
  });

  it('follows a modal outlet, speaks errors in its assertive channel and keeps the same row', async () => {
    const dialog = ref<HTMLDialogElement | null>(null);
    const host = mount(defineComponent({
      setup() {
        useModalOutlet(dialog, () => true);
        return () => h('dialog', {ref: dialog, open: true});
      },
    }), {attachTo: document.body});
    try {
      const matches = dialog.value!.matches.bind(dialog.value!);
      vi.spyOn(dialog.value!, 'matches').mockImplementation(query => query === ':modal' || matches(query));
      const {context} = createToastQueue();
      context.addToast(entry('a', {type: 'error', body: 'Failed'}));
      await nextTick();
      const activeStrip = strip();
      expect(activeStrip?.parentElement).toBe(dialog.value);
      await vi.waitFor(() => expect(dialog.value?.querySelector('[data-astryx-modal-live-region][aria-live="assertive"]')?.textContent).toBe('Failed'));
      notifyTopLayerEntry();
      dialog.value!.open = false;
      dialog.value!.dispatchEvent(new Event('close'));
      expect(strip()).toBe(activeStrip);
      expect(strip()?.parentElement).toBe(document.body);
      context.removeToast('a', 'manual');
      expect(strip()).toBeNull();
    } finally {
      host.unmount();
    }
  });

  it('hands each queue to its own viewport and cancels its pending timeout', async () => {
    vi.useFakeTimers();
    const a = createToastQueue();
    const b = createToastQueue();
    const onHide = vi.fn();
    a.context.addToast(entry('a', {body: 'A', autoHideDuration: 50, onHide}));
    b.context.addToast(entry('b', {body: 'B', isAutoHide: false}));
    await nextTick();
    const store = createToastStore({getMaxVisible: () => 2});
    a.connect(store.context);
    expect(strip()?.textContent).toBe('B');
    expect(store.toasts.value[0]?.isAnnounced).toBe(true);
    await vi.advanceTimersByTimeAsync(100);
    expect(onHide).not.toHaveBeenCalled();
    b.context.removeToast('b', 'manual');
    expect(strip()).toBeNull();
  });
});
