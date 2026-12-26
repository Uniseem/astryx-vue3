<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->
<script setup lang="ts">
import {computed, h, onScopeDispose, ref, shallowRef, watch} from 'vue';
import {$getNearestNodeFromDOMNode, COMMAND_PRIORITY_HIGH, IS_APPLE, KEY_DOWN_COMMAND} from 'lexical';
import {useTranslator} from '@syntrofic/core/i18n';
import {toStyle} from '@syntrofic/core/utils';
import {Layer} from '@syntrofic/core/Layer';
import {Icon} from '@syntrofic/core/Icon';
import {IconButton} from '@syntrofic/core/IconButton';
import {Link} from '@syntrofic/core/Link';
import {Text} from '@syntrofic/core/Text';
import {HStack, StackItem} from '@syntrofic/core/Stack';
import {useRichTextEditor} from './editorContext';
import {isOpenableUrl} from './linkUtils';
import {$caretLink, $linkOf, displayUrl, openLinkInNewTab, removeLinkAt, setLinkUrlAt} from './linkEditing';
import {editIcon, unlinkIcon} from './internal/linkIcons';
import {insertLinkKey, useFloatingEditor} from './internal/floatingEditor';
import EditorLinkForm from './internal/EditorLinkForm.vue';
import type {RichTextEditorLinkPopoverPluginProps} from './RichTextEditorLinkPopoverPlugin.types';

defineOptions({inheritAttrs: false});
const props = withDefaults(defineProps<RichTextEditorLinkPopoverPluginProps>(), {hasNewTabLinks: true});
const editor = useRichTextEditor();
const t = useTranslator();
const caret = shallowRef<{key: string; url: string} | null>(null);
const editing = ref(false);
const dismissed = ref(false);
function read() {
  const link = $caretLink();
  if (link?.getKey() !== caret.value?.key) { dismissed.value = false; editing.value = false; }
  caret.value = link && {key: link.getKey(), url: link.getURL()};
}
function measure() {
  const node = caret.value && editor.getElementByKey(caret.value.key);
  if (!node) return null;
  const element = editor.getRootElement();
  for (let parent = node.parentElement; parent && parent !== element; parent = parent.parentElement) {
    if (['auto', 'scroll'].includes(getComputedStyle(parent).overflowX)) return node;
  }
  const selection = node.ownerDocument.getSelection();
  const range = selection?.rangeCount ? selection.getRangeAt(0) : null;
  const box = range && node.contains(range.startContainer) ? range.getClientRects?.()[0] ?? range.getBoundingClientRect?.() : null;
  const rects = Array.from(node.getClientRects());
  const line = (box && rects.find(r => box.top >= r.top - 1 && box.bottom <= r.bottom + 1)) ?? rects.at(-1) ?? node.getBoundingClientRect();
  return {top: line.top, bottom: line.bottom, left: element && getComputedStyle(element).direction === 'rtl' ? line.right - 1 : line.left};
}
const {surface, marker, anchor, root, editable, focused, dragging, restore, refresh, preventBlur} = useFloatingEditor(editor, read, measure);
defineExpose({el: surface});
refresh();
const visible = computed(() => editable.value && focused.value && !!caret.value && (editing.value || (!dragging.value && !dismissed.value)));
const openLabel = computed(() => t('@astryx.richTextEditor.linkPopover.openInNewTab'));
const removeLabel = computed(() => t('@astryx.richTextEditor.link.remove'));
const editLabel = computed(() => t('@astryx.richTextEditor.linkPopover.edit'));
const openable = computed(() => !!caret.value && isOpenableUrl(caret.value.url));
function follow(event: MouseEvent) {
  if (!editor.isEditable() || !(IS_APPLE ? event.metaKey : event.ctrlKey)) return;
  const link = event.target instanceof Element ? event.target.closest('a[href]') : null;
  if (!link || !root.value?.contains(link)) return;
  const url = editor.read(() => $linkOf($getNearestNodeFromDOMNode(link))?.getURL());
  if (url) { event.preventDefault(); openLinkInNewTab(url); }
}
watch(root, (element, _, cleanup) => {
  element?.addEventListener('click', follow);
  cleanup(() => element?.removeEventListener('click', follow));
}, {immediate: true});
watch([editable, focused], ([enabled, active]) => { if (!enabled || !active) editing.value = false; });
onScopeDispose(editor.registerCommand(KEY_DOWN_COMMAND, event => {
  if (!insertLinkKey(event) || !editable.value || !focused.value || !caret.value) return false;
  event.preventDefault();
  editing.value = true;
  return true;
}, COMMAND_PRIORITY_HIGH));
function close() {
  if (editing.value) editing.value = false;
  else dismissed.value = true;
  restore();
}
function remove() {
  if (caret.value) removeLinkAt(editor, caret.value.key);
  editing.value = false;
  root.value?.focus({preventScroll: true});
  editor.focus();
}
function apply(url: string) {
  if (!url.trim()) { remove(); return true; }
  if (!caret.value || !setLinkUrlAt(editor, caret.value.key, url, {hasNewTabLinks: props.hasNewTabLinks})) return false;
  close();
  return true;
}
</script>
<template>
  <template v-if="visible && caret">
    <span ref="marker" class="astryx-rich-text-editor__marker" aria-hidden="true" />
    <Layer open :anchor="anchor" placement="below" alignment="start" :offset="4" :teleport-to="null"
      :has-entrance-animation="false" :return-focus="false" @dismiss="close">
      <div ref="surface" v-bind="$attrs" role="group" :aria-label="t('@astryx.richTextEditor.linkPopover.label')" aria-keyshortcuts="Alt+F10"
        class="astryx-rich-text-editor__link-card" :class="[className, {'astryx-rich-text-editor__link-card--editing': editing}]"
        :style="toStyle(xstyle)" @mousedown="preventBlur">
        <EditorLinkForm v-if="editing" :key="caret.key" :initial-value="caret.url" editing :apply="apply" @remove="remove" @cancel="close" />
        <HStack v-else :gap="1" :vAlign="'center'">
          <StackItem size="fill">
            <Link v-if="openable" :href="caret.url" target="_blank" rel="noopener noreferrer" :tooltip="caret.url" is-standalone
              class="astryx-rich-text-editor__link-address" @click.prevent="openLinkInNewTab(caret.url)">{{ displayUrl(caret.url) }}</Link>
            <Text v-else :max-lines="1">{{ caret.url }}</Text>
          </StackItem>
          <IconButton v-if="openable" :label="openLabel" :tooltip="openLabel" :icon="h(Icon, {icon: 'externalLink'})" variant="ghost" size="sm" @click="openLinkInNewTab(caret.url)" />
          <IconButton :label="editLabel" :tooltip="editLabel" :icon="editIcon()" variant="ghost" size="sm" @click="editing = true" />
          <IconButton :label="removeLabel" :tooltip="removeLabel" :icon="unlinkIcon()" variant="ghost" size="sm" @click="remove" />
        </HStack>
      </div>
    </Layer>
  </template>
</template>
<style>
@layer astryx-base {
  .astryx-rich-text-editor__link-card {
    box-sizing: border-box; width: max-content; max-width: min(100%, 25rem); padding: var(--spacing-2);
    background-color: var(--color-background-popover); border-radius: var(--radius-container); box-shadow: var(--shadow-med);
  }
  .astryx-rich-text-editor__link-card--editing { width: min(100%, 25rem); }
  .astryx-rich-text-editor__link-address { display: block; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
}
</style>
