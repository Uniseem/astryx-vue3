// Copyright (c) Meta Platforms, Inc. and affiliates.
import {computed, Fragment, h, isVNode, provide, watch, type ComputedRef, type InjectionKey, type Ref, type VNodeChild} from 'vue';
import {namedSignals, registerTabIndentation} from '@lexical/extension';
import {createEmptyHistoryState, registerHistory} from '@lexical/history';
import {registerLink} from '@lexical/link';
import {registerList} from '@lexical/list';
import {CAN_UNDO_COMMAND, CAN_REDO_COMMAND, type LexicalEditor} from 'lexical';
import type {RichTextEditorOptions} from '../RichTextEditor.types';
import RichTextEditorTablePlugin from '../RichTextEditorTablePlugin.vue';
import {installMarkdownShortcuts} from './editorLifecycle';

type Plugins = RichTextEditorOptions['plugins'];
const builtIns = ['history', 'list', 'link', 'table', 'tabIndentation', 'markdownShortcuts'];
export const linkEnabledKey: InjectionKey<ComputedRef<boolean>> = Symbol.for('@syntrofic/richtext/link-enabled/v1');
function named(plugins: Plugins) {
  return plugins && typeof plugins === 'object' && !isVNode(plugins) && Object.getPrototypeOf(plugins) === Object.prototype
    ? plugins as Readonly<Record<string, VNodeChild>> : null;
}
function entry(plugins: Plugins, key: string) {
  const vnode = named(plugins)?.[key];
  return isVNode(vnode) ? vnode : null;
}

/** Named entries accept only VNodes for replacement. An empty Fragment opts out. */
export function renderPlugins(plugins: Plugins, view = false): VNodeChild {
  const names = view ? ['table'] : builtIns;
  const extras = named(plugins);
  return [
    ...names.map(name => entry(plugins, name) ?? (name === 'table' ? h(RichTextEditorTablePlugin, {key: 'builtin-table'}) : null)),
    ...(extras == null ? [plugins as VNodeChild] : Object.keys(extras).filter(name => !names.includes(name))
      .map(name => h(Fragment, {key: name}, [extras[name]]))),
  ];
}

export function useNamedPlugins(editor: LexicalEditor, props: RichTextEditorOptions, mounted: Ref<boolean>) {
  const replacement = (key: string) => entry(props.plugins, key);
  provide(linkEnabledKey, computed(() => {
    const link = replacement('link');
    return link?.type !== Fragment || (Array.isArray(link.children) ? link.children.length > 0 : link.children != null);
  }));
  const register = (key: string, install: () => () => void) => {
    watch([mounted, () => replacement(key) == null], ([ready, enabled], _, cleanup) => {
      if (ready && enabled) cleanup(install());
    }, {flush: 'sync'});
  };
  watch([() => replacement('history')?.type, () => replacement('history')?.key], () => {
    editor.dispatchCommand(CAN_UNDO_COMMAND, false);
    editor.dispatchCommand(CAN_REDO_COMMAND, false);
  }, {flush: 'sync'});
  register('history', () => registerHistory(editor, createEmptyHistoryState(), 300));
  register('list', () => registerList(editor));
  register('link', () => registerLink(editor, namedSignals({validateUrl: undefined, attributes: undefined})));
  register('tabIndentation', () => registerTabIndentation(editor));
  watch([mounted, () => props.hasMarkdownShortcuts && !replacement('markdownShortcuts'), () => props.transformers],
    ([ready, enabled], _, cleanup) => {
      if (ready && enabled) cleanup(installMarkdownShortcuts(editor, props));
    }, {flush: 'post'});
}
