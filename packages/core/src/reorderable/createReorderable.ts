// Copyright (c) Meta Platforms, Inc. and affiliates.
import {toRaw} from 'vue';
import {attachReorderable as attachElements} from './attachReorderable';
import {
  REORDER_ENGINE,
  type ListReorderBinding,
  type ListReorderOptions,
  type ReorderableInternals,
} from '../components/List/listReorderContext';
import {listReorderEngine} from '../components/List/useListReorder';

export type ReorderKey = string | number;

export interface ReorderMove<TKey extends ReorderKey = ReorderKey, TTo = number> {
  readonly key: TKey;
  readonly to: TTo;
}

/** Astryx 0.7.23. Adaptive grips reveal on hover or focus on fine pointers. */
export interface ReorderHandleOptions {
  readonly placement?: 'start' | 'end';
  readonly revealBehavior?: 'always' | 'adaptive';
}

export interface ReorderableOptions<TKey extends ReorderKey = ReorderKey, TTo = number> {
  onReorder: (move: ReorderMove<TKey, TTo>) => void;
  isReorderable?: (key: TKey) => boolean;
  handle?: ReorderHandleOptions;
}

declare const reorderableBrand: unique symbol;

export interface Reorderable<TKey extends ReorderKey = ReorderKey, TTo = number> {
  readonly [reorderableBrand]: {readonly key: TKey; readonly to: TTo};
  /** Enter the latest attached collection's keyboard reorder mode. */
  start(key: TKey): void;
  /**
   * Makes the items of `container`, plain elements the app renders, reorder
   * without a collection component. `items()` returns each item's key,
   * element and handle, in order; it is read again after each move. As of the
   * latest `items()` read, while `container` is not inside a shadow root, the
   * handle of each item with a key that `isReorderable` accepts, unless it is
   * disabled, marked `aria-disabled`, a field that takes typing (a text input, a text area, or editable content), or outside its item or `container`, becomes a reorder
   * mode toggle in the Tab order, named for its item. A move commits when `items()` reports the new order by
   * the end of the task that ran `onReorder`; otherwise it is refused and
   * announced. `start` reaches attached items whose handle is wired. A
   * container inside a shadow root is not supported: it warns in development
   * and its handles stay unwired while it is there. The document body is not
   * supported as a container either: the call warns and does nothing. Returns `detach`, which removes everything
   * `attach` added, except the page's shared live regions, which other components announce through too, and a dialog live region that another component's message is in or waiting for.
   */
  attach(
    container: HTMLElement,
    options: {
      /** The container's items, in order: each one's key, element and handle. */
      items: () => ReadonlyArray<{
        readonly key: TKey;
        readonly element: HTMLElement;
        readonly handle: HTMLElement;
      }>;
    },
  ): {
    /**
     * Ends any reorder mode and removes everything `attach` added, except
     * the page's shared live regions, which other components announce through
     * too, and a dialog live region that another component's message is in or
     * waiting for.
     */
    detach(): void;
  };
}

function reorderableInternals(handle: object): ReorderableInternals | undefined {
  const internals = toRaw(handle) as unknown as ReorderableInternals | undefined;
  return internals?.options != null && internals?.[REORDER_ENGINE] != null ? internals : undefined;
}

/**
 * Create the handle carried by a collection's reorderable prop.
 *
 * 与官方一致，options 与 reorder engine 直接携带在返回对象上（而不是放在本模块
 * 的 WeakMap 里）。engine 位于共享注册键 `REORDER_ENGINE` 下：即使对象由 Core 的
 * 一个副本创建、集合由另一个副本消费，集合仍通过对象携带的那本 engine 登记会话。
 */
export function createReorderable<TKey extends ReorderKey = ReorderKey, TTo = number>(
  options: ReorderableOptions<TKey, TTo>,
): Reorderable<TKey, TTo> {
  const internals: ReorderableInternals = {
    options: options as unknown as ListReorderOptions,
    [REORDER_ENGINE]: listReorderEngine,
    start: key => listReorderEngine.start(internals.options, key),
    attach: (container, config) => attachElements(internals, container, config),
  };
  return internals as unknown as Reorderable<TKey, TTo>;
}

/** Attach a mounted collection to the registry carried by `reorderable`'s engine. */
export function attachReorderable(reorderable: Reorderable, binding: ListReorderBinding): () => void {
  const internals = reorderableInternals(reorderable);
  if (!internals) return () => {};
  return internals[REORDER_ENGINE]!.attach(internals.options, binding);
}

export function optionsForReorderable(reorderable: Reorderable | undefined): ReorderableOptions | undefined {
  if (reorderable == null) return undefined;
  return reorderableInternals(reorderable)?.options as ReorderableOptions | undefined;
}

export function reorderableOptions<TKey extends ReorderKey, TTo>(
  reorderable: Reorderable<TKey, TTo>,
): ReorderableOptions<TKey, TTo> {
  return reorderableInternals(reorderable)!.options as unknown as ReorderableOptions<TKey, TTo>;
}

/**
 * An object that reorders with `reorderable`'s engine but `options`' moves and
 * `isReorderable`. The owner's `start(key)` still finds the adapted collection:
 * adapted options point back at the owner through `startedBy`, and the adapted
 * object's own `start` is the owner's.
 */
export function adaptReorderable<TKey extends ReorderKey, TTo>(
  reorderable: Reorderable<TKey, TTo>,
  options: ReorderableOptions<TKey, TTo>,
): Reorderable<TKey, TTo> {
  const source = reorderableInternals(reorderable)!;
  const adapted: ReorderableInternals = {
    options: {
      ...(options as unknown as ListReorderOptions),
      handle: options.handle ?? source.options.handle,
      startedBy: source.options.startedBy ?? source.options,
    },
    [REORDER_ENGINE]: source[REORDER_ENGINE]!,
    start: key => source.start(key),
    attach: (container, config) => attachElements(adapted, container, config),
  };
  return adapted as unknown as Reorderable<TKey, TTo>;
}
