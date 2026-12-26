// Copyright (c) Meta Platforms, Inc. and affiliates.
// The CSS band never measures on mount or pointerdown. Only a real click
// on a coarse device may redirect the press to its nearest visible target.
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {
  createApp,
  defineComponent,
  h,
  nextTick,
  ref,
  type App,
} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {resetHitAreaForTests, type HitInsets} from './hitArea';
import {__resetSharedMutationObserversForTest} from './sharedMutationObserver';
import {
  useHitAreaWatch,
  useRawHitAreaWatch,
  useTouchHitArea,
  BAND_ON_DESCENDANT,
  targetUnderFinger,
} from './useTouchHitArea';

// --- 测试环境打桩 -----------------------------------------------------------

let rafQueue: FrameRequestCallback[] = [];
let mqlListeners: Set<() => void> = new Set();
let mql: MediaQueryList;

function installMatchMedia(coarse: boolean): void {
  mql = {
    matches: coarse,
    media: '(pointer: coarse)',
    onchange: null,
    addEventListener: (_type: string, listener: () => void) => {
      mqlListeners.add(listener);
    },
    removeEventListener: (_type: string, listener: () => void) => {
      mqlListeners.delete(listener);
    },
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  } as unknown as MediaQueryList;
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: vi.fn(() => mql),
  });
}

async function flushFrame(): Promise<void> {
  const queued = rafQueue;
  rafQueue = [];
  for (const callback of queued) {
    callback(performance.now());
  }
  await Promise.resolve();
  await new Promise(resolve => setTimeout(resolve, 0));
}

function stubRect(
  element: Element,
  left: number,
  top: number,
  width: number,
  height: number,
): void {
  element.getBoundingClientRect = () =>
    ({
      left,
      top,
      right: left + width,
      bottom: top + height,
      x: left,
      y: top,
      width,
      height,
      toJSON() {
        return this;
      },
    }) as DOMRect;
}

const insetsOf = (element: HTMLElement): string[] => [
  element.style.getPropertyValue('--astryx-hit-inset-top'),
  element.style.getPropertyValue('--astryx-hit-inset-right'),
  element.style.getPropertyValue('--astryx-hit-inset-bottom'),
  element.style.getPropertyValue('--astryx-hit-inset-left'),
];

/** 从未写过（fine 指针 / 从未 attach）时内联属性为空。 */
const NEVER_WRITTEN = ['', '', '', ''];
const SEVEN_INSETS = ['7px', '7px', '7px', '7px'];

let app: App | null = null;
let container: HTMLDivElement | null = null;

function mount(component: ReturnType<typeof defineComponent>): HTMLElement {
  container = document.createElement('div');
  document.body.appendChild(container);
  app = createApp(component);
  app.mount(container);
  return container;
}

beforeEach(() => {
  rafQueue = [];
  mqlListeners = new Set();
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    rafQueue.push(callback);
    return rafQueue.length;
  });
  vi.stubGlobal('cancelAnimationFrame', () => {});
});

afterEach(() => {
  app?.unmount();
  app = null;
  container?.remove();
  container = null;
  resetHitAreaForTests();
  __resetSharedMutationObserversForTest();
  document.body.innerHTML = '';
  vi.unstubAllGlobals();
  delete (window as {matchMedia?: unknown}).matchMedia;
  mqlListeners.clear();
  rafQueue = [];
});

// --- useTouchHitArea --------------------------------------------------------

describe('useTouchHitArea', () => {
  function setup(coarse = true, bandOnChild = false) {
    installMatchMedia(coarse);
    const enabled = ref(true);
    const hostClicked = vi.fn();
    const nextClicked = vi.fn();
    const root = mount(defineComponent({
      setup() {
        const hit = useTouchHitArea(enabled, bandOnChild ? BAND_ON_DESCENDANT : undefined);
        return () => h('div', [
          h('button', {ref: hit, onClick: hostClicked}, h('span', 'A')),
          h('button', {onClick: nextClicked}, 'B'),
        ]);
      },
    }));
    const host = root.querySelector('button')!;
    const next = root.querySelectorAll('button')[1]!;
    stubRect(host, 0, 0, 20, 20);
    stubRect(next, 24, 0, 20, 20);
    const stack = vi.fn(() => [host, next, root]);
    Object.defineProperty(document, 'elementsFromPoint', {configurable: true, value: stack});
    return {host, next, enabled, stack, hostClicked, nextClicked};
  }

  afterEach(() => {
    delete (document as {elementsFromPoint?: unknown}).elementsFromPoint;
  });

  function pointerDown(target: Element, x = 25) {
    target.dispatchEvent(new MouseEvent('pointerdown', {clientX: x, clientY: 10, bubbles: true}));
  }
  function click(target: Element, detail = 1) {
    return target.dispatchEvent(new MouseEvent('click', {bubbles: true, cancelable: true, detail}));
  }

  it('does not measure while the user may be scrolling and routes only at click', async () => {
    const {host, next, nextClicked, hostClicked, stack} = setup();
    await nextTick();
    const read = vi.spyOn(host, 'getBoundingClientRect');
    pointerDown(host);
    expect(read).not.toHaveBeenCalled();
    expect(stack).not.toHaveBeenCalled();
    expect(insetsOf(host)).toEqual(NEVER_WRITTEN);
    expect(click(host)).toBe(false);
    expect(nextClicked).toHaveBeenCalledOnce();
    expect(hostClicked).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(next);
  });

  it('leaves the host box and its own descendants alone', async () => {
    const {host, stack, hostClicked} = setup();
    await nextTick();
    pointerDown(host, 15);
    click(host);
    pointerDown(host.firstElementChild!);
    click(host.firstElementChild!);
    expect(hostClicked).toHaveBeenCalledTimes(2);
    expect(stack).not.toHaveBeenCalled();
  });

  it('honors a band painted on a descendant', async () => {
    const {host, nextClicked} = setup(true, true);
    await nextTick();
    pointerDown(host.firstElementChild!);
    click(host.firstElementChild!);
    expect(nextClicked).toHaveBeenCalledOnce();
  });

  it('drops a tap on a disabled control and skips an inert neighbour', async () => {
    const {host, next, hostClicked, nextClicked} = setup();
    await nextTick();
    next.disabled = true;
    pointerDown(host);
    expect(click(host)).toBe(false);
    expect(hostClicked).not.toHaveBeenCalled();
    expect(nextClicked).not.toHaveBeenCalled();
    next.disabled = false;
    next.setAttribute('inert', '');
    expect(targetUnderFinger(host, 25, 10)).toBeNull();
  });

  it('keeps a tie, picking a neighbour only when strictly nearer', () => {
    const {host, next} = setup();
    expect(targetUnderFinger(host, 22, 10)).toBeNull();
    expect(targetUnderFinger(host, 23, 10)).toBe(next);
  });

  it('keeps fine-pointer and keyboard activation on the host', async () => {
    const {host, stack, hostClicked} = setup(false);
    await nextTick();
    pointerDown(host);
    click(host);
    installMatchMedia(true);
    pointerDown(host);
    click(host, 0);
    expect(stack).not.toHaveBeenCalled();
    expect(hostClicked).toHaveBeenCalledTimes(2);
  });

  it('cancels a pending press on disable and handles later presses after re-enabling', async () => {
    const {host, nextClicked, hostClicked, enabled} = setup();
    await nextTick();
    pointerDown(host);
    enabled.value = false;
    await nextTick();
    click(host);
    expect(hostClicked).toHaveBeenCalledOnce();
    enabled.value = true;
    await nextTick();
    pointerDown(host);
    click(host);
    expect(nextClicked).toHaveBeenCalledOnce();
  });

  it('routes a tap over the marked frame to its entry', () => {
    const {host, next} = setup();
    const field = document.createElement('div');
    const entry = document.createElement('input');
    field.setAttribute('data-astryx-field-frame', '');
    next.replaceWith(field);
    field.append(entry);
    stubRect(field, 24, 0, 40, 20);
    Object.defineProperty(document, 'elementsFromPoint', {configurable: true, value: () => [host, field]});
    expect(targetUnderFinger(host, 29, 10)).toBe(entry);
  });
});

// --- useRawHitAreaWatch（官方 Switch 的裸 watchHitArea） -------------------

describe('useRawHitAreaWatch', () => {
  it('writes the shared measurement straight to the element', async () => {
    installMatchMedia(true);
    const element = ref<HTMLElement | null>(null);
    const Comp = defineComponent({
      setup() {
        useRawHitAreaWatch(element, true);
        return () => h('button', {ref: element}, 'a');
      },
    });
    const root = mount(Comp);
    const button = root.querySelector('button') as HTMLElement;
    stubRect(button, 0, 0, 30, 30);
    await nextTick();
    await flushFrame();
    expect(insetsOf(button)).toEqual(SEVEN_INSETS);
  });
});

// --- SSR 安全 ---------------------------------------------------------------

describe('SSR safety', () => {
  it('renders without touching the DOM', async () => {
    const Comp = defineComponent({
      setup() {
        const hitAreaRef = useTouchHitArea(true);
        return () => h('button', {ref: hitAreaRef}, 'a');
      },
    });
    const html = await renderToString(createApp(Comp));
    expect(html).toContain('<button>a</button>');
  });

  it('renders an element-ref based consumer without a watch', async () => {
    const Comp = defineComponent({
      setup() {
        const element = ref<HTMLElement | null>(null);
        useHitAreaWatch(element, true);
        return () => h('button', {ref: element}, 'a');
      },
    });
    const html = await renderToString(createApp(Comp));
    expect(html).toContain('<button>a</button>');
  });
});

// 保持 HitInsets 类型的引用，避免 isolatedModules 下无用的类型导入被裁剪告警。
const _typecheckInsets: HitInsets = {top: 0, right: 0, bottom: 0, left: 0};
void _typecheckInsets;
