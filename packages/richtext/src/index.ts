// Copyright (c) Meta Platforms, Inc. and affiliates.
export {default as RichTextEditor} from './RichTextEditor.vue';
export type {
  RichTextEditorPlugins, RichTextEditorProps, RichTextEditorRef, RichTextEditorSize, RichTextEditorStatus, RichTextEditorStatusType,
} from './RichTextEditor.types';
export {default as RichTextView} from './RichTextView.vue';
export type {RichTextViewPlugins, RichTextViewProps} from './RichTextView.types';
export {editorStateJSONToMarkdown, markdownToEditorStateJSON, type MarkdownSerializerOptions} from './markdownSerializers';
export {createRichTextExtension, RichTextExtensionError, type RichTextMarkdownExtension} from './markdownExtensions';
export {default as RichTextEditorToolbar} from './RichTextEditorToolbar.vue';
export type {RichTextEditorToolbarProps} from './RichTextEditorToolbar.types';
export {RICHTEXT_ICON_KEYS} from './toolbarIcons';
export {default as RichTextEditorAutoLinkPlugin} from './RichTextEditorAutoLinkPlugin.vue';
export {
  DEFAULT_LINK_MATCHERS, NEW_TAB_LINK_ATTRIBUTES, type RichTextEditorAutoLinkPluginProps,
} from './RichTextEditorAutoLinkPlugin';
export {sanitizeUrl, validateUrl} from './linkUtils';
export {default as RichTextEditorTablePlugin} from './RichTextEditorTablePlugin.vue';
export type {RichTextEditorTablePluginProps} from './RichTextEditorTablePlugin.types';
export {default as RichTextEditorLinkPopoverPlugin} from './RichTextEditorLinkPopoverPlugin.vue';
export type {RichTextEditorLinkPopoverPluginProps} from './RichTextEditorLinkPopoverPlugin.types';
export {default as RichTextEditorSelectionToolbar} from './RichTextEditorSelectionToolbar.vue';
export type {RichTextEditorSelectionToolbarProps} from './RichTextEditorSelectionToolbar.types';
