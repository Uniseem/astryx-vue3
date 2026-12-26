// Copyright (c) Meta Platforms, Inc. and affiliates.
import {afterEach, beforeAll, expect, it, vi} from 'vitest';
import {Fragment, defineComponent, h, nextTick, shallowRef} from 'vue';
import {mount} from '@vue/test-utils';
import {$createLinkNode} from '@lexical/link';
import {$createParagraphNode, $createTextNode, $getRoot} from 'lexical';
import RichTextEditor from './RichTextEditor.vue';
import RichTextEditorSelectionToolbar from './RichTextEditorSelectionToolbar.vue';
import RichTextEditorLinkPopoverPlugin from './RichTextEditorLinkPopoverPlugin.vue';
import RichTextView from './RichTextView.vue';
import type {RichTextEditorPlugins, RichTextEditorRef} from './RichTextEditor.types';

beforeAll(() => {
  window.scrollBy = () => {};
  Range.prototype.getBoundingClientRect ??= () => new DOMRect(10, 20, 80, 18);
  Element.prototype.scrollIntoView ??= () => {};
  // jsdom includes the hidden popover user-agent rule without a Popover API.
  const style = document.createElement('style');
  style.textContent = '[popover] { display:block; }';
  document.head.appendChild(style);
});
const cleanup: (() => void)[] = [];
afterEach(() => {
  cleanup.splice(0).forEach(fn => fn());
  document.body.replaceChildren();
});

async function renderEditor(plugins: RichTextEditorPlugins, linked = false) {
  const exposed = shallowRef<RichTextEditorRef>();
  const host = defineComponent({
    setup: () => () => h(RichTextEditor, {label: 'Notes', ref: exposed, plugins}),
  });
  const wrapper = mount(host, {attachTo: document.body});
  cleanup.push(() => wrapper.unmount());
  await nextTick();
  const editor = exposed.value!.getEditor();
  editor.getRootElement()!.focus();
  await nextTick();
  editor.update(() => {
    const paragraph = $createParagraphNode();
    $getRoot().clear().append(paragraph);
    const words = $createTextNode('Notes');
    paragraph.append(linked ? $createLinkNode('https://example.com/').append(words) : words);
    words.select(1, linked ? 1 : 4);
  }, {discrete: true});
  await nextTick();
  return editor;
}

it('shows a toolbar for a range, disables links via a named Fragment and hides it for the caret', async () => {
  const editor = await renderEditor({link: h(Fragment), selection: h(RichTextEditorSelectionToolbar)});
  const toolbar = () => document.querySelector('.astryx-rich-text-editor__selection');
  await vi.waitFor(() => expect(toolbar()?.querySelector('[role="toolbar"]')).toBeTruthy());
  expect(toolbar()?.querySelector('.astryx-rich-text-editor__selection-link')).toBeNull();
  const bold = toolbar()!.querySelector('button')!;
  bold.click();
  await vi.waitFor(() => expect(bold.getAttribute('aria-pressed')).toBe('true'));
  editor.update(() => $getRoot().getAllTextNodes()[0]!.select(0, 0), {discrete: true});
  await vi.waitFor(() => expect(toolbar()).toBeNull());
});

it('edits a caret link, rejects unsafe URLs and removes it without deleting its text', async () => {
  const editor = await renderEditor({popover: h(RichTextEditorLinkPopoverPlugin)}, true);
  const root = editor.getRootElement()!;
  const card = () => document.querySelector('.astryx-rich-text-editor__link-card');
  await vi.waitFor(() => expect(card()?.querySelector('a')?.textContent).toContain('example.com'));
  card()!.querySelectorAll('button')[1]!.click();
  await vi.waitFor(() => expect(card()?.querySelector('input')).toBeTruthy());
  const field = card()!.querySelector('input')!;
  function submit(address: string) {
    field.value = address;
    field.dispatchEvent(new Event('input', {bubbles: true}));
    field.dispatchEvent(new KeyboardEvent('keydown', {key: 'Enter', bubbles: true, cancelable: true}));
  }
  expect(field.value).toBe('https://example.com/');
  submit('javascript:alert(1)');
  await vi.waitFor(() => expect(field.getAttribute('aria-invalid')).toBe('true'));
  expect(root.querySelector('a')?.href).toBe('https://example.com/');
  submit('https://example.org/');
  await vi.waitFor(() => expect(root.querySelector('a')?.href).toBe('https://example.org/'));
  expect(root.querySelector('a')?.target).toBe('_blank');
  card()!.querySelectorAll('button')[2]!.click();
  await vi.waitFor(() => expect(root.querySelector('a')).toBeNull());
  expect(root.textContent).toBe('Notes');
});

it('renders named replacements in built-in order followed by extra plugins in editors and views', async () => {
  const marker = (name: string) => h('span', {'data-plugin': name});
  const plugins = {extra: marker('extra'), table: marker('table'), history: marker('history')};
  const editor = await renderEditor(plugins);
  const names = (root: ParentNode) => Array.from(root.querySelectorAll('[data-plugin]'), el => el.getAttribute('data-plugin'));
  expect(names(document)).toEqual(['history', 'table', 'extra']);
  const view = mount(RichTextView, {props: {plugins, value: JSON.stringify(editor.getEditorState())}});
  cleanup.push(() => view.unmount());
  await nextTick();
  expect(names(view.element)).toEqual(['table', 'extra', 'history']);
});
