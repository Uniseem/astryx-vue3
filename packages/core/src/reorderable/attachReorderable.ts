// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file attachReorderable.ts
 * @input A reorderable object's options, a container, the app's `items()`;
 *   List's reorder engine, hint and strings, and the shared announcer
 * @output `attachReorderable`, which reorders plain elements without a
 *   collection component, and its item and attachment types
 * @position Internal to the reorder; createReorderable's `attach` calls it.
 *   It reads `items()` at attach, at each click and each key outside a field
 *   that takes typing in the container, at each `start`, and after each move,
 *   and watches no mutations. Keyboard only, along the
 *   vertical axis. Importing it touches no DOM, so it is safe on the server.
 */

import {effectScope, h, render, shallowRef, watch} from 'vue';
import {useListReorder, type ListReorder} from '../components/List/useListReorder';
import type {ReorderableInternals} from '../components/List/listReorderContext';
import type {Reorderable} from './createReorderable';
import ListReorderHint from '../components/List/ListReorderHint.vue';
import {
  announceInModal,
  announceMessage,
  enclosingModalDialog,
  modalRegion,
  unexposedMessages,
  type AnnouncePoliteness,
} from '../composables/useAnnounce';
import {registerEnglishFallback} from '../i18n/englishFallback';
import {getResolve} from '../i18n/resolve';
import english from '../i18n/generated-english/reorderable/attachReorderable.generated';
import {FOCUSABLE_SELECTOR} from '../composables/focusableSelector';
import {readAccessibleName} from './accessibleName';
import {isElement, isHTMLElement, isShadowRoot} from '../composables/nodeType';
import {isDisabledControl} from '../utils/pressDisabled';
import {hasInteractiveAncestor} from '../composables/useClickableContainer';
import {sharedSequence, sharedWeakSet} from '../utils/sharedRealm';
import {devWarn} from '../composables/devWarning';

registerEnglishFallback(english);

const NON_TEXT_INPUT_TYPES: ReadonlySet<string> = new Set([
  'button',
  'checkbox',
  'color',
  'file',
  'hidden',
  'image',
  'radio',
  'range',
  'reset',
  'submit',
]);

function takesTyping(element: Element | null): element is HTMLElement {
  if (!isHTMLElement(element)) {
    return false;
  }
  if (element.localName === 'textarea') {
    return true;
  }
  if (element.localName === 'input') {
    return !NON_TEXT_INPUT_TYPES.has(
      (element.getAttribute('type') ?? 'text').toLowerCase(),
    );
  }
  if (element.isContentEditable === true) {
    return true;
  }
  // jsdom does not implement `isContentEditable`. Read what the browser
  // reads: the document's `designMode`, then the nearest valid
  // `contenteditable` value, which an invalid value inherits past.
  if (element.ownerDocument.designMode === 'on') {
    return true;
  }
  for (let node: Element | null = element; node; node = node.parentElement) {
    const value = node.getAttribute('contenteditable')?.toLowerCase();
    if (value === '' || value === 'true' || value === 'plaintext-only') {
      return true;
    }
    if (value === 'false') {
      return false;
    }
  }
  return false;
}

const LIST_REORDER = 'data-astryx-list-reorder';
function markReorderHandle(handle: Element): () => void {
  const had = handle.getAttribute(LIST_REORDER);
  handle.setAttribute(LIST_REORDER, '');
  return () => {
    if (had == null) {
      handle.removeAttribute(LIST_REORDER);
    } else {
      handle.setAttribute(LIST_REORDER, had);
    }
  };
}

const attachedContainers = sharedWeakSet<HTMLElement>(
  'reorderable/attach-reorderable/attached',
  1,
);

/**
 * Whether `handle` can take a press in `container`: not disabled, not a field
 * that takes typing, and inside the container, where its listeners see the
 * press and the keys.
 */
function takesPress(handle: HTMLElement, container: HTMLElement): boolean {
  return (
    !isDisabledControl(handle) &&
    !takesTyping(handle) &&
    container.contains(handle)
  );
}

/** Whether `element` is a button, from this window or another one. */
function isButton(element: HTMLElement): boolean {
  return element.localName === 'button' && isHTMLElement(element);
}

/** One item of an attached container, in order. */
export interface ReorderableItem<
  TKey extends string | number = string | number,
> {
  /** The item's key, which its moves report. */
  readonly key: TKey;
  /** The item's element: the row that moves. */
  readonly element: HTMLElement;
  /** The element that drags the item and toggles its reorder mode. */
  readonly handle: HTMLElement;
}

/** What `attach` takes beside the container. */
export interface ReorderableAttachOptions<
  TKey extends string | number = string | number,
> {
  /** The container's items, in order. Read again after each move. */
  items: () => ReadonlyArray<ReorderableItem<TKey>>;
}

/** An attached container. */
export interface ReorderableAttachment {
  /**
   * Ends any reorder mode in progress, calling nothing, and removes every
   * listener, element and attribute `attach` added, except the page's shared live regions, which other components announce through too, and a dialog live region that another component's message is in or waiting for.
   */
  detach(): void;
}

/** The attributes `attach` writes on a handle, put back by `detach`. */
const HANDLE_ATTRIBUTES = [
  'role',
  'tabindex',
  'aria-pressed',
  'aria-label',
] as const;

interface WiredHandle {
  readonly key: string | number;
  readonly element: HTMLElement;
  readonly name: string;
  readonly hadStyle: boolean;
  readonly unwire: () => void;
}

const nextHintId = sharedSequence('reorderable/attach-reorderable/hint-id', 1);

/**
 * A wired handle's own naming: the `aria-label` and `aria-labelledby` it
 * has apart from `attach`, and the label `attach` last wrote.
 */
interface OwnNaming {
  label: string | null;
  labelledBy: string | null;
  written: string | null;
}

/**
 * The name announcements and the handle give an item: the element's
 * accessible name, with its handle left out. An item that is its own handle
 * is read with its own naming, not with the label `attach` wrote.
 */
function nameOf(
  item: ReorderableItem,
  naming: WeakMap<HTMLElement, OwnNaming>,
): string {
  const own = item.handle === item.element ? naming.get(item.element) : null;
  if (own == null) {
    return readAccessibleName(item.element, {exclude: item.handle}) ?? '';
  }
  const copy = item.element.cloneNode(true) as HTMLElement;
  for (const [name, value] of [
    ['aria-label', own.label],
    ['aria-labelledby', own.labelledBy],
  ] as const) {
    if (value == null) {
      copy.removeAttribute(name);
    } else {
      copy.setAttribute(name, value);
    }
  }
  return readAccessibleName(copy) ?? '';
}

/**
 * What an item's name is read from: its markup, and the markup of each
 * element that the item, or an element inside it, names in `aria-labelledby`.
 * The name is read again only when this changes.
 */
function nameSource(item: ReorderableItem, own: OwnNaming | null): string {
  const parts = [item.element.outerHTML, own?.label, own?.labelledBy];
  const labelled = [
    item.element,
    ...item.element.querySelectorAll('[aria-labelledby]'),
  ];
  for (const element of labelled) {
    for (const id of (element.getAttribute('aria-labelledby') ?? '').split(
      /\s+/,
    )) {
      if (id !== '') {
        parts.push(element.ownerDocument.getElementById(id)?.outerHTML);
      }
    }
  }
  return parts.map(part => part ?? '\u0001').join('\u0000');
}

/** Removes the empty style the hint's anchor leaves on a handle that had none. */
function dropEmptyStyle(handle: HTMLElement, hadStyle: boolean): void {
  if (!hadStyle && handle.getAttribute('style') === '') {
    handle.removeAttribute('style');
  }
}

/** Puts back the attributes `attach` set on an element. */
function snapshot(element: Element, names: ReadonlyArray<string>): () => void {
  const saved = names.map(name => [name, element.getAttribute(name)] as const);
  return () => {
    for (const [name, value] of saved) {
      if (value == null) {
        element.removeAttribute(name);
      } else {
        element.setAttribute(name, value);
      }
    }
  };
}

/**
 * Reorders the items of `container`, plain elements an app renders, with
 * List's reorder mode. `options` is the reorderable object's.
 */
export function attachReorderable(
  owner: ReorderableInternals,
  container: HTMLElement,
  {items}: ReorderableAttachOptions,
): ReorderableAttachment {
  // A second attachment would add a second controller, and one key could
  // then report two moves.
  const options = owner.options;
  if (attachedContainers.has(container)) {
    devWarn(
      'createReorderable',
      '`attach` was called on a container that is already attached; ' +
        'detach it first. This call does nothing.',
    );
    return {detach: () => {}};
  }
  // `closest()` stops at a shadow root, so the instructions and the hint
  // would land where the handles and a modal dialog cannot reach them.
  if (isShadowRoot(container.getRootNode())) {
    devWarn(
      'createReorderable',
      '`attach` does not support a container inside a shadow root. ' +
        'This call does nothing.',
    );
    return {detach: () => {}};
  }
  // The body is where the owned elements go when nothing nearer holds them,
  // so a body container would gain them.
  if (container === container.ownerDocument.body) {
    devWarn(
      'createReorderable',
      '`attach` does not support the document body as a container. ' +
        'This call does nothing.',
    );
    return {detach: () => {}};
  }
  attachedContainers.add(container);
  const doc = container.ownerDocument;
  const t = getResolve('en', {});
  const hintId = `astryx-reorder-attach-hint-${nextHintId()}`;
  const wired = new Map<HTMLElement, WiredHandle>();
  const styleAtFirstWiring = new WeakMap<HTMLElement, boolean>();
  // Each wired handle's own naming, apart from what `attach` writes.
  const naming = new WeakMap<HTMLElement, OwnNaming>();
  // Every item's name, a fixed one's too: a refusal names it.
  // The last name read for each element, with what it was read from, so a
  // read whose item did not change copies no element.
  const nameCache = new WeakMap<
    HTMLElement,
    {source: string; readonly handle: unknown; readonly name: string}
  >();
  const cachedName = (item: ReorderableItem): string => {
    const own =
      item.handle === item.element ? (naming.get(item.element) ?? null) : null;
    const source = nameSource(item, own);
    const hit = nameCache.get(item.element);
    if (hit != null && hit.source === source && hit.handle === item.handle) {
      return hit.name;
    }
    const name = isHTMLElement(item.handle)
      ? nameOf(item, naming)
      : (readAccessibleName(item.element) ?? '');
    nameCache.set(item.element, {source, handle: item.handle, name});
    return name;
  };
  // The attributes `attach` writes on a handle change its item's markup but
  // not its name.
  const keepNameSource = (item: ReorderableItem) => {
    const hit = nameCache.get(item.element);
    if (hit != null) {
      const own =
        item.handle === item.element
          ? (naming.get(item.element) ?? null)
          : null;
      hit.source = nameSource(item, own);
    }
  };
  let detached = false;

  // The app's items in order. A keyless item keeps its place in the order,
  // so each move's index counts it, but it gets no handle.
  const readRows = (): ReadonlyArray<HTMLElement> =>
    items()
      .map(item => item.element)
      .filter(isHTMLElement);

  let controller: ListReorder;
  const containerAttributes = (['class', 'style'] as const).map(
    name => [name, container.hasAttribute(name)] as const,
  );

  // The handles' instructions, which every handle's description names.
  const instructions = doc.createElement('span');
  instructions.id = hintId;
  instructions.hidden = true;
  instructions.textContent = t('@astryx.list.reorderHintKeyboard', {});
  // The owned elements stay out of the container: a list holds only its
  // items, and an editable container would take them as content. A modal
  // dialog makes everything outside it inert, and the theme scope themes the
  // hint.
  const ownedParentOf = (): HTMLElement =>
    (container.matches('dialog') ? container : null) ??
    container.parentElement?.closest<HTMLElement>('dialog') ??
    container.parentElement?.closest<HTMLElement>('[data-astryx-theme]') ??
    doc.body;
  // This picks the parent again at each `items()` read. A container attached
  // before insertion gets its place at the first read after it.
  const placeInstructions = () => {
    const parent = ownedParentOf();
    if (instructions.parentNode !== parent) {
      parent.append(instructions);
    }
  };
  placeInstructions();

  // The dialog live regions an announcement of this attachment made, each
  // with every message it wrote there; `detach` removes them. A region the
  // dialog already had stays.
  const addedRegions = new Map<HTMLElement, Set<string>>();
  const announce = (message: string, politeness?: AnnouncePoliteness) => {
    if (message === '') {
      return;
    }
    const dialog = enclosingModalDialog(container);
    const urgency = politeness ?? 'polite';
    if (dialog != null) {
      const before = modalRegion(dialog, urgency);
      announceInModal(dialog, message, urgency);
      const after = modalRegion(dialog, urgency);
      if (after != null && (before == null || addedRegions.has(after))) {
        const written = addedRegions.get(after) ?? new Set<string>();
        written.add(message);
        addedRegions.set(after, written);
      }
    } else {
      announceMessage(message, urgency);
    }
  };

  // Reads the items again: wires each new handle, and puts back each one
  // that left or can no longer move. A replaced handle in reorder mode
  // hands the mode to the new one.
  let warnedShadowRoot = false;
  const sync = () => {
    if (detached) {
      return;
    }
    // `attach` refuses a container that moves into a shadow root later too.
    // Its handles stay unwired until it leaves.
    const inShadowRoot = isShadowRoot(container.getRootNode());
    if (inShadowRoot && !warnedShadowRoot) {
      warnedShadowRoot = true;
      devWarn(
        'createReorderable',
        '`attach` does not support a container inside a shadow root. ' +
          'Its handles stay unwired while it is there.',
      );
    }
    if (!inShadowRoot) {
      placeInstructions();
    }
    const current = new Map<HTMLElement, ReorderableItem>();
    // Every row gets its name, a keyless one too: a neighbour's announcement
    // names it. Only an item with a key and a handle is wired.
    const read = items();
    for (const item of read) {
      if (!isHTMLElement(item.element)) {
        continue;
      }
      const hasHandle = isHTMLElement(item.handle);
      if (
        item.key != null &&
        hasHandle &&
        options.isReorderable?.(item.key) !== false &&
        !inShadowRoot &&
        isHTMLElement(item.element) &&
        item.element.contains(item.handle) &&
        takesPress(item.handle, container)
      ) {
        current.set(item.handle, item);
      }
    }
    for (const [handle, entry] of wired) {
      const item = current.get(handle);
      if (
        item == null ||
        item.key !== entry.key ||
        item.element !== entry.element
      ) {
        entry.unwire();
        wired.delete(handle);
      }
    }
    current.forEach((item, handle) => {
      if (!wired.has(handle)) {
        wired.set(handle, wire(item));
      } else {
        relabel(item);
      }
    });
    controller.commit();
    updatePressed();
    for (const item of read) {
      if (isHTMLElement(item.element)) {
        keepNameSource(item);
      }
    }
  };

  // The handle's name: "Reorder" and the item's name, or its place when it
  // has none. Set again at each read, so it follows a rename and a move.
  const relabel = (item: ReorderableItem) => {
    const own = naming.get(item.handle);
    if (own != null) {
      // A label or a labelledby the app set since the last write is the
      // handle's own now. A labelledby would hide the label `attach` writes,
      // so it is kept aside while the handle is wired.
      const label = item.handle.getAttribute('aria-label');
      if (label !== own.written) {
        own.label = label;
      }
      const labelledBy = item.handle.getAttribute('aria-labelledby');
      if (labelledBy != null) {
        own.labelledBy = labelledBy;
        item.handle.removeAttribute('aria-labelledby');
      }
    }
    const name = cachedName(item);
    const label =
      name === ''
        ? t('@astryx.list.reorderHandleAt', {
            position: readRows().indexOf(item.element) + 1,
          })
        : t('@astryx.list.reorderHandle', {label: name});
    if (item.handle.getAttribute('aria-label') !== label) {
      item.handle.setAttribute('aria-label', label);
    }
    if (own != null) {
      own.written = label;
    }
  };

  const wire = (item: ReorderableItem): WiredHandle => {
    const {handle, element, key} = item;
    const restore = snapshot(handle, HANDLE_ATTRIBUTES);
    // A handle wired again in reorder mode still holds the hint's anchor, so
    // its style is read only at its first wiring.
    if (!styleAtFirstWiring.has(handle)) {
      styleAtFirstWiring.set(handle, handle.hasAttribute('style'));
    }
    const hadStyle = styleAtFirstWiring.get(handle) === true;
    naming.set(handle, {
      label: handle.getAttribute('aria-label'),
      labelledBy: handle.getAttribute('aria-labelledby'),
      written: null,
    });
    const unmark = markReorderHandle(handle);
    const name = cachedName(item);
    if (name === '') {
      devWarn(
        'createReorderable',
        `\`attach\`: item ${String(key)} has no accessible name or text, ` +
          'so its handle and its moves are announced by position.',
      );
    }
    if (!isButton(handle)) {
      handle.setAttribute('role', 'button');
    }
    if (!handle.matches(FOCUSABLE_SELECTOR) || handle.tabIndex < 0) {
      handle.setAttribute('tabindex', '0');
    }
    handle.setAttribute('aria-pressed', 'false');
    relabel(item);
    const describedBy = handle.getAttribute('aria-describedby');
    handle.setAttribute(
      'aria-describedby',
      describedBy == null ? hintId : `${describedBy} ${hintId}`,
    );
    return {
      key,
      element,
      name,
      hadStyle,
      unwire: () => {
        const own = naming.get(handle);
        naming.delete(handle);
        unmark();
        restore();
        dropEmptyStyle(handle, hadStyle);
        // The hint lets go of the anchor two microtasks after `release`. Its
        // root commits in the first, and the layer drops the anchor name in
        // the second.
        queueMicrotask(() =>
          queueMicrotask(() => {
            dropEmptyStyle(handle, hadStyle);
            if (!wired.has(handle)) {
              styleAtFirstWiring.delete(handle);
            }
          }),
        );
        // Take back only the hint, so the description the app set since
        // stays.
        const description = (handle.getAttribute('aria-describedby') ?? '')
          .split(/\s+/)
          .filter(id => id !== '' && id !== hintId)
          .join(' ');
        if (description === '') {
          handle.removeAttribute('aria-describedby');
        } else {
          handle.setAttribute('aria-describedby', description);
        }
        // The handle's own naming as it is now, not as it was at wiring.
        if (own != null) {
          for (const [name, value] of [
            ['aria-label', own.label],
            ['aria-labelledby', own.labelledBy],
          ] as const) {
            if (value == null) {
              handle.removeAttribute(name);
            } else {
              handle.setAttribute(name, value);
            }
          }
        }
      },
    };
  };

  // The handle `target` is in, if it is one of this container's.
  const handleOf = (target: EventTarget | null): HTMLElement | null => {
    if (!isElement(target)) {
      return null;
    }
    for (const handle of wired.keys()) {
      if (handle.contains(target)) {
        return handle;
      }
    }
    return null;
  };

  // Reorder mode's look, set at its first use: the container takes the
  // insertion line's style, and the hint mounts. The controller positions
  // the container for the line while the mode lasts.
  const scope = effectScope(true);
  let restoreContainer: (() => void) | null = null;
  let hintHost: HTMLElement | null = null;
  const updatePressed = () => {
    const key = controller.activeKey.value;
    if (key != null) {
      if (!container.classList.contains('astryx-list__reorder-scope')) {
        container.classList.add('astryx-list__reorder-scope');
        restoreContainer = () => container.classList.remove('astryx-list__reorder-scope');
      }
      if (!hintHost) {
        hintHost = doc.createElement('div');
        hintHost.className = 'astryx-list__reorder-hint-host';
        render(h(ListReorderHint, {reorder: controller, hasInstructions: true}), hintHost);
      }
      const parent = ownedParentOf();
      if (hintHost.parentNode !== parent) parent.append(hintHost);
      hintHost.dir = container.matches(':dir(rtl)') ? 'rtl' : 'ltr';
    }
    for (const [handle, item] of wired) {
      handle.setAttribute('aria-pressed', String(item.key === key));
    }
  };
  scope.run(() => {
    controller = useListReorder(shallowRef(container), () => owner as unknown as Reorderable, hintId, true, {
      translate: (key, values) => t(key, values),
      announce,
      sync,
      detached: () => detached,
      readRows: () => items().filter(item => isHTMLElement(item.element)).map(item => ({
        element: item.element,
        key: item.key,
        disabled: () => !wired.has(item.handle),
        label: () => cachedName(item),
      })),
      handle: key => [...wired].find(([, item]) => item.key === key)?.[0],
    });
    watch(controller.activeKey, updatePressed, {flush: 'sync'});
  });
  const onClick = (event: MouseEvent) => {
    sync();
    const handle = handleOf(event.target);
    // A click on a control inside an item that is its own handle, such as
    // the click a checkbox's Space fires, belongs to that control.
    if (handle != null && isElement(event.target) && event.target !== handle) {
      const inner = event.target.closest(`${FOCUSABLE_SELECTOR},[tabindex]`);
      if (
        (inner != null && inner !== handle && handle.contains(inner)) ||
        takesTyping(event.target) ||
        hasInteractiveAncestor(event.target, handle)
      ) {
        return;
      }
    }
    if (handle != null) {
      controller.toggle(wired.get(handle)!.key);
    }
  };
  const onKeyDown = (event: KeyboardEvent) => {
    // Typing in a field that takes typing reaches the field and reads nothing.
    if (takesTyping(isElement(event.target) ? event.target : null)) {
      return;
    }
    sync();
    const handle = handleOf(event.target);
    // A key on a control inside an item that is its own handle belongs to
    // that control.
    if (handle == null || event.target !== handle) {
      return;
    }
    // A handle that is not a button takes a button's Space and Enter.
    if (
      !isButton(handle) &&
      (event.key === 'Enter' || event.key === ' ') &&
      !event.altKey &&
      !event.ctrlKey &&
      !event.metaKey
    ) {
      event.preventDefault();
      controller.toggle(wired.get(handle)!.key);
      return;
    }
    controller.onKey(event, wired.get(handle)!.key);
  };
  const onFocusOut = (event: FocusEvent) => {
    const handle = handleOf(event.target);
    if (handle != null) {
      controller.onFocusOut(event);
    }
  };
  container.addEventListener('click', onClick);
  container.addEventListener('keydown', onKeyDown);
  container.addEventListener('focusout', onFocusOut);

  sync();

  return {
    detach: () => {
      if (detached) {
        return;
      }
      detached = true;
      attachedContainers.delete(container);
      container.removeEventListener('click', onClick);
      container.removeEventListener('keydown', onKeyDown);
      container.removeEventListener('focusout', onFocusOut);
      scope.stop();
      const handles = [...wired].map(
        ([handle, entry]) => [handle, entry.hadStyle] as const,
      );
      for (const entry of wired.values()) {
        entry.unwire();
      }
      wired.clear();
      const host = hintHost;
      hintHost = null;
      // A React app may detach while it renders (a ref callback's cleanup),
      // and a root cannot unmount synchronously then.
      host?.setAttribute('hidden', '');
      queueMicrotask(() => {
        if (host != null) render(null, host);
        host?.remove();
        // The hint lets go of its handle's anchor as it unmounts.
        for (const [handle, hadStyle] of handles) {
          dropEmptyStyle(handle, hadStyle);
        }
      });
      instructions.remove();
      // The dialog shares its region: another component's message in it, or
      // waiting for its frame, keeps it.
      for (const [region, written] of addedRegions) {
        // The shared writer joins the messages of one frame, so the text can
        // hold several of ours.
        let rest = region.textContent ?? '';
        for (const message of written) {
          rest = rest.split(message).join('');
        }
        const othersWaiting = unexposedMessages(region).some(
          words => !written.has(words),
        );
        if (rest.trim() === '' && !othersWaiting) {
          region.remove();
        }
      }
      addedRegions.clear();
      if (restoreContainer) restoreContainer();
      restoreContainer = null;
      // Taking off what `attach` added can leave an empty attribute the
      // container did not have.
      for (const [name, had] of containerAttributes) {
        if (!had && container.getAttribute(name) === '') {
          container.removeAttribute(name);
        }
      }
    },
  };
}
