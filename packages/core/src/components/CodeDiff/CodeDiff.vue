<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 meta/astryx main @ c753a1b4 packages/core/src/CodeDiff/CodeDiff.tsx（2229 行）。
//
// Vue 渲染模型适配（其余逐行镜像，见 docs/parity/CodeDiff.md）：
// - React 组件内的渲染闭包 → setup 内 `h()` 函数。
// - `useMemo` → `computed`；`useState` → `shallowRef`；`useRef` → 普通变量。
//   file/block 折叠开关按「file 对象同一性」挂档，与上游一致（不是 watch 重置）。
// - 批注（renderLineAnnotation）上游每次渲染都重新收集；本组件同样走
//   「渲染期派生链」——annotations → annotatedHunks → folded → cells/rows 在
//   一条 computed 链上，批注回调捕获的外部响应式状态变化会正确级联。
// - `useInsertionEffect(ensureHighlightStyles)` → `onBeforeMount`（SSR 不运行，
//   客户端在首次挂载前注入）。
// - React `stylex.props(a, cond && b)` 的条件类组合 → cx()；动态样式
//   （columnWidth/stickyAt/maxHeight/splitRows/paneColumns）按 ADR-4
//   「类 + 内联 CSS 变量」镜像（StyleX 对普通属性的编译形态）。
// - renderLineAnnotation / endContent 是 VNodeChild props（React 兼容形态），
//   endContent 同时支持 `end-content` 插槽。

import {
  Fragment,
  computed,
  h,
  mergeProps,
  onBeforeMount,
  shallowRef,
  useAttrs,
  useId,
  useSlots,
  type CSSProperties,
  type VNode,
  type VNodeChild,
} from 'vue';

import {Button} from '../Button';
import {ensureHighlightStyles} from '../CodeBlock/highlightStyles';
import {useCollapsible} from '../Collapsible/useCollapsible';
import {Icon} from '../Icon';
import {registerEnglishFallback, useComponentTranslator} from '../../i18n';
import english from '../../i18n/generated-english/CodeDiff/CodeDiff.generated';
import {SyntaxTheme} from '../../theme/syntax';
import {Token, type TokenColor} from '../Token';
import {useScrollableArea} from '../../composables/useScrollableArea';
import {useElementRef, type MergedRefValue} from '../../composables/useMergedRefs';
import {focusOutlineProps} from '../../utils/focusOutline';
import {isRenderable} from '../../utils/isRenderable';
import {cx, themeProps, toStyle} from '../../utils';
import {VisuallyHidden} from '../VisuallyHidden';

import type {DiffFile, DiffFileStatus, DiffLine} from './diffTypes';
import type {InlineRange} from './inlineDiff';
import {
  MARKER_WIDTH,
  MAX_UNFOLDED_CHANGED_LINES,
  buildCells,
  buildPieces,
  buildSplitRows,
  buildUnifiedRows,
  collectAnnotations,
  findAnnotatedHunks,
  gutterWidth,
  inferLanguage,
  readInput,
  refKey,
  widestLine,
  type CodeDiffSide,
  type HunkCells,
  type LineCell,
  type ReplacedBlockFold,
  type SplitRow,
  type UnifiedRow,
} from './codeDiffRows';
import type {CodeDiffProps} from './CodeDiff.types';

registerEnglishFallback(english);

defineOptions({name: 'CodeDiff', inheritAttrs: false});

const props = withDefaults(defineProps<CodeDiffProps>(), {
  viewMode: 'unified',
  hasLineNumbers: true,
  isWrapped: false,
  changeIndicator: 'classic',
  inlineHighlight: 'word',
  hasChangeBackground: true,
  collapsible: true,
  language: undefined,
  codeLanguages: undefined,
  endContent: undefined,
  renderLineAnnotation: undefined,
  onLineNumberClick: undefined,
  maxHeight: undefined,
  syntaxTheme: undefined,
  elementRef: undefined,
});

const attrs = useAttrs();
const slots = useSlots();

const t = useComponentTranslator();
const bodyId = useId();

// Syncs the document's shared syntax-token stylesheet. The rules go in one
// time, before layout reads.
onBeforeMount(() => {
  ensureHighlightStyles();
});

// Memoize on the source's field values, not the object. A new object
// with the same values does not diff again. Vue 的 computed 在 props.source
// 换成同值新对象时也会失效重算，所以这里按字段值手写上游 useMemo 的
// 依赖数组语义：字段全相等时返回同一个 DiffFile（对象同一性是折叠开关
// 挂档的依据）。
// memo 用非响应式变量：命中时返回同一个 DiffFile，computed 因「值不变」
// 不再向下游传播失效（Vue computed 按 Object.is 比较返回值）。
let memoKey: {
  before: string | null | undefined;
  after: string | null | undefined;
  patch: string | undefined;
  path: string | undefined;
  oldPath: string | undefined;
  contextLines: number | undefined;
} | null = null;
let memoFile: DiffFile | null = null;
const file = computed<DiffFile>(() => {
  const source = props.source;
  const key = {
    before: source.before,
    after: source.after,
    patch: source.patch,
    path: source.path,
    oldPath: source.oldPath,
    contextLines: source.contextLines,
  };
  const prevKey = memoKey;
  if (
    prevKey != null &&
    memoFile != null &&
    prevKey.before === key.before &&
    prevKey.after === key.after &&
    prevKey.patch === key.patch &&
    prevKey.path === key.path &&
    prevKey.oldPath === key.oldPath &&
    prevKey.contextLines === key.contextLines
  ) {
    return memoFile;
  }
  const next = readInput(key);
  memoKey = key;
  memoFile = next;
  return next;
});

// The source's `path` wins. A deleted file's model keeps only its old path.
const path = computed(() => props.source.path ?? file.value.newPath ?? file.value.oldPath);
const language = computed(() => props.language ?? inferLanguage(path.value, props.codeLanguages));
const displayPath = computed(() =>
  file.value.status === 'renamed' && file.value.oldPath != null && file.value.newPath != null
    ? t('@astryx.codeDiff.renamedPath', {
        oldPath: file.value.oldPath,
        newPath: file.value.newPath,
      })
    : path.value,
);

const {
  isEnabled: isCollapsible,
  isOpen,
  toggle: toggleOpen,
} = useCollapsible({isCollapsible: () => props.collapsible});
const canCollapse = computed(() => isCollapsible && displayPath.value != null);
const isCollapsed = computed(() => canCollapse.value && !isOpen.value);

const totals = computed(() => {
  let unfoldedChangedLines = 0;
  let hasReplacedBlock = false;
  let addedCount = 0;
  let removedCount = 0;
  let maxLineNumber = 1;
  for (const hunk of file.value.hunks) {
    if (hunk.isReplacedBlock === true) {
      hasReplacedBlock = true;
    }
    for (const line of hunk.lines) {
      if (line.kind === 'added') {
        addedCount++;
      } else if (line.kind === 'removed') {
        removedCount++;
      }
      if (hunk.isReplacedBlock !== true && line.kind !== 'context') {
        unfoldedChangedLines++;
      }
      maxLineNumber = Math.max(
        maxLineNumber,
        line.oldLineNumber ?? 0,
        line.newLineNumber ?? 0,
      );
    }
  }
  return {unfoldedChangedLines, hasReplacedBlock, addedCount, removedCount, maxLineNumber};
});
const isLargeFile = computed(() => totals.value.unfoldedChangedLines > MAX_UNFOLDED_CHANGED_LINES);

// The caller's annotation for every line, collected once per render upstream.
// Here it is a computed at the head of the derivation chain: the callbacks
// can close over reactive state outside this component, and tracking those
// reads is exactly what invalidates the chain.
const notes = computed<ReadonlyMap<string, VNodeChild>>(() =>
  collectAnnotations(file.value, props.renderLineAnnotation),
);
const annotatedHunks = computed<Set<number> | null>(() =>
  isLargeFile.value || totals.value.hasReplacedBlock
    ? findAnnotatedHunks(file.value, notes.value)
    : null,
);

// A large file and a replaced block start folded unless a line they would
// hide is annotated. The reader's toggles are kept per file; a new file
// starts over.
const fileToggle = shallowRef<{file: DiffFile; isExpanded: boolean} | null>(null);
const isFileFolded = computed<boolean>(() => {
  if (!isLargeFile.value) {
    return false;
  }
  const toggle = fileToggle.value;
  return !(
    toggle?.file === file.value
      ? toggle.isExpanded
      : (annotatedHunks.value?.size ?? 0) > 0
  );
});
function toggleFile(): void {
  fileToggle.value = {file: file.value, isExpanded: isFileFolded.value};
}

const blockToggles = shallowRef<{
  file: DiffFile;
  isExpanded: ReadonlyMap<number, boolean>;
} | null>(null);
function currentBlockToggles(): ReadonlyMap<number, boolean> | null {
  const toggles = blockToggles.value;
  return toggles?.file === file.value ? toggles.isExpanded : null;
}
function isBlockExpanded(hunkIndex: number): boolean {
  return (
    currentBlockToggles()?.get(hunkIndex) ?? annotatedHunks.value?.has(hunkIndex) ?? false
  );
}
function toggleBlock(hunkIndex: number): void {
  const next = new Map(currentBlockToggles());
  next.set(hunkIndex, !isBlockExpanded(hunkIndex));
  blockToggles.value = {file: file.value, isExpanded: next};
}
const expandedBlocks = computed<ReadonlySet<number>>(() =>
  new Set(
    file.value.hunks.flatMap((hunk, hunkIndex) =>
      hunk.isReplacedBlock === true && isBlockExpanded(hunkIndex) ? [hunkIndex] : [],
    ),
  ),
);

// The row model in one consistent derivation: cells (skipped when folded),
// then the view's rows. A folded file builds no cells, so its lines are not
// tokenized; both row builders index into cells by hunk, so rows stay empty.
const model = computed<{
  cells: HunkCells[];
  unifiedRows: UnifiedRow[];
  splitRows: SplitRow[];
}>(() => {
  const folded = isFileFolded.value;
  const cells = folded
    ? []
    : buildCells(file.value, language.value, props.inlineHighlight, expandedBlocks.value);
  return {
    cells,
    unifiedRows:
      props.viewMode === 'unified' && !folded ? buildUnifiedRows(file.value, cells) : [],
    splitRows:
      props.viewMode === 'split' && !folded ? buildSplitRows(file.value, cells) : [],
  };
});

const digits = computed(() => String(totals.value.maxLineNumber).length);

// Split view's panes scroll sideways on their own, so the shared viewport
// only scrolls vertically there.
const {
  viewportRef,
  contentRef,
  getViewportProps,
  getContentProps,
} = useScrollableArea({
  axis: () => (props.viewMode === 'split' ? 'block' : 'both'),
  keyboardAccess: () => ({
    owner: 'viewport' as const,
    role: 'group' as const,
    label: displayPath.value ?? t('@astryx.codeDiff.label'),
  }),
});

// ---------------------------------------------------------------------------
// Render helpers（上游渲染闭包的 h() 直译）
// ---------------------------------------------------------------------------

function renderNode(node: VNodeChild): VNodeChild {
  return node == null || typeof node === 'boolean' ? null : node;
}

function hidden(text: VNodeChild): VNode {
  return h(VisuallyHidden, null, () => text);
}

type CellTag = 'td' | 'div';

function cellRole(tag: CellTag): {role?: 'cell'} {
  return tag === 'div' ? {role: 'cell'} : {};
}

// Unwrapped, the line numbers and the change indicator are pinned at the
// start of their scroller; these are their offsets from its edge.
function pinAt(offset: string | null): {class?: string; style?: CSSProperties} {
  if (props.isWrapped || offset == null) {
    return {};
  }
  return {
    class: 'astryx-code-diff__pinned',
    style: {'--astryx-code-diff-sticky-at': offset} as CSSProperties,
  };
}

function tint(kind: DiffLine['kind'] | undefined): string | false {
  return (
    props.hasChangeBackground &&
    (kind === 'added'
      ? 'astryx-code-diff__tint--added'
      : kind === 'removed' && 'astryx-code-diff__tint--removed')
  );
}

function renderPiece(
  text: string,
  piece: {start: number; end: number; type: string | null},
): VNode {
  const slice = text.slice(piece.start, piece.end);
  return piece.type == null
    ? h(Fragment, {key: piece.start}, [slice])
    : h('span', {key: piece.start, class: `astryx-token-${piece.type}`}, [slice]);
}

function buildSpans(
  text: string,
  tokens: LineCell['tokens'],
  emphasis: ReadonlyArray<InlineRange>,
  changeClass: string,
): string | VNode[] {
  if (text === '') {
    return '​';
  }
  if (tokens.length === 0 && emphasis.length === 0) {
    return text;
  }
  const pieces = buildPieces(text, tokens, emphasis);
  const parts: VNode[] = [];
  let i = 0;
  // 界内索引：noUncheckedIndexedAccess 的打字补丁（!），零运行时变化。
  while (i < pieces.length) {
    if (!pieces[i]!.isChanged) {
      parts.push(renderPiece(text, pieces[i]!));
      i++;
      continue;
    }
    // One highlight per changed range, holding its syntax-token spans.
    const run: VNode[] = [];
    const first = pieces[i]!.start;
    while (i < pieces.length && pieces[i]!.isChanged) {
      run.push(renderPiece(text, pieces[i]!));
      i++;
    }
    parts.push(h('span', {key: `c${first}`, class: changeClass}, run));
  }
  return parts;
}

function renderGutter(
  tag: CellTag,
  cell: LineCell | null,
  side: CodeDiffSide,
  key: string,
  pinOffset: string,
): VNodeChild {
  if (!props.hasLineNumbers) {
    return null;
  }
  const number =
    cell == null
      ? null
      : side === 'old'
        ? cell.line.oldLineNumber
        : cell.line.newLineNumber;
  const kind = cell?.line.kind;
  // Only the gutter of the line's own anchor side is a button. A context
  // line anchors to its new number, so its old number stays plain text. A
  // second button there would name a line it does not report.
  const actionRef =
    number != null && cell != null && cell.ref.side === side ? cell.ref : null;
  const pin = pinAt(pinOffset);
  return h(
    tag,
    {
      key,
      ...cellRole(tag),
      class: cx(
        'astryx-code-diff__gutter',
        pin.class,
        tint(kind),
        kind === 'added' && 'astryx-code-diff__gutter--added',
        kind === 'removed' && 'astryx-code-diff__gutter--removed',
        cell == null && 'astryx-code-diff__filler',
      ),
      style: pin.style,
    },
    actionRef != null && props.onLineNumberClick != null
      ? [
          h(
            'button',
            {
              type: 'button',
              'aria-label': t('@astryx.codeDiff.lineNumberButton', {
                side,
                line: number,
              }),
              onClick: (event: MouseEvent) => props.onLineNumberClick?.(actionRef, event),
              ...focusOutlineProps.focusVisible('astryx-code-diff__gutter-button'),
            },
            String(number),
          ),
        ]
      : number == null
        ? undefined
        : String(number),
  );
}

function renderMarker(
  tag: CellTag,
  cell: LineCell | null,
  key: string,
  pinOffset: string,
): VNodeChild {
  const kind = cell?.line.kind;
  const isChange = kind === 'added' || kind === 'removed';
  const pin = pinAt(pinOffset);
  return h(
    tag,
    {
      key,
      ...cellRole(tag),
      class: cx(
        'astryx-code-diff__marker',
        pin.class,
        tint(kind),
        kind === 'added' && 'astryx-code-diff__marker--added',
        kind === 'removed' && 'astryx-code-diff__marker--removed',
        cell == null && 'astryx-code-diff__filler',
      ),
      style: pin.style,
    },
    [
      isChange && props.changeIndicator === 'classic'
        ? h('span', {'aria-hidden': 'true'}, kind === 'added' ? '+' : '-')
        : null,
      isChange && props.changeIndicator === 'bars'
        ? h('span', {
            'aria-hidden': 'true',
            class: cx(
              'astryx-code-diff__bar',
              kind === 'added'
                ? 'astryx-code-diff__bar--added'
                : 'astryx-code-diff__bar--removed',
            ),
          })
        : null,
      // With no glyph or bar, forced colours still draw the bar, so a
      // change never reads through colour alone.
      isChange && props.changeIndicator === 'none'
        ? h('span', {
            'aria-hidden': 'true',
            class: cx(
              'astryx-code-diff__bar',
              kind === 'added'
                ? 'astryx-code-diff__bar--added'
                : 'astryx-code-diff__bar--removed',
              'astryx-code-diff__bar--when-forced',
            ),
          })
        : null,
      isChange
        ? hidden(t(kind === 'added' ? '@astryx.codeDiff.added' : '@astryx.codeDiff.removed'))
        : null,
    ],
  );
}

function renderCode(tag: CellTag, cell: LineCell | null, key: string): VNodeChild {
  const kind = cell?.line.kind;
  return h(
    tag,
    {
      key,
      ...cellRole(tag),
      class: cx(
        'astryx-code-diff__code',
        'astryx-code-diff__ltr',
        props.isWrapped && 'astryx-code-diff__code--wrapped',
        tint(kind),
        cell == null && 'astryx-code-diff__filler',
      ),
    },
    cell != null
      ? buildSpans(
          cell.line.content,
          cell.tokens,
          cell.emphasis,
          cx(
            'astryx-code-diff__change',
            kind === 'added'
              ? 'astryx-code-diff__change--added'
              : 'astryx-code-diff__change--removed',
          ),
        )
      : undefined,
  );
}

function renderFoldControl(
  changedLines: number,
  isExpanded: boolean,
  onToggle: () => void,
  isSticky: boolean,
): VNode {
  return h(
    'span',
    {
      class: cx(
        'astryx-code-diff__fold-content',
        isSticky && 'astryx-code-diff__band-sticky',
      ),
    },
    [
      h('span', null, t('@astryx.codeDiff.largeChange', {count: changedLines})),
      h(Button, {
        size: 'sm',
        variant: 'secondary',
        label: isExpanded
          ? t('@astryx.codeDiff.hideFullDiff')
          : t('@astryx.codeDiff.showFullDiff'),
        'aria-expanded': isExpanded,
        onClick: onToggle,
      }),
    ],
  );
}

function renderFold(fold: ReplacedBlockFold): VNode {
  return renderFoldControl(
    fold.changedLines,
    fold.isExpanded,
    () => toggleBlock(fold.hunkIndex),
    !props.isWrapped,
  );
}

function renderHunkText(header: string): VNode {
  return h(
    'span',
    {
      class: cx(
        'astryx-code-diff__ltr',
        !props.isWrapped && 'astryx-code-diff__band-sticky',
      ),
    },
    header,
  );
}

function annotationFor(cell: LineCell | null): VNodeChild {
  return cell == null ? null : (notes.value.get(refKey(cell.ref)) ?? null);
}

// Name every column, so a screen reader moving across a row hears which
// number is which. In split view it also hears which side's code it is in.
function columnHeader(tag: 'th' | 'div', key: string, label: string): VNode {
  return h(
    tag,
    {
      key,
      ...(tag === 'th' ? {scope: 'col'} : {role: 'columnheader'}),
      class: 'astryx-code-diff__column-header',
    },
    [hidden(label)],
  );
}

// --- unified table ---------------------------------------------------------

function renderUnified(): VNode {
  const columns = (props.hasLineNumbers ? 2 : 0) + 2;
  const gutter = gutterWidth(digits.value);
  const markerWidth = MARKER_WIDTH[props.changeIndicator];
  const markerPin = props.hasLineNumbers ? `calc(2 * ${gutter})` : '0px';
  const colProps = (width: string | undefined) => ({
    class: width != null ? 'astryx-code-diff__column-width' : undefined,
    style: width != null ? ({'--astryx-code-diff-column-width': width} as CSSProperties) : undefined,
  });
  return h(
    'table',
    {
      class: cx(
        'astryx-code-diff__table',
        props.isWrapped
          ? 'astryx-code-diff__table--wrapped'
          : 'astryx-code-diff__table--scroll',
      ),
    },
    [
      h('colgroup', null, [
        props.hasLineNumbers ? h('col', colProps(gutter)) : null,
        props.hasLineNumbers ? h('col', colProps(gutter)) : null,
        h('col', colProps(markerWidth)),
        h('col', colProps(undefined)),
      ]),
      h('thead', null, [
        h('tr', null, [
          props.hasLineNumbers
            ? columnHeader('th', 'og', t('@astryx.codeDiff.columnOldLine'))
            : null,
          props.hasLineNumbers
            ? columnHeader('th', 'ng', t('@astryx.codeDiff.columnNewLine'))
            : null,
          columnHeader('th', 'm', t('@astryx.codeDiff.columnChange')),
          columnHeader('th', 'c', t('@astryx.codeDiff.columnCode')),
        ]),
      ]),
      h(
        'tbody',
        null,
        model.value.unifiedRows.map(row => {
          if (row.type === 'hunk') {
            return h('tr', {key: row.key}, [
              h('td', {colSpan: columns, class: 'astryx-code-diff__hunk'}, [
                renderHunkText(row.header),
              ]),
            ]);
          }
          if (row.type === 'fold') {
            return h('tr', {key: row.key}, [
              h('td', {colSpan: columns, class: 'astryx-code-diff__fold'}, [
                renderFold(row.fold),
              ]),
            ]);
          }
          const note = annotationFor(row.cell);
          return h(Fragment, {key: row.key}, [
            h('tr', null, [
              renderGutter('td', row.cell, 'old', 'og', '0px'),
              renderGutter('td', row.cell, 'new', 'ng', gutter),
              renderMarker('td', row.cell, 'm', markerPin),
              renderCode('td', row.cell, 'c'),
            ]),
            isRenderable(note)
              ? h('tr', null, [
                  h('td', {colSpan: columns, class: 'astryx-code-diff__annotation'}, [
                    h('div', {class: 'astryx-code-diff__annotation-content'}, [
                      renderNode(note),
                    ]),
                  ]),
                ])
              : null,
          ]);
        }),
      ),
    ],
  );
}

// --- split panes -----------------------------------------------------------

// Unwrapped, the two panes scroll sideways in lockstep. Setting the other
// pane's scrollLeft fires a scroll event there too. The expected value it
// lands on marks that event as our own echo, so it is not mirrored back.
// Mirroring it would fight momentum scrolling on the side the reader drives.
const paneElements: Record<CodeDiffSide, HTMLElement | null> = {old: null, new: null};
let scrollEcho: {side: CodeDiffSide; left: number} | null = null;

function syncPaneScroll(side: CodeDiffSide, event: Event): void {
  const left = (event.currentTarget as HTMLElement).scrollLeft;
  if (scrollEcho != null && scrollEcho.side === side) {
    const echo = scrollEcho;
    scrollEcho = null;
    if (Math.abs(echo.left - left) < 1) {
      return;
    }
  }
  const otherSide: CodeDiffSide = side === 'old' ? 'new' : 'old';
  const other = paneElements[otherSide];
  if (other == null || Math.abs(other.scrollLeft - left) < 1) {
    return;
  }
  other.scrollLeft = left;
  scrollEcho = {side: otherSide, left: other.scrollLeft};
}

// Stable per side: a new callback ref every render would re-attach the
// pane's scroll measurement each time. Each pane is its own sideways
// scroller (one useScrollableArea instance per side).
const paneScrollable = {
  old: useScrollableArea({
    axis: 'inline',
    keyboardAccess: () => ({
      owner: 'viewport' as const,
      role: 'group' as const,
      label: t('@astryx.codeDiff.columnOldCode'),
    }),
    overscroll: 'contain' as const,
  }),
  new: useScrollableArea({
    axis: 'inline',
    keyboardAccess: () => ({
      owner: 'viewport' as const,
      role: 'group' as const,
      label: t('@astryx.codeDiff.columnNewCode'),
    }),
    overscroll: 'contain' as const,
  }),
};
const paneRefCallbacks = {
  old: (value: MergedRefValue<HTMLElement>) => {
    const element = value as HTMLElement | null;
    paneScrollable.old.viewportRef.value = element;
    paneElements.old = element;
  },
  new: (value: MergedRefValue<HTMLElement>) => {
    const element = value as HTMLElement | null;
    paneScrollable.new.viewportRef.value = element;
    paneElements.new = element;
  },
};
const paneContentRefCallbacks = {
  old: (value: MergedRefValue<HTMLElement>) => {
    paneScrollable.old.contentRef.value = value as HTMLElement | null;
  },
  new: (value: MergedRefValue<HTMLElement>) => {
    paneScrollable.new.contentRef.value = value as HTMLElement | null;
  },
};
const viewportRefCallback = (value: MergedRefValue<HTMLElement>) => {
  viewportRef.value = value as HTMLElement | null;
};
const contentRefCallback = (value: MergedRefValue<HTMLElement>) => {
  contentRef.value = value as HTMLElement | null;
};

function renderSplit(): VNode {
  const gutter = gutterWidth(digits.value);
  const markerWidth = MARKER_WIDTH[props.changeIndicator];
  const items = model.value.splitRows.map(row =>
    row.type !== 'pair'
      ? {row, oldNote: null as VNodeChild, newNote: null as VNodeChild}
      : {
          row,
          // A context line anchors to its new side, so only that side
          // carries its annotation.
          oldNote: row.old?.line.kind === 'context' ? null : annotationFor(row.old),
          newNote: annotationFor(row.new),
        },
  );
  const hasSizer = !props.isWrapped;
  const sizerText = hasSizer
    ? widestLine(model.value.cells.flatMap(hunk => hunk.cells.map(cell => cell.line.content)))
    : '';
  const rowCount =
    1 +
    (hasSizer ? 1 : 0) +
    items.reduce(
      (count, item) => count + 1 + (item.oldNote != null || item.newNote != null ? 1 : 0),
      0,
    );
  const columns = `${props.hasLineNumbers ? `${gutter} ` : ''}${markerWidth} ${
    props.isWrapped ? 'minmax(0, 1fr)' : '1fr'
  }`;
  const markerPin = props.hasLineNumbers ? gutter : '0px';

  const renderSide = (side: CodeDiffSide): VNode => {
    const isOld = side === 'old';
    const rows: VNodeChild[] = [
      h('div', {key: 'head', role: 'row', class: 'astryx-code-diff__pane-row'}, [
        props.hasLineNumbers
          ? columnHeader(
              'div',
              'g',
              t(isOld ? '@astryx.codeDiff.columnOldLine' : '@astryx.codeDiff.columnNewLine'),
            )
          : null,
        columnHeader('div', 'm', t('@astryx.codeDiff.columnChange')),
        columnHeader(
          'div',
          'c',
          t(isOld ? '@astryx.codeDiff.columnOldCode' : '@astryx.codeDiff.columnNewCode'),
        ),
      ]),
    ];
    for (const {row, oldNote, newNote} of items) {
      if (row.type === 'hunk') {
        // The new side repeats the header for its own table's readers but
        // shows only the band.
        rows.push(
          h('div', {key: row.key, role: 'row', class: 'astryx-code-diff__pane-row'}, [
            h(
              'div',
              {
                role: 'cell',
                class: cx(
                  'astryx-code-diff__hunk',
                  'astryx-code-diff__pane-span',
                  // A side is half as wide as the unified header's row.
                  props.isWrapped && 'astryx-code-diff__code--wrapped',
                ),
              },
              isOld
                ? [renderHunkText(row.header)]
                : [
                    // Takes the same width as the old side's header. So a
                    // header wider than the code widens both panes alike,
                    // and they still scroll in lockstep.
                    h(
                      'span',
                      {
                        'aria-hidden': 'true',
                        class: cx('astryx-code-diff__ltr', 'astryx-code-diff__invisible'),
                      },
                      row.header,
                    ),
                    hidden(row.header),
                  ],
            ),
          ]),
        );
        continue;
      }
      if (row.type === 'fold') {
        // Only the old side holds the control; the new side keeps its row
        // as tall and gives its own table's readers the label.
        rows.push(
          h('div', {key: row.key, role: 'row', class: 'astryx-code-diff__pane-row'}, [
            h(
              'div',
              {
                role: 'cell',
                class: cx(
                  'astryx-code-diff__fold',
                  'astryx-code-diff__pane-span',
                  props.isWrapped && 'astryx-code-diff__code--wrapped',
                ),
              },
              isOld
                ? [renderFold(row.fold)]
                : [
                    h(
                      'span',
                      {'aria-hidden': 'true', class: 'astryx-code-diff__invisible'},
                      [renderFold(row.fold)],
                    ),
                    hidden(
                      t('@astryx.codeDiff.largeChange', {count: row.fold.changedLines}),
                    ),
                  ],
            ),
          ]),
        );
        continue;
      }
      const cell = isOld ? row.old : row.new;
      rows.push(
        h(
          'div',
          {
            key: row.key,
            role: 'row',
            // The empty half of an unpaired change is spacing, not a line.
            'aria-hidden': cell == null ? true : undefined,
            class: 'astryx-code-diff__pane-row',
          },
          [
            renderGutter('div', cell, side, 'g', '0px'),
            renderMarker('div', cell, 'm', markerPin),
            renderCode('div', cell, 'c'),
          ],
        ),
      );
      if (oldNote != null || newNote != null) {
        const note = isOld ? oldNote : newNote;
        rows.push(
          h(
            'div',
            {
              key: `${row.key}n`,
              role: 'row',
              'aria-hidden': note == null ? true : undefined,
              class: 'astryx-code-diff__pane-row',
            },
            [
              h(
                'div',
                {
                  role: 'cell',
                  class: cx('astryx-code-diff__annotation', 'astryx-code-diff__pane-span'),
                },
                isRenderable(note)
                  ? [h('div', {class: 'astryx-code-diff__annotation-content'}, [renderNode(note)])]
                  : undefined,
              ),
            ],
          ),
        );
      }
    }
    if (hasSizer) {
      rows.push(
        h('div', {key: 'sizer', 'aria-hidden': 'true', class: 'astryx-code-diff__pane-row'}, [
          h(
            'div',
            {
              class: cx(
                'astryx-code-diff__code',
                'astryx-code-diff__ltr',
                'astryx-code-diff__sizer',
              ),
            },
            sizerText,
          ),
        ]),
      );
    }

    // One side of split view: a sideways scroller (keyboard-reachable once
    // it overflows) around that side's ARIA table. Contained sideways
    // overscroll: no back/forward swipe and no scroll chaining while a
    // reader scrolls a pane's code.
    const pane = paneScrollable[side];
    return h(
      'div',
      {
        key: side,
        ...pane.getViewportProps({
          class: cx(
            'astryx-code-diff__pane',
            isOld ? 'astryx-code-diff__pane--old' : 'astryx-code-diff__pane--new',
          ),
          onScroll: hasSizer ? (event: Event) => syncPaneScroll(side, event) : undefined,
        }),
        ref: paneRefCallbacks[side],
      },
      [
        h(
          'div',
          {
            role: 'table',
            ...pane.getContentProps({
              class: cx(
                'astryx-code-diff__table',
                'astryx-code-diff__pane-table',
                props.isWrapped
                  ? 'astryx-code-diff__pane-table--wrapped'
                  : 'astryx-code-diff__pane-table--scroll',
                'astryx-code-diff__pane-columns',
              ),
              style: {'--astryx-code-diff-pane-columns': columns} as CSSProperties,
            }),
            ref: paneContentRefCallbacks[side],
          },
          rows,
        ),
      ],
    );
  };

  return h(
    'div',
    {
      class: cx('astryx-code-diff__split', 'astryx-code-diff__split-rows'),
      style: {'--astryx-code-diff-split-rows': `repeat(${rowCount}, auto)`} as CSSProperties,
    },
    [renderSide('old'), renderSide('new')],
  );
}

// --- body ------------------------------------------------------------------

function renderBody(): VNodeChild {
  if (file.value.isBinary) {
    return h('div', {class: 'astryx-code-diff__message'}, t('@astryx.codeDiff.binary'));
  }
  if (file.value.hunks.length === 0) {
    return h('div', {class: 'astryx-code-diff__message'}, t('@astryx.codeDiff.noChanges'));
  }
  // The fold row stays first whether the file is folded or not, so its
  // button keeps focus when it toggles.
  const maxHeightValue =
    props.maxHeight != null
      ? typeof props.maxHeight === 'number'
        ? `${props.maxHeight}px`
        : props.maxHeight
      : null;
  const viewportProps = getViewportProps({
    class: cx(
      'astryx-code-diff__viewport',
      maxHeightValue != null && 'astryx-code-diff__max-height',
    ),
    style:
      maxHeightValue != null
        ? ({'--astryx-code-diff-max-height': maxHeightValue} as CSSProperties)
        : undefined,
  });
  const folded = isFileFolded.value;
  return [
    isLargeFile.value
      ? h('div', {class: 'astryx-code-diff__fold'}, [
          renderFoldControl(totals.value.unfoldedChangedLines, !folded, toggleFile, false),
        ])
      : null,
    !folded
      ? h('div', {...viewportProps, ref: viewportRefCallback}, [
          h('div', {...getContentProps(), ref: contentRefCallback}, [
            props.viewMode === 'split' ? renderSplit() : renderUnified(),
          ]),
        ])
      : null,
  ];
}

// --- header ----------------------------------------------------------------

// File status is a category of change, not an alert, so it is a coloured
// Token rather than a status Badge.
const STATUS_COLORS: Partial<Record<DiffFileStatus, TokenColor>> = {
  added: 'green',
  deleted: 'red',
  renamed: 'blue',
};

function endContentValue(): VNodeChild {
  const slotContent = slots['end-content']?.();
  if (slotContent != null && slotContent.length > 0) {
    return slotContent;
  }
  return renderNode(props.endContent);
}

function renderHeader(): VNodeChild {
  const endContent = endContentValue();
  if (displayPath.value == null && !isRenderable(endContent)) {
    return null;
  }
  const pathEl = h(
    'span',
    mergeProps(themeProps('code-diff-path'), {
      class: cx('astryx-code-diff__path', 'astryx-code-diff__ltr'),
    }),
    displayPath.value ?? undefined,
  );
  const statusColor = STATUS_COLORS[file.value.status];
  const statusLabel =
    file.value.status === 'added'
      ? t('@astryx.codeDiff.statusAdded')
      : file.value.status === 'deleted'
        ? t('@astryx.codeDiff.statusDeleted')
        : file.value.status === 'renamed'
          ? t('@astryx.codeDiff.statusRenamed')
          : null;
  const {addedCount, removedCount} = totals.value;
  return h(
    'div',
    mergeProps(themeProps('code-diff-header'), {
      class: cx('astryx-code-diff__header', !isCollapsed.value && 'astryx-code-diff__header--divider'),
    }),
    [
      canCollapse.value
        ? h(
            'button',
            {
              type: 'button',
              'aria-expanded': !isCollapsed.value,
              'aria-controls': bodyId,
              onClick: toggleOpen,
              ...focusOutlineProps.focusVisible('astryx-code-diff__toggle'),
            },
            [
              // The collapsed chevron points toward the inline end, so it
              // mirrors in RTL. The glyph's own transform holds the rotation,
              // so the mirror sits on this box. Rotated down, the mirrored
              // glyph still points down.
              h('span', {class: 'astryx-code-diff__chevron'}, [
                h(Icon, {
                  icon: 'chevronRight',
                  size: 'xsm',
                  color: 'inherit',
                  class: cx(
                    'astryx-code-diff__chevron-icon',
                    !isCollapsed.value && 'astryx-code-diff__chevron-icon--expanded',
                  ),
                }),
              ]),
              pathEl,
            ],
          )
        : pathEl,
      statusColor != null && statusLabel != null
        ? h(Token, {size: 'sm', color: statusColor, label: statusLabel})
        : null,
      addedCount > 0 || removedCount > 0
        ? h('span', {class: cx('astryx-code-diff__stats', 'astryx-code-diff__ltr')}, [
            h(
              'span',
              {'aria-hidden': 'true', class: 'astryx-code-diff__stat--added'},
              t('@astryx.codeDiff.addedCount', {count: addedCount}),
            ),
            h(
              'span',
              {'aria-hidden': 'true', class: 'astryx-code-diff__stat--removed'},
              t('@astryx.codeDiff.removedCount', {count: removedCount}),
            ),
            hidden(
              t('@astryx.codeDiff.stats', {added: addedCount, removed: removedCount}),
            ),
          ])
        : null,
      isRenderable(endContent)
        ? h('div', {class: 'astryx-code-diff__end-content'}, [endContent])
        : null,
    ],
  );
}

// --- root ------------------------------------------------------------------

const rootEl = shallowRef<HTMLDivElement | null>(null);
defineExpose({
  get el() {
    return rootEl.value;
  },
});
useElementRef(() => rootEl.value, () => props.elementRef);
const rootRefCallback = (value: MergedRefValue<HTMLDivElement>) => {
  rootEl.value = value as HTMLDivElement | null;
};

function renderRoot(): VNodeChild {
  const root = h(
    'div',
    mergeProps(
      themeProps('code-diff', {viewMode: props.viewMode}),
      {
        class: cx(props.className),
        style: toStyle(props.xstyle),
        ref: rootRefCallback,
      },
      attrs,
    ),
    [
      renderHeader(),
      h(
        'div',
        {id: bodyId, hidden: isCollapsed.value},
        isCollapsed.value ? undefined : (renderBody() as VNodeChild[]),
      ),
    ],
  );
  return props.syntaxTheme
    ? h(SyntaxTheme, {theme: props.syntaxTheme}, {default: () => root})
    : root;
}
</script>

<template>
  <component :is="renderRoot" />
</template>

<style>
/* 官方 stylex.create 声明的逐条翻译（值逐字复制；动态样式为「类 + 内联变量」形态）。
   根/头部/路径的官方样式落在稳定契约类 .astryx-code-diff / .astryx-code-diff-header /
   .astryx-code-diff-path 上（与主题层目标一致）；内部零件用 astryx-code-diff__<part>
   与 astryx-code-diff--<modifier>。 */
@layer astryx-base {
  .astryx-code-diff__chevron:is([dir="rtl"] *) { transform: scaleX(-1); }
  .astryx-code-diff {
    display: flex;
    flex-direction: column;
    min-width: 0;
    overflow: hidden;
    /* The pinned cells' z-index stacks inside the CodeDiff, never against
       the host page (a sticky page header stays on top). */
    isolation: isolate;
    border-radius: var(--radius-element);
    border-width: var(--border-width);
    border-style: solid;
    border-color: var(--color-border);
    background-color: var(--color-syntax-background);
  }
  .astryx-code-diff-header {
    display: flex;
    align-items: center;
    gap: var(--spacing-2);
    min-width: 0;
    padding-block: var(--spacing-2);
    padding-inline: var(--spacing-3);
    background-color: var(--color-background-surface);
    color: var(--color-text-primary);
    font-size: var(--text-supporting-size);
    line-height: var(--text-supporting-leading);
  }
  .astryx-code-diff__header--divider {
    border-bottom-width: var(--border-width);
    border-bottom-style: solid;
    border-bottom-color: var(--color-border);
  }
  .astryx-code-diff__toggle {
    display: flex;
    align-items: center;
    gap: var(--spacing-1);
    min-width: 0;
    padding: 0;
    border-width: 0;
    border-style: none;
    border-radius: var(--radius-element);
    background-color: transparent;
    color: inherit;
    font: inherit;
    text-align: start;
    cursor: pointer;
  }
  .astryx-code-diff__toggle:is(:disabled, [aria-disabled='true']) {
    cursor: default;
  }
  .astryx-code-diff__chevron {
    display: inline-flex;
    flex-shrink: 0;
    color: var(--color-icon-secondary);
  }
  /* On the chevron's Icon: the glyph is the element that rotates and the
     element a theme targets, so one selector reaches both. */
  .astryx-code-diff__chevron-icon {
    transition-property: transform;
    transition-duration: var(--duration-fast);
    transition-timing-function: var(--ease-standard);
  }
  @media (prefers-reduced-motion: reduce) {
    .astryx-code-diff__chevron-icon {
      transition-duration: 0s;
    }
  }
  .astryx-code-diff__chevron-icon--expanded {
    transform: rotate(90deg);
  }
  .astryx-code-diff-path {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-family: var(--font-family-code);
    font-weight: var(--font-weight-medium);
  }
  .astryx-code-diff__stats {
    display: inline-flex;
    gap: var(--spacing-1);
    flex-shrink: 0;
    font-family: var(--font-family-code);
  }
  .astryx-code-diff__stat--added {
    color: var(--color-text-green);
  }
  .astryx-code-diff__stat--removed {
    color: var(--color-text-red);
  }
  .astryx-code-diff__end-content {
    display: flex;
    align-items: center;
    gap: var(--spacing-2);
    margin-inline-start: auto;
    flex-shrink: 0;
  }
  /* The hunk area reads left-to-right in every page direction, as code
     editors do. Line numbers stay on the left, and a line wider than the
     viewer opens at its start. Under RTL a mirrored table would open scrolled
     to the lines' ends, cutting off every line's start. */
  .astryx-code-diff__viewport {
    min-width: 0;
    direction: ltr;
  }
  .astryx-code-diff__max-height {
    max-height: var(--astryx-code-diff-max-height);
  }
  .astryx-code-diff__message {
    padding-block: var(--spacing-3);
    padding-inline: var(--spacing-4);
    color: var(--color-syntax-punctuation);
    font-size: var(--text-supporting-size);
    line-height: var(--text-supporting-leading);
  }
  .astryx-code-diff__table {
    border-collapse: collapse;
    border-spacing: 0;
    font-family: var(--font-family-code);
    font-size: var(--text-code-size);
    line-height: var(--text-code-leading);
    color: var(--color-syntax-variable);
    tab-size: 2;
  }
  .astryx-code-diff__table--scroll {
    width: max-content;
    min-width: 100%;
  }
  .astryx-code-diff__table--wrapped {
    width: 100%;
    table-layout: fixed;
  }
  .astryx-code-diff__column-width {
    width: var(--astryx-code-diff-column-width);
  }
  .astryx-code-diff__gutter {
    padding-block: 0;
    padding-inline: var(--spacing-2);
    text-align: end;
    vertical-align: top;
    white-space: nowrap;
    user-select: none;
    color: var(--color-syntax-punctuation);
  }
  .astryx-code-diff__gutter--added {
    color: var(--color-syntax-added-marker);
  }
  .astryx-code-diff__gutter--removed {
    color: var(--color-syntax-removed-marker);
  }
  .astryx-code-diff__gutter-button {
    display: inline;
    /* The press band below is positioned against the button. */
    position: relative;
    padding: 0;
    margin: 0;
    border-width: 0;
    border-style: none;
    border-radius: var(--radius-element);
    background-color: transparent;
    color: inherit;
    font: inherit;
    cursor: pointer;
    text-decoration-line: none;
  }
  .astryx-code-diff__gutter-button:is(:disabled, [aria-disabled='true']) {
    cursor: default;
  }
  .astryx-code-diff__gutter-button:hover:where(:not(:disabled, [aria-disabled='true'])) {
    text-decoration-line: underline;
  }
  /* An invisible band gives a narrow line number a press area at least
     24px wide. The band keeps the row height, so it takes no presses
     from other rows. */
  .astryx-code-diff__gutter-button::before {
    content: '';
    position: absolute;
    inset-block: 0;
    inset-inline: min(0px, calc((100% - 24px) / 2));
  }
  .astryx-code-diff__marker {
    position: relative;
    padding-block: 0;
    padding-inline-start: var(--spacing-1);
    padding-inline-end: var(--spacing-2);
    vertical-align: top;
    white-space: pre;
    user-select: none;
    color: var(--color-syntax-punctuation);
  }
  /* The bar sits at the start of the indicator column, beside the code.
     Added lines get a solid bar, removed lines a dashed one, so the two read
     apart without relying on colour. Forced colors drop background colours
     and gradients, so there the bar paints as a border of the same width. */
  .astryx-code-diff__bar {
    position: absolute;
    inset-block: 0;
    inset-inline-start: 0;
    box-sizing: border-box;
    width: calc(3 * var(--border-width));
  }
  @media (forced-colors: active) {
    .astryx-code-diff__bar {
      border-inline-start-width: calc(3 * var(--border-width));
      border-inline-start-color: CanvasText;
    }
  }
  .astryx-code-diff__bar--added {
    background-color: var(--color-syntax-added-marker);
  }
  @media (forced-colors: active) {
    .astryx-code-diff__bar--added {
      border-inline-start-style: solid;
    }
  }
  .astryx-code-diff__bar--removed {
    background-image: repeating-linear-gradient(
      to bottom,
      var(--color-syntax-removed-marker) 0 calc(2 * var(--border-width)),
      transparent calc(2 * var(--border-width)) calc(4 * var(--border-width))
    );
  }
  @media (forced-colors: active) {
    .astryx-code-diff__bar--removed {
      border-inline-start-style: dashed;
    }
  }
  /* With no indicator, only the row tint, if any, marks a change on screen.
     Forced colors drop the tint, so the bar shows there, tinted or not. */
  .astryx-code-diff__bar--when-forced {
    display: none;
  }
  @media (forced-colors: active) {
    .astryx-code-diff__bar--when-forced {
      display: block;
    }
  }
  /* Line numbers and change indicators stay put while unwrapped code scrolls
     sideways. They paint the syntax background under their tint so scrolled
     code does not show through. */
  .astryx-code-diff__pinned {
    position: sticky;
    z-index: 1;
    background-color: var(--color-syntax-background);
    inset-inline-start: var(--astryx-code-diff-sticky-at);
  }
  .astryx-code-diff__marker--added {
    color: var(--color-syntax-added-marker);
  }
  .astryx-code-diff__marker--removed {
    color: var(--color-syntax-removed-marker);
  }
  /* Code, hunk headers, paths, and counts read left-to-right in every page
     direction. */
  .astryx-code-diff__ltr {
    direction: ltr;
    unicode-bidi: isolate;
  }
  .astryx-code-diff__code {
    text-align: start;
    padding-block: 0;
    padding-inline-start: 0;
    padding-inline-end: var(--spacing-4);
    vertical-align: top;
    white-space: pre;
  }
  /* Break at spaces first, and inside a token only when a word cannot fit. */
  .astryx-code-diff__code--wrapped {
    white-space: pre-wrap;
    word-break: normal;
    overflow-wrap: anywhere;
    /* Text inside reads this value, so its long words wrap the same way. */
    --_astryx-text-overflow-wrap: anywhere;
  }
  /* Row tints are a background-image layer so a pinned (sticky) cell can lay
     them over an opaque syntax background. */
  .astryx-code-diff__tint--added {
    background-image: linear-gradient(var(--color-syntax-added), var(--color-syntax-added));
  }
  .astryx-code-diff__tint--removed {
    background-image: linear-gradient(var(--color-syntax-removed), var(--color-syntax-removed));
  }
  /* The changed words of a paired line: two more layers of the row tint. So
     a syntax theme's tint styles both, and the words stand out with or
     without the row tint under them. */
  .astryx-code-diff__change {
    border-radius: var(--radius-inner);
    box-decoration-break: clone;
  }
  .astryx-code-diff__change--added {
    background-color: var(--color-syntax-added);
    background-image: linear-gradient(var(--color-syntax-added), var(--color-syntax-added));
  }
  .astryx-code-diff__change--removed {
    background-color: var(--color-syntax-removed);
    background-image: linear-gradient(var(--color-syntax-removed), var(--color-syntax-removed));
  }
  /* The empty half of a split row whose other side has no counterpart. */
  .astryx-code-diff__filler {
    background-color: var(--color-syntax-diff-header);
  }
  .astryx-code-diff__hunk {
    padding-block: var(--spacing-1);
    padding-inline: var(--spacing-3);
    text-align: start;
    background-color: var(--color-syntax-diff-header);
    color: var(--color-syntax-punctuation);
    white-space: pre;
    border-block-width: var(--border-width);
    border-block-style: solid;
    border-block-color: var(--color-border);
  }
  .astryx-code-diff__fold {
    padding-block: var(--spacing-2);
    padding-inline: var(--spacing-3);
    text-align: start;
    background-color: var(--color-syntax-diff-header);
    color: var(--color-syntax-punctuation);
    font-family: var(--font-family-body);
    font-size: var(--text-supporting-size);
    line-height: var(--text-supporting-leading);
    border-block-width: var(--border-width);
    border-block-style: solid;
    border-block-color: var(--color-border);
  }
  .astryx-code-diff__fold-content {
    display: inline-flex;
    align-items: center;
    flex-wrap: wrap;
    gap: var(--spacing-3);
  }
  /* Unwrapped, the header text stays at the visible start while the code
     scrolls. */
  .astryx-code-diff__band-sticky {
    position: sticky;
    inset-inline-start: var(--spacing-3);
  }
  /* Split view: two panes in one grid. Each pane spans every row track and
     shares them through `subgrid`. So a row is as tall as its taller side
     (wrapped code, an annotation), while each pane scrolls sideways alone. */
  .astryx-code-diff__split {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  }
  .astryx-code-diff__split-rows {
    grid-template-rows: var(--astryx-code-diff-split-rows);
  }
  .astryx-code-diff__pane {
    display: grid;
    grid-row: 1 / -1;
    grid-template-rows: subgrid;
    grid-template-columns: minmax(0, 1fr);
    min-width: 0;
  }
  .astryx-code-diff__pane--old {
    grid-column: 1;
    border-inline-end-width: var(--border-width);
    border-inline-end-style: solid;
    border-inline-end-color: var(--color-border);
  }
  .astryx-code-diff__pane--new {
    grid-column: 2;
  }
  .astryx-code-diff__pane-table {
    display: grid;
    grid-row: 1 / -1;
    grid-template-rows: subgrid;
  }
  .astryx-code-diff__pane-table--scroll {
    width: max-content;
    min-width: 100%;
  }
  .astryx-code-diff__pane-table--wrapped {
    width: 100%;
  }
  .astryx-code-diff__pane-columns {
    grid-template-columns: var(--astryx-code-diff-pane-columns);
  }
  .astryx-code-diff__pane-row {
    display: grid;
    grid-column: 1 / -1;
    grid-template-columns: subgrid;
  }
  .astryx-code-diff__pane-span {
    grid-column: 1 / -1;
  }
  .astryx-code-diff__invisible {
    visibility: hidden;
  }
  /* Unwrapped split view: a zero-height, invisible row in both panes holding
     the widest line of either side. Both code columns, and so both scroll
     widths, then match, and the panes can scroll in lockstep. */
  .astryx-code-diff__sizer {
    grid-column: -2 / -1;
    height: 0;
    visibility: hidden;
    pointer-events: none;
  }
  /* Column headers exist for assistive technology only: their text is
     visually hidden, so the header row takes no height. */
  .astryx-code-diff__column-header {
    padding: 0;
    border-width: 0;
  }
  /* Annotation cells stay left-to-right like the rest of the hunk area, so
     they start at its visible left edge and the split divider stays put. */
  .astryx-code-diff__annotation {
    padding-block: var(--spacing-2);
    padding-inline: var(--spacing-3);
    vertical-align: top;
    white-space: normal;
    font-family: var(--font-family-body);
    font-size: var(--text-body-size);
    line-height: var(--text-body-leading);
    color: var(--color-text-primary);
    background-color: var(--color-background-surface);
    border-block-width: var(--border-width);
    border-block-style: solid;
    border-block-color: var(--color-border);
  }
  /* The caller's content (review comments) reads in the page's direction.
     Its row stays in the left-to-right hunk area and scrolls with the code,
     as in a code editor. Inline-size containment keeps the content out of
     the table's max-content width. So a long comment wraps within the width
     the code sets instead of widening the table, and long unbroken words
     wrap too. */
  .astryx-code-diff__annotation-content:is([dir='rtl'] *) {
    direction: rtl;
  }
  .astryx-code-diff__annotation-content {
    overflow-wrap: anywhere;
    /* Text inside reads this value, so its long words wrap the same way. */
    --_astryx-text-overflow-wrap: anywhere;
    contain: inline-size;
  }
}
</style>
