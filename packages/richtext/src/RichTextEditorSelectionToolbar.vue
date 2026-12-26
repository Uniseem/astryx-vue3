<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->
<script setup lang="ts">
import {computed, inject, onScopeDispose, ref, shallowRef, watch} from 'vue';
import {$getSelection, $isRangeSelection, COMMAND_PRIORITY_LOW, KEY_DOWN_COMMAND} from 'lexical';
import {$isTableCellNode, $isTableSelection} from '@lexical/table';
import {TOGGLE_LINK_COMMAND} from '@lexical/link';
import {HStack} from '@syntrofic/core/Stack';
import {Layer, Popover} from '@syntrofic/core/Layer';
import {Toolbar} from '@syntrofic/core/Toolbar';
import {ToggleButton} from '@syntrofic/core/ToggleButton';
import {useTranslator} from '@syntrofic/core/i18n';
import {isImeKeyEvent} from '@syntrofic/core/utils';
import {useRichTextEditor} from './editorContext';
import {$linkOf, toLinkHref} from './linkEditing';
import {useToolbarIcon} from './toolbarIcons';
import {NEW_TAB_LINK_ATTRIBUTES} from './RichTextEditorAutoLinkPlugin';
import {INLINE_FORMAT_ACTIONS, $inlineFormatsOf, formatSelection, inlineFormatLabels, type InlineFormat} from './toolbarSelection';
import {linkEnabledKey} from './internal/namedPlugins';
import {insertLinkKey, useFloatingEditor} from './internal/floatingEditor';
import EditorLinkForm from './internal/EditorLinkForm.vue';
import type {RichTextEditorSelectionToolbarProps} from './RichTextEditorSelectionToolbar.types';

defineOptions({inheritAttrs: false});
const props = withDefaults(defineProps<RichTextEditorSelectionToolbarProps>(), {hasNewTabLinks: true});
const editor = useRichTextEditor();
const t = useTranslator();
const icon = useToolbarIcon();
const labels = computed(() => inlineFormatLabels(t));
const toolbar = ref<InstanceType<typeof Toolbar> | null>(null);
const linkAnchor = ref<HTMLSpanElement | null>(null);
const enabled = inject(linkEnabledKey, computed(() => true));
const linkOpen = ref(false);
const placement = ref<'above' | 'below'>('above');
const facts = shallowRef<{formats: Set<InlineFormat>; cells?: string[]; backwards: boolean; url?: string; text?: string} | null>(null);
function read() {
  const selection = $getSelection();
  if ($isTableSelection(selection)) {
    const cells = selection.getNodes().filter($isTableCellNode).map(node => node.getKey());
    const formats = new Set(INLINE_FORMAT_ACTIONS.map(a => a.format).filter(name => selection.hasFormat(name)));
    facts.value = cells.length ? {cells, formats, backwards: false} : null;
  } else if ($isRangeSelection(selection) && !selection.isCollapsed() && selection.getTextContent().trim()) {
    facts.value = {formats: $inlineFormatsOf(selection), backwards: selection.isBackward(),
      url: $linkOf(selection.anchor.getNode())?.getURL(), text: selection.getTextContent()};
  } else facts.value = null;
}
function measure() {
  const frame = editor.getRootElement();
  const selected = facts.value;
  if (!frame || !selected) return null;
  let rects: DOMRect[];
  let caret: DOMRect | undefined;
  if (selected.cells) {
    rects = selected.cells.flatMap(key => editor.getElementByKey(key)?.getBoundingClientRect() ?? []);
  } else {
    const selection = frame.ownerDocument.getSelection();
    if (!selection?.rangeCount || !frame.contains(selection.anchorNode)) return null;
    const range = selection.getRangeAt(0);
    rects = Array.from(range.getClientRects?.() ?? []).filter(box => box.width > 0 || box.height > 0);
    if (!rects.length && range.getBoundingClientRect) rects.push(range.getBoundingClientRect());
    const probe = range.cloneRange();
    probe.collapse(selected.backwards);
    caret = Array.from(probe.getClientRects?.() ?? []).find(box => box.height > 0);
  }
  const focus = caret ?? (selected.backwards ? rects[0] : rects.at(-1));
  if (!focus) return null;
  const top = Math.min(...rects.map(box => box.top));
  const bottom = Math.max(...rects.map(box => box.bottom));
  placement.value = bottom - top > focus.height * 1.5 && !selected.backwards ? 'below' : 'above';
  return {top, bottom, left: focus.left};
}
const {surface, marker, anchor, editable, focused, dragging, restore, refresh, preventBlur} = useFloatingEditor(editor, read, measure);
refresh();
const visible = computed(() => editable.value && !!facts.value && !dragging.value && (focused.value || linkOpen.value));
const hasLink = computed(() => enabled.value && !facts.value?.cells);
watch([visible, hasLink], ([shown, link]) => { if (!shown || !link) linkOpen.value = false; });
const isLinked = computed(() => facts.value?.url != null);
const initialUrl = computed(() => facts.value?.url ?? (facts.value?.text?.startsWith('http') ? facts.value.text : ''));
function close() {
  linkOpen.value = false;
  restore();
}
function escape(event: KeyboardEvent) {
  if (event.key !== 'Escape' || event.defaultPrevented || isImeKeyEvent(event)) return;
  event.preventDefault();
  close();
}
function remove() {
  close();
  editor.dispatchCommand(TOGGLE_LINK_COMMAND, null);
}
function apply(value: string) {
  if (!value.trim() && isLinked.value) { remove(); return true; }
  const url = toLinkHref(value);
  if (!url) return false;
  close();
  editor.dispatchCommand(TOGGLE_LINK_COMMAND, {url, ...(props.hasNewTabLinks ? NEW_TAB_LINK_ATTRIBUTES : {})});
  return true;
}
onScopeDispose(editor.registerCommand(KEY_DOWN_COMMAND, event => {
  if (!visible.value || !hasLink.value || !insertLinkKey(event)) return false;
  event.preventDefault();
  linkOpen.value = !linkOpen.value;
  return true;
}, COMMAND_PRIORITY_LOW));
defineExpose({el: computed(() => toolbar.value?.el ?? null)});
</script>
<template>
  <template v-if="visible">
    <span ref="marker" aria-hidden="true" class="astryx-rich-text-editor__marker" />
    <Layer open :anchor="anchor" :placement="placement" :offset="8" :teleport-to="null" :is-dismissal-enabled="false"
      :has-entrance-animation="false" :return-focus="false">
      <div ref="surface" class="astryx-rich-text-editor__selection" @mousedown="preventBlur" @keydown="escape">
        <Toolbar ref="toolbar" v-bind="$attrs" :class-name="className" :xstyle="xstyle" size="sm"
          :label="t('@astryx.richTextEditor.selectionToolbar.label')" aria-keyshortcuts="Alt+F10">
          <template #start>
            <HStack :gap="1">
              <ToggleButton v-for="action in INLINE_FORMAT_ACTIONS" :key="action.format" size="sm" is-icon-only
                :icon="icon(action.icon)" :label="labels[action.format]" :is-pressed="facts?.formats.has(action.format)"
                @pressed-change="formatSelection(editor, action.format)" />
              <span v-if="hasLink" ref="linkAnchor" class="astryx-rich-text-editor__selection-link">
                <ToggleButton size="sm" is-icon-only :label="t('@astryx.richTextEditor.toolbar.link')" :icon="icon('link')"
                  :is-pressed="isLinked || linkOpen" />
              </span>
            </HStack>
          </template>
        </Toolbar>
        <Popover v-if="hasLink" :anchor="linkAnchor" :is-open="linkOpen" :is-modal="false" :has-close-button="false"
          :label="t(isLinked ? '@astryx.richTextEditor.link.editTitle' : '@astryx.richTextEditor.link.insertTitle')"
          placement="above" alignment="start" :width="320" :padding="2" @update:open="linkOpen = $event">
          <template #content>
            <EditorLinkForm v-if="linkOpen" :initial-value="initialUrl" :editing="isLinked" :apply="apply" @remove="remove" @cancel="close" />
          </template>
        </Popover>
      </div>
    </Layer>
  </template>
</template>
<style>
@layer astryx-base {
  .astryx-rich-text-editor__selection {
    box-sizing: border-box; width: max-content; max-width: min(100vw, 40rem); padding: var(--spacing-0-5);
    background-color: var(--color-background-popover); border-radius: var(--radius-container); box-shadow: var(--shadow-med);
  }
  .astryx-rich-text-editor__selection-link { display: inline-flex; flex-shrink: 0; }
}
</style>
