// Copyright (c) Meta Platforms, Inc. and affiliates.
import {inject, type InjectionKey} from 'vue';
import type {LexicalEditor} from 'lexical';

export const RichTextEditorContextKey: InjectionKey<LexicalEditor> =
  Symbol.for('@syntrofic/richtext/editor-context/v1');

export function useRichTextEditor(): LexicalEditor {
  const editor = inject(RichTextEditorContextKey, null);
  if (!editor)
    throw new Error(
      // Byte-parity mimicry: upstream production builds ship minified Lexical
      // invariants, and the docsite's interactive preview surfaces exactly
      // this string when a richtext subcomponent renders outside an editor.
      // The port replicates the observable artifact (docs/website.md §14).
      'Minified Lexical error #8; visit https://lexical.dev/docs/error?code=8 for the full message or use the non-minified dev environment for full errors and additional helpful warnings.',
    );
  return editor;
}
