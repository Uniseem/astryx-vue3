// Copyright (c) Meta Platforms, Inc. and affiliates.
// 0.7.36 · 触控带由 CSS 计算，按下时不读布局，点击时再将误触交给相邻控件。
import {subscribeInput} from '../utils/inputStream';
import {isElement, isHTMLElement} from './nodeType';
import {containsAlongFlatTree} from './flatTree';
import {isCoarsePointer} from './mediaQuery';
import {
  getCurrentScope,
  onScopeDispose,
  shallowRef,
  toValue,
  watchEffect,
  type ComponentPublicInstance,
  type MaybeRefOrGetter,
  type ObjectDirective,
} from 'vue';
import {
  distanceTo,
  INTERACTIVE_SELECTOR,
  watchHitArea,
  writeHitInsets,
  type WatchHitAreaOptions,
} from './hitArea';

/** How a host's band relates to its content. */
export interface TouchHitAreaOptions {
  /**
   * Whether a press that lands on a descendant is the element's, whatever lies
   * under the finger: on for a host that draws the band on itself, such as a
   * list row with a swipe panel; off for a host whose band is on a descendant,
   * such as Button's content wrapper or Switch's grown input.
   * @default true
   */
  readonly ownsDescendantTouches?: boolean;
}

const NO_OPTIONS: TouchHitAreaOptions = {};

/** For a host whose band is on a descendant. */
export const BAND_ON_DESCENDANT: TouchHitAreaOptions = {
  ownsDescendantTouches: false,
};

/** Whether `candidate` is the host, part of it, or its own label. */
function isOwn(host: Element, candidate: Element): boolean {
  if (
    containsAlongFlatTree(candidate, host) ||
    containsAlongFlatTree(host, candidate)
  ) {
    return true;
  }
  const control = (candidate as HTMLLabelElement).control;
  return control != null && containsAlongFlatTree(host, control);
}

/**
 * The element whose box a target shows. A marked grown hit input, such as
 * Switch's, paints nothing and covers its parent: the person sees the parent.
 */
function shownBy(target: Element): Element {
  return (target.hasAttribute('data-astryx-grown-hit-input') ? target.parentElement : null) ?? target;
}

// An entry that renders as a field. A checkbox, radio, file or submit input
// is not one.
const ENTRY = `:is(textarea, select, [contenteditable="true"], input:not([type]), ${'text search email url tel password number date time datetime-local month week color'
  .split(' ')
  .map(type => `input[type="${type}"]`)
  .join()})`;

/**
 * The element that takes a tap on a marked field box: its entry nearest the
 * finger. A box with no entry, such as a description or a drop zone, takes
 * the tap itself, and its own click forwards it.
 */
function entryOf(frame: Element, x: number, y: number): Element {
  let entry = frame;
  let nearest = Infinity;
  for (const candidate of frame.querySelectorAll(ENTRY)) {
    const distance = distanceTo(candidate.getBoundingClientRect(), x, y);
    if (distance < nearest) {
      entry = candidate;
      nearest = distance;
    }
  }
  return entry;
}

/**
 * Whether a tap can reach `element`. A target that no tap reaches, such as a
 * disabled or inert neighbour, never takes the band's tap, so the band does
 * not swallow a tap in empty space beside it. Opacity does not count: a
 * control drawn at opacity 0, such as a native input over its own drawn box,
 * takes the tap.
 */
function takesTaps(element: Element): boolean {
  if (element.matches(':disabled') || element.closest('[inert]') != null) {
    return false;
  }
  const view = element.ownerDocument.defaultView;
  if (view == null) {
    return true;
  }
  const style = view.getComputedStyle(element);
  if (style.pointerEvents === 'none') {
    return false;
  }
  if (typeof element.checkVisibility === 'function') {
    return element.checkVisibility({checkVisibilityCSS: true});
  }
  // Without `checkVisibility`, its two checks are read from the styles.
  if (style.visibility === 'hidden' || style.visibility === 'collapse') {
    return false;
  }
  for (
    let node = element.parentElement;
    node != null;
    node = node.parentElement
  ) {
    if (
      view.getComputedStyle(node).getPropertyValue('content-visibility') ===
      'hidden'
    ) {
      return false;
    }
  }
  return true;
}

/** The node an event started on, inside any shadow root it left. */
function originOf(event: Event): EventTarget | null {
  return event.composedPath?.()[0] ?? event.target;
}

/**
 * Where a tap on `host`'s band at (x, y) goes, or null for the host: a visible
 * box under the finger, else the nearest box in empty space, of a target that
 * takes taps. False when the finger is on the visible box of a natively
 * disabled control: that tap does nothing, as it does without the band. It
 * sees only what the browser hit-tests, so a control with
 * `pointer-events: none` is not seen. It reads boxes only when the finger
 * is outside the host's box. It stops at the host's container: what paints
 * below it, such as the page under a layer, is not beside it. All its reads
 * share one layout flush. Inside a shadow root it reads that root's own list.
 * A group that takes its members' presses asks it first.
 */
export function targetUnderFinger(
  host: Element,
  x: number,
  y: number,
): HTMLElement | SVGElement | false | null {
  let nearestDistance = distanceTo(host.getBoundingClientRect(), x, y);
  if (nearestDistance === 0) {
    return null;
  }
  let nearest: HTMLElement | SVGElement | null = null;
  // Inside a shadow root, its own list holds the shadow tree's elements.
  const root = host.getRootNode();
  const tree = root instanceof ShadowRoot ? root : host.ownerDocument;
  for (const element of tree.elementsFromPoint?.(x, y) ?? []) {
    if (containsAlongFlatTree(host, element)) {
      continue;
    }
    if (containsAlongFlatTree(element, host)) {
      break;
    }
    // The browser also lists an element whose band, not its box, is under
    // the finger. A field's marked frame is its entry's visible box. Of a
    // frame and a matched control, the inner one wins, so a frame inside a
    // focusable region or a composite widget stays the field's.
    const nearestControl = element.closest(INTERACTIVE_SELECTOR);
    const nearestFrame = element.closest('[data-astryx-field-frame]');
    const frame =
      nearestFrame != null &&
      (nearestControl == null ||
        containsAlongFlatTree(nearestControl, nearestFrame))
        ? nearestFrame
        : null;
    const control = frame == null ? nearestControl : null;
    const target = control ?? (frame && entryOf(frame, x, y));
    if (
      target == null ||
      isOwn(host, target) ||
      (frame != null && containsAlongFlatTree(frame, host))
    ) {
      continue;
    }
    const shown = frame ?? shownBy(target);
    if (!takesTaps(target)) {
      // The browser hit-tests a disabled form control, so it is listed; a tap
      // on its box does nothing without the band.
      if (
        target.matches(':disabled') &&
        distanceTo(shown.getBoundingClientRect(), x, y) === 0
      ) {
        return false;
      }
      continue;
    }
    const distance = distanceTo(shown.getBoundingClientRect(), x, y);
    if (distance === 0) {
      return target as HTMLElement | SVGElement;
    }
    if (distance < nearestDistance) {
      nearest = target as HTMLElement | SVGElement;
      nearestDistance = distance;
    }
  }
  return nearest;
}

// A select and the inputs whose native tap opens a picker.
const PICKER =
  /^(select-one|select-multiple|date|datetime-local|month|week|time|color)$/;

/**
 * Gives a tap to `target` as a native tap does, inside the same click, so the
 * user gesture holds. `click()` runs a button's, link's, label's, checkbox's
 * or submit's activation. An SVG element has no `click()`, so it gets a click
 * event, which runs an SVG link's activation. A focusable target also takes
 * the focus, so a text field raises the keyboard and the band's control keeps
 * none, and a picker opens.
 */
function activate(target: HTMLElement | SVGElement): void {
  if (
    target.tabIndex >= 0 ||
    target.hasAttribute('tabindex') ||
    (target as HTMLElement).isContentEditable
  ) {
    target.focus({preventScroll: true});
  }
  if (typeof (target as HTMLElement).click === 'function') {
    (target as HTMLElement).click();
  } else {
    target.dispatchEvent(
      new MouseEvent('click', {
        bubbles: true,
        cancelable: true,
        composed: true,
      }),
    );
  }
  if (PICKER.test((target as HTMLInputElement).type ?? '')) {
    try {
      (target as HTMLInputElement).showPicker();
    } catch {
      // The browser refuses the picker; the focus has already moved.
    }
  }
}

/**
 * Checks each tap on `host` until the returned function runs: a finger's, a
 * pen's or a mouse's, while the band exists. The press reads nothing, so a
 * scroll it starts never waits. At the click,
 * `targetUnderFinger` may send the tap on; a keyboard or assistive-technology
 * click (detail 0) goes through.
 */
function checkTaps(host: Element, ownsDescendantTouches: boolean): () => void {
  const view = host.ownerDocument.defaultView;
  if (view == null) {
    return () => {};
  }
  let endPress: (() => void) | null = null;
  const stopPresses = subscribeInput(view, 'pointerdown', press => {
    const {clientX, clientY} = press;
    const target = originOf(press);
    // The band, and so the check, exists while the primary pointer is coarse,
    // for a finger, a pen and a mouse alike.
    if (
      !isElement(target) ||
      !containsAlongFlatTree(host, target) ||
      (ownsDescendantTouches && target !== host) ||
      !isCoarsePointer(view)
    ) {
      return;
    }
    const onClick = (click: MouseEvent): void => {
      end();
      const clicked = originOf(click);
      if (
        click.detail === 0 ||
        !isElement(clicked) ||
        !containsAlongFlatTree(host, clicked)
      ) {
        return;
      }
      const target = targetUnderFinger(host, clientX, clientY);
      if (target != null) {
        click.preventDefault();
        click.stopPropagation();
        if (target !== false) {
          activate(target);
        }
      }
    };
    const stopClick = subscribeInput(view, 'click', onClick, {cancels: true});
    // Any later press ends this one. This press has already reached the
    // window's listeners, so only a later press does.
    const stopNextPress = subscribeInput(view, 'pointerdown', () => end());
    const end = (): void => {
      stopClick();
      stopNextPress();
      if (endPress === end) {
        endPress = null;
      }
    };
    endPress = end;
  });
  return () => {
    stopPresses();
    endPress?.();
  };
}


/** 元素上的 watch，以及持有它的 attached ref 数量。 */
interface HeldWatch {
  readonly stop: () => void;
  holders: number;
}

const heldWatches = new WeakMap<HTMLElement, HeldWatch>();

/**
 * 持有元素的 watch，在第一次持有时启动。返回 release。合并调用方内联 ref 时，
 * 一个 ref 变化会在同一个 commit 里 detach 再 attach。因此最后一次 release 等
 * 一个微任务，期间若重新 attach 就保留当前指针序列。
 */
function holdWatch(
  element: HTMLElement,
  options: TouchHitAreaOptions,
): () => void {
  let held = heldWatches.get(element);
  if (held == null) {
    held = {
      stop: checkTaps(element, options.ownsDescendantTouches ?? true),
      holders: 0,
    };
    heldWatches.set(element, held);
  }
  held.holders += 1;
  const entry = held;
  let isReleased = false;
  return () => {
    if (isReleased) {
      return;
    }
    isReleased = true;
    entry.holders -= 1;
    queueMicrotask(() => {
      if (entry.holders === 0 && heldWatches.get(element) === entry) {
        heldWatches.delete(element);
        entry.stop();
      }
    });
  };
}

/**
 * `useTouchHitArea` 返回的函数式 ref：Vue 模板 `:ref` 可直接绑定。参数放宽为
 * Vue 模板 ref 可能传入的值（Element / 组件实例 / 空），与 `useMergedRefs` 的
 * `MergedRefValue` 同形（React 的 `RefCallback<HTMLElement>` 只收元素）。
 */
export type TouchHitAreaRef = (
  element: HTMLElement | Element | ComponentPublicInstance | null,
) => void;

/** 把模板 ref 收到的值解析成 HTMLElement（组件实例取 `$el`）。 */
function resolveElement(node: unknown): HTMLElement | null {
  if (isHTMLElement(node)) {
    return node;
  }
  if (node != null && typeof node === 'object' && '$el' in node) {
    const inner = (node as {$el?: unknown}).$el;
    return isHTMLElement(inner) ? inner : null;
  }
  return null;
}

/** Callback ref for one host. Each host listens only while it takes taps. */
export function useTouchHitArea(
  enabled: MaybeRefOrGetter<boolean>,
  options: TouchHitAreaOptions = NO_OPTIONS,
): TouchHitAreaRef {
  const element = shallowRef<HTMLElement | null>(null);
  useHitAreaWatch(element, enabled, options);
  return node => { element.value = resolveElement(node); };
}

/** Ref-based equivalent for Vue components that expose the hosting element. */
export function useHitAreaWatch(
  element: MaybeRefOrGetter<HTMLElement | null>,
  enabled: MaybeRefOrGetter<boolean>,
  options: TouchHitAreaOptions = NO_OPTIONS,
): void {
  watchEffect(onCleanup => {
    const host = toValue(enabled) ? toValue(element) : null;
    if (host != null) onCleanup(holdWatch(host, options));
  });
}

/** Compatibility helper for consumers that explicitly request measured insets. */
export function useRawHitAreaWatch(
  element: MaybeRefOrGetter<HTMLElement | null>,
  enabled: MaybeRefOrGetter<boolean>,
  options: WatchHitAreaOptions = {},
): void {
  let held: HTMLElement | null = null;
  let release: (() => void) | null = null;
  let isDisposed = false;

  const apply = (): void => {
    if (isDisposed) {
      return;
    }
    const next = toValue(enabled) ? toValue(element) : null;
    if (next === held) {
      return;
    }
    if (held != null) {
      const stop = release;
      held = null;
      release = null;
      stop?.();
    }
    if (next != null) {
      held = next;
      release = watchHitArea(next, insets => writeHitInsets(next, insets), options);
    }
  };

  watchEffect(apply);
  if (getCurrentScope() != null) {
    onScopeDispose(() => {
      isDisposed = true;
      const stop = release;
      release = null;
      held = null;
      stop?.();
    });
  }
}

/** Vue v-for 中的每个按钮分别持有独立的命中检查。 */
const buttonWatches = new WeakMap<HTMLElement, () => void>();
function bindButton(element: HTMLElement, enabled = true): void {
  const stop = buttonWatches.get(element);
  if (enabled && !stop) buttonWatches.set(element, holdWatch(element, NO_OPTIONS));
  else if (!enabled && stop) {
    stop();
    buttonWatches.delete(element);
  }
}
export const vTouchHitArea: ObjectDirective<HTMLElement, boolean | undefined> = {
  mounted: (element, binding) => bindButton(element, binding.value),
  updated: (element, binding) => bindButton(element, binding.value),
  beforeUnmount: element => bindButton(element, false),
};
