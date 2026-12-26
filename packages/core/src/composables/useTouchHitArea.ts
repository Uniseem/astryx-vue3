// Copyright (c) Meta Platforms, Inc. and affiliates.
// 0.7.36 · 触控带由 CSS 计算，按下时不读布局，点击时再将误触交给相邻控件。
// 旧版自绘触控层继续使用 watchAtRest，待所有调用方切换后移除。
import {subscribeInput} from '../utils/inputStream';
import {isElement, isHTMLElement} from './nodeType';
import {containsAlongFlatTree} from './flatTree';
import {isCoarsePointer} from './mediaQuery';
import {touchHitAreaStyles} from '../internal/touchHitArea.stylex';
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
  MIN_TOUCH_TARGET,
  distanceTo,
  INTERACTIVE_SELECTOR,
  NO_HIT_INSETS,
  settlingAnimations,
  watchHitArea,
  whenSettled,
  writeHitInsets,
  type HitInsets,
  type HitRect,
  type WatchHitAreaOptions,
} from './hitArea';


/** 拥有自己规则的 owner 的元素如何扩张。 */
export interface TouchHitAreaOptions {
  /**
   * 在任何邻居阻止前元素各边扩张多少，按 `watchHitArea` 的 `growth` 读取。
   * 它也会拿到元素。组传它成员的 `groupGrowth`。
   * @default 每轴向 44 px 居中扩张
   */
  readonly growth?: (
    target: HitRect,
    toLayout: (rect: HitRect) => HitRect,
    element: HTMLElement,
  ) => HitInsets;
  /**
   * 手指落在元素上的按下是否拿全页交互元素重新测量它。按下开始时就读取自己
   * 目标的 owner 关掉它。
   * @default true
   */
  readonly checkAtPress?: boolean;
  /**
   * 浏览器 hit-test 到后代上的按下是否归元素，无论邻居多近，按
   * `watchHitArea` 的 `ownsDescendantTouches` 读取。把命中带画在后代上、内容
   * 永不画出盒子的 owner 关掉它，这样更近邻居的带内按下不是元素的。
   * @default true
   */
  readonly ownsDescendantTouches?: boolean;
}

const NO_OPTIONS: TouchHitAreaOptions = {};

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



/**
 * 观察 `element`，只在静止时取它的 insets。返回 stop。
 *
 * coarse 主指针下共享工具测量元素命中区能扩多远而不碰到邻居间隙的一半。这些
 * insets 写到元素上，由它的命中层读取。fine 指针下共享工具不启动任何 observer。
 *
 * 元素按 transform 移动：更新中的列表行滑动、swipe，或从旁边滑过的邻居。共享
 * 测量把它们读作一帧里的样子。因此父级有有限动画在跑或被保持时到达的测量会被
 * 丢弃。那些动画结束时元素被重新观察，insets 在静止时取，compositor-only 运动
 * 的任何一帧都不会为它布局或绘制。
 */
function watchAtRest(
  element: HTMLElement,
  minSize: number,
  {growth, checkAtPress, ownsDescendantTouches = true}: TouchHitAreaOptions,
): () => void {
  let stopWatch = (): void => {};
  let isStopped = false;
  let isWaiting = false;
  let hasWritten = false;
  // 停止的 watch 会清掉它写的 insets。新 watch 跳过与起点（0）相等的测量，
  // 否则旧的 insets 会留下。没写过任何东西的 watch（如 mouse 下）不写。
  const stop = (): void => {
    stopWatch();
    if (hasWritten) {
      hasWritten = false;
      writeHitInsets(element, NO_HIT_INSETS);
    }
  };
  const watch = (): void => {
    stopWatch = watchHitArea(
      element,
      insets => {
        // 元素的父级（含元素自身）里的有限动画：行自己的运动与邻居的。
        const moving = settlingAnimations(element.parentElement ?? element);
        if (moving.length === 0) {
          hasWritten = true;
          writeHitInsets(element, insets);
          return;
        }
        if (isWaiting) {
          return;
        }
        isWaiting = true;
        whenSettled(moving, () => {
          isWaiting = false;
          if (!isStopped) {
            stop();
            watch();
          }
        });
      },
      // 默认层是宿主自己的 `::after`，因此落在宿主内容上的触摸是宿主的，哪怕
      // 内容画到盒子外。
      {
        minSize,
        ownsDescendantTouches,
        growth:
          growth == null
            ? undefined
            : (target, toLayout) => growth(target, toLayout, element),
        checkAtPress,
      },
    );
  };
  watch();
  return () => {
    isStopped = true;
    stop();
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
 * 一个微任务，期间若重新 attach 就保留 watch 与 insets。
 */
function holdWatch(
  element: HTMLElement,
  options: TouchHitAreaOptions,
): () => void {
  let held = heldWatches.get(element);
  if (held == null) {
    held = {
      stop: options === BAND_ON_DESCENDANT || element.classList.contains(touchHitAreaStyles.layer) ||
          element.classList.contains(touchHitAreaStyles.room) || element.classList.contains(touchHitAreaStyles.band)
        ? checkTaps(element, options.ownsDescendantTouches ?? true)
        : watchAtRest(element, MIN_TOUCH_TARGET, options),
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

/**
 * 一个回调 ref，在 `enabled` 时保持它的元素命中 insets 存活：元素接受轻点，
 * 因此可交互且不是禁用/只读。合并进元素的 ref，并在同一元素上配命中层，或在
 * 后代上配命中层时关掉 `ownsDescendantTouches`。watch 与 attached 元素同寿，被
 * 替换的元素启动自己的。重渲染给同一元素新的合并 ref 时保留它的 watch。
 * `options` 决定元素如何扩张。保持稳定（模块常量）。元素的第一个 holder 设定
 * 它们。
 *
 * @example
 * ```
 * const hitAreaRef = useTouchHitArea(() => isInteractive.value && !isDisabled.value)
 * <li :ref="hitAreaRef" :class="{'astryx-list-item--hit-area': isInteractive}" />
 * ```
 */
export function useTouchHitArea(
  enabled: MaybeRefOrGetter<boolean>,
  options: TouchHitAreaOptions = NO_OPTIONS,
): TouchHitAreaRef {
  const element = shallowRef<HTMLElement | null>(null);
  let held: HTMLElement | null = null;
  let release: (() => void) | null = null;
  let isDisposed = false;

  const apply = (): void => {
    if (isDisposed) {
      return;
    }
    const next = toValue(enabled) ? element.value : null;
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
      release = holdWatch(next, options);
    }
  };

  watchEffect(apply);
  if (getCurrentScope() != null) {
    onScopeDispose(() => {
      isDisposed = true;
      const stop = release;
      release = null;
      held = null;
      element.value = null;
      stop?.();
    });
  }

  return (node): void => {
    element.value = resolveElement(node);
  };
}

/**
 * 元素 ref 版的 `useTouchHitArea`：元素由 `MaybeRefOrGetter` 提供（模板 ref、
 * 组件暴露的 `el`），`enabled` 为真时持有它的 watch。语义与
 * `useTouchHitArea`（官方 useTouchHitArea）一致：静止时才写 insets、holder
 * 计数、停止时清零。
 *
 * 供元素不是直接 `:ref` 的消费方使用（如 `RadioListItem` 经 `Item` 暴露的
 * `el`、`ListItem` 的根元素）。
 */
export function useHitAreaWatch(
  element: MaybeRefOrGetter<HTMLElement | null>,
  enabled: MaybeRefOrGetter<boolean>,
  options: TouchHitAreaOptions = NO_OPTIONS,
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
      release = holdWatch(next, options);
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

/**
 * 元素 ref 版的裸 `watchHitArea`：直接读共享测量并把 insets 写到元素上，没有
 * 「静止时才取」的等待。对应官方直接调用 `watchHitArea(surface, insets =>
 * writeHitInsets(surface, insets))` 的消费方（Switch）。
 */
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
