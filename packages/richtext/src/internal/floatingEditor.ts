// Copyright (c) Meta Platforms, Inc. and affiliates.
import {onScopeDispose, ref, shallowRef, watch} from 'vue';
import {COMMAND_PRIORITY_HIGH, IS_APPLE, KEY_DOWN_COMMAND, isExactShortcutMatch, mergeRegister,
  $getSelection, $setSelection, type BaseSelection, type LexicalEditor} from 'lexical';
import {isImeKeyEvent} from '@syntrofic/core/utils';
import {registerEditorReposition} from '../editorReposition';

export const insertLinkKey = (event: KeyboardEvent) => !isImeKeyEvent(event) &&
  isExactShortcutMatch(event, 'k', {ctrlKey: !IS_APPLE, metaKey: IS_APPLE});

export interface MarkerBox {top: number; bottom: number; left: number}

/** Keep the marker within the editable document. A Layer follows it through scrolling. */
export function useFloatingEditor(editor: LexicalEditor, read: () => void, measure: () => MarkerBox | HTMLElement | null) {
  const root = shallowRef<HTMLElement | null>(null);
  const marker = shallowRef<HTMLSpanElement | null>(null);
  const anchor = shallowRef<HTMLElement | null>(null);
  const surface = shallowRef<HTMLDivElement | null>(null);
  const focused = ref(false);
  const dragging = ref(false);
  const editable = ref(editor.isEditable());
  let held: BaseSelection | null = null;
  function refresh() {
    editor.getEditorState().read(() => {
      const selection = $getSelection();
      if (selection) held = selection.clone();
      read();
    });
  }
  function restore() {
    const current = held;
    if (current) editor.update(() => $setSelection(current.clone()));
    root.value?.focus({preventScroll: true});
    editor.focus();
  }
  function position() {
    const node = marker.value;
    const frame = node?.parentElement;
    if (!node || !frame) return;
    const box = measure();
    if (box instanceof HTMLElement) { anchor.value = box; return; }
    if (box) {
      const origin = frame.getBoundingClientRect();
      node.style.top = (box.top - origin.top - frame.clientTop + frame.scrollTop) + 'px';
      node.style.left = (box.left - origin.left - frame.clientLeft + frame.scrollLeft) + 'px';
      node.style.height = Math.max(box.bottom - box.top, 1) + 'px';
    }
    anchor.value = node;
  }
  watch(marker, (node, _, cleanup) => {
    if (!node) { anchor.value = null; return; }
    position();
    cleanup(registerEditorReposition(editor, position).unregister);
  }, {flush: 'post'});
  watch(root, (element, _, cleanup) => {
    dragging.value = false;
    if (!element) { focused.value = false; return; }
    const frame = element.parentElement ?? element;
    const view = element.ownerDocument.defaultView!;
    function enter() { focused.value = true; }
    function leave(e: FocusEvent) { focused.value = e.relatedTarget instanceof Node && frame.contains(e.relatedTarget); }
    function down(e: PointerEvent) { if (e.button === 0) dragging.value = true; }
    function up() { dragging.value = false; }
    focused.value = frame.contains(frame.ownerDocument.activeElement);
    frame.addEventListener('focusin', enter);
    frame.addEventListener('focusout', leave);
    element.addEventListener('pointerdown', down);
    view.addEventListener('pointerup', up);
    view.addEventListener('pointercancel', up);
    cleanup(() => {
      frame.removeEventListener('focusin', enter);
      frame.removeEventListener('focusout', leave);
      element.removeEventListener('pointerdown', down);
      view.removeEventListener('pointerup', up);
      view.removeEventListener('pointercancel', up);
    });
  }, {flush: 'sync'});
  onScopeDispose(mergeRegister(
    editor.registerRootListener(element => { root.value = element; }),
    editor.registerEditableListener(value => { editable.value = value; }),
    editor.registerUpdateListener(refresh),
    editor.registerCommand(KEY_DOWN_COMMAND, event => {
      if (!surface.value || event.key !== 'F10' || !event.altKey || event.shiftKey || event.metaKey || event.ctrlKey || isImeKeyEvent(event)) return false;
      const first = surface.value.querySelector<HTMLElement>('[role="toolbar"] [tabindex="0"]') ??
        surface.value.querySelector<HTMLElement>('a[href],button:not([disabled]),input');
      if (!first) return false;
      event.preventDefault();
      first.focus();
      return true;
    }, COMMAND_PRIORITY_HIGH),
  ));
  function preventBlur(event: MouseEvent) {
    if (!(event.target instanceof HTMLInputElement)) event.preventDefault();
  }
  return {root, marker, anchor, surface, focused, dragging, editable, restore, refresh, preventBlur};
}
