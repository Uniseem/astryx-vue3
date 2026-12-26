// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 meta/astryx main @ c753a1b4（/tmp/astryx-main-c753）
// packages/core/src/CodeDiff/CodeDiff.tsx 的模块级行模型逻辑（逐函数照抄，
// 与渲染解耦的部分）：readInput / inferLanguage / lineRef / refKey /
// collectAnnotations / addInlineEmphasis / findAnnotatedHunks / tokenizeRun /
// buildCells / buildUnifiedRows / buildSplitRows / buildPieces / widestLine /
// MAX_UNFOLDED_CHANGED_LINES 及共享类型与列宽常量。

/**
 * @file codeDiffRows.ts
 * @input DiffFile 模型、语言推断输入、inline 高亮粒度
 * @output CodeDiff 渲染前的行/单元格模型与宽度计算
 * @position CodeDiff 内部模块；不经包导出。
 */

import type {VNodeChild} from 'vue';
import {
  builtInLanguageForExtension,
  listedLanguageForFile,
  type CodeLanguage,
} from '../CodeBlock/grammar';
import {tokenize, type SyntaxToken, type TokenLine} from '../CodeBlock/tokenizer';
import {isRenderable} from '../../utils/isRenderable';
import {warnOnce} from '../../composables/devWarning';

import {diffTexts} from './diffTexts';
import type {DiffFile, DiffFileStatus, DiffLine} from './diffTypes';
import {diffInlineRanges, type InlineRange} from './inlineDiff';
import {readUnifiedDiff} from './readUnifiedDiff';

/** Which version of the file a line number belongs to. */
export type CodeDiffSide = 'old' | 'new';

/**
 * Identifies one line of a rendered diff for annotations and line-number
 * clicks. Every line has exactly one ref, the same in unified and split view.
 * So `side` + `lineNumber` is a stable anchor, for example for a review
 * comment. An added line is `new`, a removed line is `old`, and a context
 * line is `new`.
 */
export interface CodeDiffLineRef {
  /** `old` is the original file (left in split view), `new` the changed one. */
  side: CodeDiffSide;
  /** 1-based line number on `side`. */
  lineNumber: number;
  /** Whether the line was added, removed, or kept unchanged. */
  kind: 'added' | 'removed' | 'context';
  /** The line's text without its diff glyph. */
  text: string;
}

// ---------------------------------------------------------------------------
// Input
// ---------------------------------------------------------------------------

export interface InputOptions {
  before: string | null | undefined;
  after: string | null | undefined;
  patch: string | undefined;
  path: string | undefined;
  oldPath: string | undefined;
  contextLines: number | undefined;
}

/**
 * The internal file model for CodeDiff's input. A patch is read as written,
 * with `path` and `oldPath` over its header; two texts are diffed.
 */
export function readInput({
  before,
  after,
  patch,
  path,
  oldPath,
  contextLines,
}: InputOptions): DiffFile {
  if (patch == null) {
    return diffTexts({
      before: before ?? null,
      after: after ?? null,
      path,
      oldPath,
      contextLines,
    });
  }
  const entries = readUnifiedDiff(patch);
  if (entries.length > 1) {
    warnOnce(
      'code-diff:multi-file-patch',
      'CodeDiff',
      '`patch` holds more than one file, so only the first is shown. Split the text with `splitUnifiedDiff` and render one CodeDiff per file.',
    );
  }
  const read = entries[0]?.file ?? {
    oldPath: null,
    newPath: null,
    status: 'modified' as DiffFileStatus,
    isBinary: false,
    hunks: [],
  };
  // Paths that only repeat the header, as on a `splitUnifiedDiff` entry,
  // change nothing.
  if (
    (path == null || path === read.newPath) &&
    (oldPath == null || oldPath === read.oldPath)
  ) {
    return read;
  }
  const newPath = read.status === 'deleted' ? null : (path ?? read.newPath);
  // A header rename keeps its old path unless `oldPath` replaces it; any
  // other file's old path follows `path`.
  const headerOldPath =
    read.status === 'renamed' ? read.oldPath : (path ?? read.oldPath);
  const previousPath =
    read.status === 'added' ? null : (oldPath ?? headerOldPath);
  let status: DiffFileStatus = read.status;
  if (status === 'modified' || status === 'renamed') {
    status =
      previousPath != null && newPath != null && previousPath !== newPath
        ? 'renamed'
        : 'modified';
  }
  return {...read, oldPath: previousPath, newPath, status};
}

// ---------------------------------------------------------------------------
// Language inference
// ---------------------------------------------------------------------------

/**
 * The language a file's name or extension infers: a listed value first (a
 * later entry wins), then a built-in, else plain text.
 */
export function inferLanguage(
  path: string | null,
  codeLanguages: ReadonlyArray<CodeLanguage> | undefined,
): string | CodeLanguage {
  if (path == null) {
    return 'plaintext';
  }
  const fileName = path.slice(path.lastIndexOf('/') + 1);
  const dot = fileName.lastIndexOf('.');
  const extension = dot > 0 ? fileName.slice(dot + 1).toLowerCase() : null;
  return (
    listedLanguageForFile(codeLanguages, fileName, extension) ??
    (extension == null ? undefined : builtInLanguageForExtension(extension)) ??
    'plaintext'
  );
}

// ---------------------------------------------------------------------------
// Row model
// ---------------------------------------------------------------------------

export interface LineCell {
  line: DiffLine;
  ref: CodeDiffLineRef;
  tokens: TokenLine;
  /** Changed character ranges to highlight inside the line. */
  emphasis: ReadonlyArray<InlineRange>;
}

/** The control that folds a replaced block's changed lines. */
export interface ReplacedBlockFold {
  hunkIndex: number;
  /** Index of the hunk cell the fold row goes before. */
  at: number;
  /** Removed plus added lines in the block. */
  changedLines: number;
  isExpanded: boolean;
}

export interface HunkCells {
  cells: LineCell[];
  fold: ReplacedBlockFold | null;
}

export type FoldRow = {type: 'fold'; key: string; fold: ReplacedBlockFold};

export type UnifiedRow =
  | {type: 'hunk'; key: string; header: string}
  | {type: 'line'; key: string; cell: LineCell}
  | FoldRow;

export type SplitRow =
  | {type: 'hunk'; key: string; header: string}
  | {type: 'pair'; key: string; old: LineCell | null; new: LineCell | null}
  | FoldRow;

export function lineRef(line: DiffLine): CodeDiffLineRef | null {
  const isRemoved = line.kind === 'removed';
  const lineNumber = isRemoved ? line.oldLineNumber : line.newLineNumber;
  return lineNumber == null
    ? null
    : {
        side: isRemoved ? 'old' : 'new',
        lineNumber,
        kind: line.kind,
        text: line.content,
      };
}

export function refKey(ref: CodeDiffLineRef): string {
  return `${ref.side}:${ref.lineNumber}`;
}

/**
 * The caller's annotation for every line, keyed by its anchor: one
 * `renderLineAnnotation` call per line and render. Only a note that renders
 * is kept, so `hasThread && <Thread />` adds no empty row.
 */
export function collectAnnotations(
  file: DiffFile,
  renderLineAnnotation: ((ref: CodeDiffLineRef) => VNodeChild) | undefined,
): ReadonlyMap<string, VNodeChild> {
  const notes = new Map<string, VNodeChild>();
  if (renderLineAnnotation == null) {
    return notes;
  }
  for (const hunk of file.hunks) {
    for (const line of hunk.lines) {
      const ref = lineRef(line);
      if (ref != null) {
        const note = renderLineAnnotation(ref);
        if (isRenderable(note)) {
          notes.set(refKey(ref), note);
        }
      }
    }
  }
  return notes;
}

/**
 * Pair each run of removed lines with the run of added lines after it, line
 * by line, as split view pairs them. Then mark what changed inside each pair.
 */
export function addInlineEmphasis(
  cells: LineCell[],
  granularity: 'word' | 'char',
): void {
  let i = 0;
  while (i < cells.length) {
    // 界内索引：noUncheckedIndexedAccess 的打字补丁（!），零运行时变化。
    if (cells[i]!.line.kind !== 'removed') {
      i++;
      continue;
    }
    const removed: LineCell[] = [];
    const added: LineCell[] = [];
    while (i < cells.length && cells[i]!.line.kind === 'removed') {
      removed.push(cells[i++]!);
    }
    while (i < cells.length && cells[i]!.line.kind === 'added') {
      added.push(cells[i++]!);
    }
    const pairs = Math.min(removed.length, added.length);
    for (let r = 0; r < pairs; r++) {
      const ranges = diffInlineRanges(
        removed[r]!.line.content,
        added[r]!.line.content,
        granularity,
      );
      removed[r]!.emphasis = ranges.old;
      added[r]!.emphasis = ranges.new;
    }
  }
}

/**
 * Most changed lines a file shows before the reader asks for them. Rows are
 * not virtualized, and each row costs render time. A file with more changed
 * lines starts folded. Lines in replaced blocks do not count, because those
 * blocks fold on their own.
 */
export const MAX_UNFOLDED_CHANGED_LINES = 2000;

/**
 * Hunks with an annotation on one of their lines. A fold that would hide such
 * a line starts open, so a review comment is never hidden.
 */
export function findAnnotatedHunks(
  file: DiffFile,
  notes: ReadonlyMap<string, VNodeChild>,
): Set<number> {
  const hunks = new Set<number>();
  if (notes.size === 0) {
    return hunks;
  }
  file.hunks.forEach((hunk, hunkIndex) => {
    const isAnnotated = hunk.lines.some(line => {
      // A replaced block's fold keeps its context lines in view.
      if (hunk.isReplacedBlock === true && line.kind === 'context') {
        return false;
      }
      const ref = lineRef(line);
      return ref != null && notes.has(refKey(ref));
    });
    if (isAnnotated) {
      hunks.add(hunkIndex);
    }
  });
  return hunks;
}

/**
 * Tokenize a run of hunk lines with its old and new side each as continuous
 * text. Constructs that span lines (block comments, template strings) then
 * keep their paint within the run. Each line gets the tokens of the side it
 * renders from.
 */
export function tokenizeRun(
  lines: ReadonlyArray<DiffLine>,
  language: string | CodeLanguage,
): TokenLine[] {
  if (language === 'plaintext') {
    return lines.map(() => []);
  }
  const sideText = (kind: 'added' | 'removed') =>
    lines
      .filter(line => line.kind !== kind)
      .map(line => line.content)
      .join('\n');
  const oldTokens = tokenize(sideText('added'), language);
  const newTokens = tokenize(sideText('removed'), language);
  let oldIndex = 0;
  let newIndex = 0;
  return lines.map(line => {
    if (line.kind === 'removed') {
      return oldTokens[oldIndex++] ?? [];
    }
    if (line.kind === 'added') {
      return newTokens[newIndex++] ?? [];
    }
    oldIndex++;
    return newTokens[newIndex++] ?? [];
  });
}

/**
 * Build each hunk's line cells. A folded replaced block keeps only the
 * context around it, and its changed lines are not tokenized.
 */
export function buildCells(
  file: DiffFile,
  language: string | CodeLanguage,
  inlineHighlight: 'word' | 'char' | 'none',
  expandedBlocks: ReadonlySet<number>,
): HunkCells[] {
  return file.hunks.map((hunk, hunkIndex) => {
    const cells: LineCell[] = [];
    const addRun = (lines: ReadonlyArray<DiffLine>) => {
      const tokens = tokenizeRun(lines, language);
      lines.forEach((line, i) => {
        const ref = lineRef(line);
        if (ref != null) {
          cells.push({line, ref, tokens: tokens[i] ?? [], emphasis: []});
        }
      });
    };

    const changeStart =
      hunk.isReplacedBlock === true
        ? hunk.lines.findIndex(line => line.kind !== 'context')
        : -1;
    if (changeStart === -1) {
      addRun(hunk.lines);
      if (inlineHighlight !== 'none') {
        addInlineEmphasis(cells, inlineHighlight);
      }
      return {cells, fold: null};
    }

    // A replaced block's removed and added lines are not edits of each
    // other, so they get no inline highlight.
    const isExpanded = expandedBlocks.has(hunkIndex);
    const changedLines = hunk.lines.filter(
      line => line.kind !== 'context',
    ).length;
    if (isExpanded) {
      addRun(hunk.lines);
      const at = cells.findIndex(cell => cell.line.kind !== 'context');
      return {
        cells,
        fold: {hunkIndex, at, changedLines, isExpanded},
      };
    }
    // Leading and trailing context are tokenized apart: the hidden lines
    // between them can open or close a comment or a string.
    addRun(hunk.lines.slice(0, changeStart));
    const at = cells.length;
    addRun(hunk.lines.slice(changeStart + changedLines));
    return {cells, fold: {hunkIndex, at, changedLines, isExpanded}};
  });
}

export function buildUnifiedRows(file: DiffFile, cells: HunkCells[]): UnifiedRow[] {
  const rows: UnifiedRow[] = [];
  file.hunks.forEach((hunk, h) => {
    rows.push({type: 'hunk', key: `h${h}`, header: hunk.header});
    // 界内索引：cells 与 file.hunks 等长（buildCells 逐 hunk map）。
    const hunkCells = cells[h]!.cells;
    const fold = cells[h]!.fold;
    hunkCells.forEach((cell, i) => {
      if (fold != null && fold.at === i) {
        rows.push({type: 'fold', key: `h${h}f`, fold});
      }
      rows.push({type: 'line', key: `h${h}l${i}`, cell});
    });
    if (fold != null && fold.at === hunkCells.length) {
      rows.push({type: 'fold', key: `h${h}f`, fold});
    }
  });
  return rows;
}

/**
 * Pair each run of removed lines with the run of added lines that follows it,
 * row by row. Context lines appear on both sides of one row.
 */
export function buildSplitRows(file: DiffFile, cells: HunkCells[]): SplitRow[] {
  const rows: SplitRow[] = [];
  file.hunks.forEach((hunk, h) => {
    rows.push({type: 'hunk', key: `h${h}`, header: hunk.header});
    // 界内索引：cells 与 file.hunks 等长。
    const hunkCells = cells[h]!.cells;
    const fold = cells[h]!.fold;
    let i = 0;
    while (i < hunkCells.length) {
      // The fold sits where a run of changes starts or ends, never inside one.
      if (fold != null && fold.at === i) {
        rows.push({type: 'fold', key: `h${h}f`, fold});
      }
      const cell = hunkCells[i]!;
      if (cell.line.kind === 'context') {
        rows.push({type: 'pair', key: `h${h}l${i}`, old: cell, new: cell});
        i++;
        continue;
      }
      const removed: LineCell[] = [];
      const added: LineCell[] = [];
      while (i < hunkCells.length && hunkCells[i]!.line.kind === 'removed') {
        removed.push(hunkCells[i++]!);
      }
      while (i < hunkCells.length && hunkCells[i]!.line.kind === 'added') {
        added.push(hunkCells[i++]!);
      }
      const count = Math.max(removed.length, added.length);
      for (let r = 0; r < count; r++) {
        rows.push({
          type: 'pair',
          key: `h${h}l${i}r${r}`,
          old: removed[r] ?? null,
          new: added[r] ?? null,
        });
      }
    }
    if (fold != null && fold.at === hunkCells.length) {
      rows.push({type: 'fold', key: `h${h}f`, fold});
    }
  });
  return rows;
}

export interface Piece {
  start: number;
  end: number;
  type: string | null;
  isChanged: boolean;
}

/**
 * Cut a line into pieces at every syntax-token and inline-highlight boundary,
 * so each piece carries one token type and one changed/unchanged state.
 */
export function buildPieces(
  text: string,
  tokens: SyntaxToken[],
  emphasis: ReadonlyArray<InlineRange>,
): Piece[] {
  const segments: {start: number; end: number; type: string | null}[] = [];
  let cursor = 0;
  for (const token of tokens) {
    const start = Math.max(token.start, cursor);
    const end = Math.min(token.end, text.length);
    if (start > cursor) {
      segments.push({start: cursor, end: start, type: null});
    }
    if (end > start) {
      segments.push({start, end, type: token.type});
    }
    cursor = Math.max(cursor, end);
  }
  if (cursor < text.length) {
    segments.push({start: cursor, end: text.length, type: null});
  }

  const cuts = new Set<number>();
  for (const [start, end] of emphasis) {
    cuts.add(start);
    cuts.add(end);
  }
  const isChanged = (offset: number) =>
    emphasis.some(([start, end]) => offset >= start && offset < end);

  const pieces: Piece[] = [];
  for (const segment of segments) {
    let start = segment.start;
    for (let offset = segment.start + 1; offset < segment.end; offset++) {
      if (cuts.has(offset)) {
        pieces.push({
          start,
          end: offset,
          type: segment.type,
          isChanged: isChanged(start),
        });
        start = offset;
      }
    }
    pieces.push({
      start,
      end: segment.end,
      type: segment.type,
      isChanged: isChanged(start),
    });
  }
  return pieces;
}

/** Tab width of the code tables; also the widest-line measure's tab width. */
export const TAB_SIZE = 2;

/**
 * The line of `lines` likely to render widest, by its length with tabs
 * expanded and wide (East Asian, emoji) characters counted twice.
 */
export function widestLine(lines: Iterable<string>): string {
  let widest = '';
  let widestWidth = -1;
  for (const line of lines) {
    let width = 0;
    for (const char of line) {
      const code = char.codePointAt(0) ?? 0;
      width += char === '\t' ? TAB_SIZE : code >= 0x1100 ? 2 : 1;
    }
    if (width > widestWidth) {
      widest = line;
      widestWidth = width;
    }
  }
  return widest;
}

// Column widths, also used to place pinned cells and size split panes.
export const MARKER_WIDTH: Record<'classic' | 'bars' | 'none', string> = {
  classic: 'calc(1ch + var(--spacing-1) + var(--spacing-2))',
  bars: 'var(--spacing-3)',
  // The marker cell's padding, so the pinned cell never covers the code.
  none: 'calc(var(--spacing-1) + var(--spacing-2))',
};

export function gutterWidth(digits: number): string {
  return `calc(${digits}ch + 2 * var(--spacing-2))`;
}
