// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 meta/astryx main @ c753a1b4 packages/core/src/CodeDiff/CodeDiff.tsx
// 的公开类型（CodeDiffProps / CodeDiffSource / CodeDiffViewMode /
// CodeDiffChangeIndicator / CodeDiffInlineHighlight），JSDoc 逐条保留。

/**
 * @file CodeDiff.types.ts
 * @output CodeDiffProps / CodeDiffSource / CodeDiffViewMode /
 *   CodeDiffChangeIndicator / CodeDiffInlineHighlight（CodeDiffLineRef 在
 *   codeDiffRows.ts，index.ts 一并 re-export，与官方导出集合一致）
 * @position CodeDiff 组件公共类型，与官方 .d.ts 逐条对齐。
 */

import type {VNodeChild} from 'vue';
import type {XStyle} from '../../utils';
import type {VueRef} from '../../composables/useMergedRefs';
import type {CodeLanguage} from '../CodeBlock/grammar';
import type {CollapsibleConfig} from '../Collapsible/Collapsible.types';
import type {SyntaxThemeDefinition} from '../../theme/syntax/defineSyntaxTheme';
import type {CodeDiffLineRef} from './codeDiffRows';

/** How hunks are laid out: one column, or old and new side by side. */
export type CodeDiffViewMode = 'unified' | 'split';

/**
 * How a changed line is marked beside its code. `classic` shows `+`/`-`
 * glyphs, `bars` shows a solid bar for added lines and a dashed one for
 * removed lines, and `none` shows neither. Screen readers hear
 * "Added"/"Removed" in every mode.
 */
export type CodeDiffChangeIndicator = 'classic' | 'bars' | 'none';

/**
 * How finely to highlight what changed inside a removed line and the added
 * line that replaced it: by `word`, by `char`acter, or `none`.
 */
export type CodeDiffInlineHighlight = 'word' | 'char' | 'none';

/**
 * What CodeDiff shows: two versions of one file, which it diffs, or one
 * file's unified diff, which it reads as written. An entry that
 * `splitUnifiedDiff` returns is a patch source as it stands.
 */
export type CodeDiffSource =
  | {
      /** The original text; `null` when the file was added. */
      before: string | null;
      /** The changed text; `null` when the file was deleted. */
      after: string | null;
      /** Path of the file, shown in the header and used to infer the language. */
      path?: string;
      /** Path before the change. One that differs from `path` marks the file renamed. */
      oldPath?: string;
      /**
       * Unchanged lines kept around each change. Changes at most twice
       * this far apart share one hunk.
       * @default 3
       */
      contextLines?: number;
      patch?: never;
    }
  | {
      /**
       * One file's unified diff, with or without its file header: the text
       * `git diff` prints for one file, or a code-review service's patch.
       * For a whole `git diff`, split it with `splitUnifiedDiff` and render
       * one CodeDiff per file.
       */
      patch: string;
      /** Path of the file; wins over the path in the patch header. */
      path?: string;
      /**
       * Path before the change; wins over the patch header. One that
       * differs from `path` marks the file renamed.
       */
      oldPath?: string;
      before?: never;
      after?: never;
      contextLines?: never;
    };

/**
 * 官方 `CodeDiffProps` 的 Vue 映射。
 *
 * 官方 `BaseProps<HTMLDivElement>` 中的 `id` / `role` / `aria-*` / `data-*` /
 * 原生事件处理器在 Vue 里走 attrs 透传（ADR-5）；`defineProps` 的类型展开
 * 无法解析泛型基类（`@vue/compiler-sfc`「Failed to resolve extends base
 * type」，仓内 Banner/Card 同此惯例），因此这里只保留组件自身声明的
 * props + `className` / `xstyle`。
 */
export interface CodeDiffProps {
  /** Additional class on the root element. */
  className?: string;
  /**
   * 布局自定义样式。官方为 StyleXStyles；Vue 版接受普通 CSS 属性对象或
   * 数组，合并进根元素内联样式（ADR-5）。
   */
  xstyle?: XStyle;
  /**
   * 根元素 ref（官方 `ref?: Ref<HTMLDivElement>` 的 Vue 映射；接受 Vue
   * ref、函数式 ref 或 React 风格 `{current}`）。
   */
  elementRef?: VueRef<HTMLDivElement>;
  /**
   * The file to show: `{before, after}` (two versions, diffed) or
   * `{patch}` (one file's unified diff, read as written), each with an
   * optional `path` and `oldPath`. CodeDiff diffs again only when a field's
   * value changes, so a new object with the same values costs nothing.
   */
  source: CodeDiffSource;
  /**
   * `unified` shows one column with removed lines above their replacements.
   * `split` shows the old file on the left and the new file on the right. It
   * pairs each removed line with the added line that replaced it. The hunk
   * area reads left-to-right in every page direction, like a code editor.
   * The file header and annotation content follow the page, and annotation
   * rows scroll with the code.
   * @default 'unified'
   */
  viewMode?: CodeDiffViewMode;
  /**
   * Syntax-highlighting language: a built-in identifier such as `'rust'`, or
   * a language value. A language value is a module imported on its own, such
   * as `graphql` from `@astryxdesign/core/CodeBlock/languages/graphql`, or one
   * made with `createCodeLanguage`. Defaults to one inferred from the file's
   * name or extension among the built-ins and `codeLanguages`; an unmatched
   * file renders as plain text.
   */
  language?: string | CodeLanguage;
  /**
   * Language values the file's name or extension may infer, such as
   * `[graphql, dockerfile]`; a later entry wins. Pass the same list to every
   * CodeDiff on a review page.
   */
  codeLanguages?: ReadonlyArray<CodeLanguage>;
  /**
   * Show the old and new line-number gutters.
   * @default true
   */
  hasLineNumbers?: boolean;
  /**
   * Wrap long lines instead of scrolling them horizontally. Unwrapped, line
   * numbers and change indicators stay pinned while the code scrolls. In
   * split view each side is its own scroller, the split stays fixed at half
   * and half, and the two sides scroll sideways in lockstep. While a split
   * pane's code overflows sideways, its sideways overscroll is contained: no
   * back/forward swipe and no scroll chaining.
   * @default false
   */
  isWrapped?: boolean;
  /**
   * How changed lines are marked beside their code.
   * @default 'classic'
   */
  changeIndicator?: CodeDiffChangeIndicator;
  /**
   * Highlight the changed words (or characters) inside each removed line and
   * the added line that replaced it. A changed run made only of whitespace
   * gets no inline mark. Lines that share nothing but whitespace or less than
   * half of the shorter line (whitespace aside) get no inline highlight.
   * Neither does a pair too long to compare (more than 250,000 token pairs or
   * 10,000 token edits). The row still reads as changed.
   * @default 'word'
   */
  inlineHighlight?: CodeDiffInlineHighlight;
  /**
   * Tint the rows of added and removed lines. Without it only the change
   * indicator, the line numbers, and the inline highlight mark a change.
   * @default true
   */
  hasChangeBackground?: boolean;
  /**
   * Whether the file header is a disclosure that hides and shows the hunks.
   * Needs a file path to name the control.
   *
   * - omitted / `true` — collapsible, starts open
   * - `{defaultIsOpen: false}` — collapsible, starts collapsed
   * - `{isOpen, onOpenChange}` — controlled by the caller
   * - `false` — not collapsible: the hunks always show, and the path is
   *   plain text
   *
   * Takes the shared `CollapsibleConfig`, so the disclosure is configured
   * exactly like `Collapsible`'s and Banner's.
   *
   * @default true
   */
  collapsible?: boolean | CollapsibleConfig;
  /**
   * Content at the end of the file header, e.g. a "Viewed" checkbox or a menu
   * of file actions.
   */
  endContent?: VNodeChild;
  /**
   * Render content in a full-width row under a line, e.g. review comments.
   * Return `null` (or `false`) for lines with nothing to show. Called once
   * per line with its {@link CodeDiffLineRef}; in split view the row sits
   * under the line's own side.
   */
  renderLineAnnotation?: (ref: CodeDiffLineRef) => VNodeChild;
  /**
   * Makes each line's number a button (e.g. to start a comment on that line).
   * Receives the line's {@link CodeDiffLineRef}. Only the number on the
   * line's anchor side is a button, so an unchanged line's original number
   * stays plain text. Each button is its own Tab stop, like any other set of
   * independent buttons.
   */
  onLineNumberClick?: (ref: CodeDiffLineRef, event: MouseEvent) => void;
  /** Maximum height of the hunk area before it scrolls. */
  maxHeight?: number | string;
  /**
   * Per-instance syntax theme, as on CodeBlock. Without it the nearest
   * `SyntaxTheme` or the theme's syntax colors apply.
   */
  syntaxTheme?: SyntaxThemeDefinition;
}
