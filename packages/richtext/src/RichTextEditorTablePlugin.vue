<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->
<script setup lang="ts">
import {onScopeDispose, watch} from 'vue';
import {mergeRegister} from 'lexical';
import {
  registerTableCellUnmergeTransform, registerTablePlugin, registerTableSelectionObserver,
  setScrollableTablesActive, TableCellNode,
} from '@lexical/table';
import {useRichTextEditor} from './editorContext';
import type {RichTextEditorTablePluginProps} from './RichTextEditorTablePlugin.types';

const props = withDefaults(defineProps<RichTextEditorTablePluginProps>(), {hasCellMerge: true});
const editor = useRichTextEditor();
setScrollableTablesActive(editor, true);
onScopeDispose(mergeRegister(
  () => setScrollableTablesActive(editor, false),
  registerTablePlugin(editor),
  registerTableSelectionObserver(editor, false),
  editor.registerNodeTransform(TableCellNode, node => {
    if (node.getBackgroundColor() !== null) node.setBackgroundColor(null);
  }),
));
watch(() => props.hasCellMerge, (enabled, _, cleanup) => {
  if (!enabled) cleanup(registerTableCellUnmergeTransform(editor));
}, {immediate: true});
</script>
<template><template v-if="false" /></template>
