// Copyright (c) Meta Platforms, Inc. and affiliates.

import {describe, expect, it, vi} from 'vitest';
import {
  adaptReorderable,
  attachReorderable,
  createReorderable,
  optionsForReorderable,
  reorderableOptions,
} from './createReorderable';
import {
  REORDER_ENGINE,
  type ReorderableInternals,
} from '../components/List/listReorderContext';

function internalsOf(value: object): ReorderableInternals {
  return value as unknown as ReorderableInternals;
}

describe('createReorderable cross-copy identity', () => {
  it('carries its options and engine directly on the object under the shared realm key', () => {
    const options = {onReorder: vi.fn()};
    const reorderable = createReorderable(options);
    const internals = internalsOf(reorderable);

    expect(REORDER_ENGINE.description).toBe('@astryxdesign/core/list/reorder-engine/v1');
    expect(Object.getOwnPropertySymbols(reorderable)).toContain(REORDER_ENGINE);
    expect(internals.options).toBe(options);
    expect(internals[REORDER_ENGINE]).toBeTypeOf('object');
    expect(optionsForReorderable(reorderable)).toBe(options);
    expect(reorderableOptions(reorderable)).toBe(options);
  });

  it('registers attachments through the carried engine and unregisters them', () => {
    const reorderable = createReorderable({onReorder: vi.fn()});
    const binding = {start: vi.fn(() => true)};
    const detach = attachReorderable(reorderable, binding);

    reorderable.start('alpha');
    expect(binding.start).toHaveBeenCalledTimes(1);
    expect(binding.start).toHaveBeenCalledWith('alpha');

    detach();
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      reorderable.start('beta');
      expect(binding.start).toHaveBeenCalledTimes(1);
    } finally {
      warn.mockRestore();
    }
  });

  it('adaptReorderable copies the carried engine and starts the owner session through startedBy', () => {
    const owner = createReorderable({onReorder: vi.fn()});
    const ownerInternals = internalsOf(owner);
    const adaptedOptions = {onReorder: vi.fn(), isReorderable: () => true};
    const adapted = adaptReorderable(owner, adaptedOptions);
    const adaptedInternals = internalsOf(adapted);

    expect(adaptedInternals[REORDER_ENGINE]).toBe(ownerInternals[REORDER_ENGINE]);
    expect(adaptedInternals.options.onReorder).toBe(adaptedOptions.onReorder);
    expect(adaptedInternals.options.isReorderable).toBe(adaptedOptions.isReorderable);
    expect(adaptedInternals.options.startedBy).toBe(ownerInternals.options);

    const binding = {start: vi.fn(() => true)};
    const detach = attachReorderable(adapted, binding);
    try {
      owner.start('alpha');
      expect(binding.start).toHaveBeenCalledWith('alpha');
      adapted.start('beta');
      expect(binding.start).toHaveBeenCalledWith('beta');
      expect(binding.start).toHaveBeenCalledTimes(2);
    } finally {
      detach();
    }
  });

  it('a second adapter preserves the original owner in startedBy', () => {
    const owner = createReorderable({onReorder: vi.fn(), handle: {placement: 'start', revealBehavior: 'adaptive'}});
    const first = adaptReorderable(owner, {onReorder: vi.fn()});
    const second = adaptReorderable(first, {onReorder: vi.fn()});

    expect(internalsOf(second).options.startedBy).toBe(internalsOf(owner).options);
    expect(reorderableOptions(second).handle).toBe(reorderableOptions(owner).handle);
    const override = adaptReorderable(second, {onReorder: vi.fn(), handle: {placement: 'end'}});
    expect(reorderableOptions(override).handle).toEqual({placement: 'end'});
    expect(reorderableOptions(owner).handle).toEqual({placement: 'start', revealBehavior: 'adaptive'});
  });
});

describe('createReorderable.attach', () => {
  function fixture() {
    const container = document.createElement('div');
    container.innerHTML = '<div>Milk<span tabindex="-1" aria-label="Move" aria-describedby="more"></span></div>' +
      '<div>Tea<button></button></div><div>Water<button disabled></button></div>';
    document.body.append(container);
    const items = () => Array.from(container.children, element => ({
      element: element as HTMLElement, handle: element.firstElementChild as HTMLElement,
      key: element.textContent!,
    }));
    return {container, items, handle: items()[0]!.handle};
  }
  function press(handle: HTMLElement, key: string, altKey = false) {
    return handle.dispatchEvent(new KeyboardEvent('keydown', {key, altKey, bubbles: true, cancelable: true}));
  }

  it('uses the owner start registry, re-reads moved items, and restores the original handle', async () => {
    const {container, items, handle} = fixture();
    const original = container.outerHTML;
    const owner = createReorderable<string>({onReorder: vi.fn()});
    const onReorder = vi.fn(() => container.insertBefore(container.children[1]!, container.children[0]!));
    const attachment = adaptReorderable(owner, {onReorder}).attach(container, {items});
    try {
      expect(handle.tabIndex).toBe(0);
      expect(handle.getAttribute('role')).toBe('button');
      expect(handle.getAttribute('aria-label')).toBe('Reorder Milk');
      expect(items()[2]!.handle.getAttribute('aria-pressed')).toBeNull();
      owner.start('Milk');
      expect(document.activeElement).toBe(handle);
      expect(handle.getAttribute('aria-pressed')).toBe('true');
      expect(press(handle, 'ArrowDown', true)).toBe(true);
      expect(press(handle, 'ArrowDown')).toBe(false);
      await Promise.resolve();
      expect(onReorder).toHaveBeenCalledExactlyOnceWith({key: 'Milk', to: 1});
      expect(items()[1]!.handle).toBe(handle);
      expect(press(handle, 'Escape')).toBe(false);
      expect(handle.getAttribute('aria-pressed')).toBe('false');
      container.insertBefore(container.children[1]!, container.children[0]!);
      attachment.detach();
      attachment.detach();
      await Promise.resolve();
      expect(container.outerHTML).toBe(original);
      expect(press(handle, 'Enter')).toBe(true);
    } finally { attachment.detach(); container.remove(); }
  });

  it('toggles non-buttons, skips fields, and rewires a replaced handle on the next key', async () => {
    const {container, items, handle} = fixture();
    const onReorder = vi.fn();
    const owner = createReorderable({onReorder});
    const attachment = owner.attach(container, {items});
    try {
      expect(press(handle, ' ')).toBe(false);
      expect(handle.getAttribute('aria-pressed')).toBe('true');
      const replacement = document.createElement('span');
      handle.replaceWith(replacement);
      expect(press(replacement, 'ArrowDown')).toBe(false);
      expect(onReorder).toHaveBeenCalledExactlyOnceWith({key: 'Milk', to: 1});
      expect(handle.getAttribute('aria-label')).toBe('Move');
      expect(replacement.getAttribute('aria-pressed')).toBe('true');
      await new Promise(resolve => setTimeout(resolve, 5));
      const field = document.createElement('input');
      replacement.replaceWith(field);
      field.click();
      expect(field.hasAttribute('aria-pressed')).toBe(false);
      expect(press(field, 'ArrowUp')).toBe(true);
    } finally { attachment.detach(); container.remove(); }
  });

  it('routes a programmatic start past a detached DOM container', () => {
    const first = fixture();
    const second = fixture();
    const owner = createReorderable({onReorder: vi.fn()});
    const a = owner.attach(first.container, {items: first.items});
    const b = owner.attach(second.container, {items: second.items});
    second.container.remove();
    try {
      owner.start('Milk');
      expect(first.handle.getAttribute('aria-pressed')).toBe('true');
      expect(second.handle.getAttribute('aria-pressed')).toBe('false');
    } finally { a.detach(); b.detach(); first.container.remove(); }
  });
});
