// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Core/CodeDiff in Astryx Storybook main @ c753a1b4 (MIT).

import {defineComponent, h, ref, type VNodeChild} from 'vue';
import {Button, Card, CheckboxInput, CodeDiff, HStack, splitUnifiedDiff, StackItem, Text, VStack,
  type CodeDiffLineRef, type CodeDiffProps, type CodeDiffSource} from '@syntrofic/core';
import {CHANGE_SET, LONG_LINES, TOTAL} from './codeDiffStoryData';
import type {Fixture} from './storyCatalog';

/** 上游 meta decorators：`<div style={{maxWidth: 1080, padding: 16}}>`，
 *  story decorators 再包一层 maxWidth/dir。 */
function padded(children: VNodeChild, maxWidth?: number, dir?: 'rtl') {
  return h('div', {style: {maxWidth: '1080px', padding: '16px'}}, [
    maxWidth == null ? children : h('div', {dir, style: {maxWidth: `${maxWidth}px`}}, [children]),
  ]);
}

const displayControls = {
  viewMode: ['unified', 'split'],
  changeIndicator: ['classic', 'bars', 'none'],
  inlineHighlight: ['word', 'char', 'none'],
} as const;
const booleanControls = ['hasChangeBackground', 'hasLineNumbers', 'isWrapped'] as const;

function story(name: string, setup: (args: Record<string, unknown>) => () => VNodeChild): Fixture {
  return {
    name,
    layout: 'padded',
    argOptions: displayControls,
    fullscreenArgs: [...booleanControls],
    view: defineComponent({
      inheritAttrs: false,
      setup(_props, {attrs}) {
        const render = setup(attrs);
        return () => padded(render());
      },
    }),
  };
}

/** 上游「args + 可选 decorator」形态 stories 的公共骨架：
 *  可序列化 args 进 props（画布覆盖入口），source 与函数嵌进 view。 */
function diff(name: string, args: Partial<CodeDiffProps> = {}, maxWidth?: number, dir?: 'rtl'): Fixture {
  const {source, ...rest} = args;
  const serializable = Object.fromEntries(Object.entries(rest).filter(([_key, value]) => typeof value !== 'function'));
  return {
    name,
    layout: 'padded',
    props: serializable,
    argOptions: displayControls,
    fullscreenArgs: [...booleanControls, ...(args.maxHeight === undefined ? [] : ['maxHeight'])],
    view: defineComponent({
      inheritAttrs: false,
      setup(_props, {attrs}) {
        return () => padded(h(CodeDiff, {source: source ?? TOTAL, ...rest, ...attrs}), maxWidth, dir);
      },
    }),
  };
}

/** One file, unified view (the default). */
const Default = diff('Default');

/** Old file on the left, new file on the right. */
const Split = diff('Split', {viewMode: 'split'});

/**
 * Unwrapped split view with lines wider than their side. The split stays
 * fixed, both sides scroll sideways together, and line numbers and change
 * bars stay pinned.
 */
const SplitIndependentScroll = diff('SplitIndependentScroll', {
  source: LONG_LINES,
  viewMode: 'split',
  changeIndicator: 'bars',
}, 960);

/**
 * Every display option, as on diffs.com: how changes are marked, whether rows
 * are tinted, how finely changed text is highlighted, wrapping, and line
 * numbers.
 */
const DisplayOptions = diff('DisplayOptions', {
  viewMode: 'split',
  changeIndicator: 'bars',
  inlineHighlight: 'word',
  hasChangeBackground: true,
  isWrapped: false,
  hasLineNumbers: true,
});

/** Bars and word highlighting on plain rows: no change tint. */
const NoBackground = diff('NoBackground', {changeIndicator: 'bars', hasChangeBackground: false});

/** Character-level highlighting with classic +/− glyphs. */
const CharacterHighlight = diff('CharacterHighlight', {inlineHighlight: 'char'});

/** Long lines wrap instead of scrolling. */
const Wrapped = diff('Wrapped', {viewMode: 'split', isWrapped: true}, 720);

/**
 * A right-to-left page with lines wider than the viewer. The hunk area stays
 * left-to-right like a code editor, so every line opens at its start. The file
 * header and comment text follow the page. Comment rows belong to the code
 * layout. Each comment reads from its side's right edge and, like the code
 * beside it, may need a horizontal scroll to bring into view.
 */
const RightToLeft = diff('RightToLeft', {
  source: LONG_LINES,
  viewMode: 'split',
  renderLineAnnotation: line => {
    if (line.side === 'old' && line.lineNumber === 2) {
      return h(Text, {type: 'body'}, () => 'كان الخصم لا يتحقق من تاريخ الانتهاء.');
    }
    if (line.side === 'new' && line.lineNumber === 2) {
      return h(Text, {type: 'body'}, () => 'تحقق من تاريخ انتهاء الخصم قبل الدمج.');
    }
    return null;
  },
}, 960, 'rtl');

/**
 * A whole `git diff`: `splitUnifiedDiff` returns one patch per file, and each
 * file gets its own CodeDiff, incl. added, renamed, and binary files.
 */
const MultiFilePatch = story('MultiFilePatch', args => {
  const files = splitUnifiedDiff(CHANGE_SET);
  return () => h(VStack, {gap: 3}, {default: () =>
    files.map(file => h(CodeDiff, {
      key: file.path ?? file.oldPath,
      source: file as CodeDiffSource,
      viewMode: args.viewMode as CodeDiffProps['viewMode'],
      changeIndicator: args.changeIndicator as CodeDiffProps['changeIndicator'],
      inlineHighlight: args.inlineHighlight as CodeDiffProps['inlineHighlight'],
    })),
  });
});

/** Two versions of a text, passed as `source={{before, after}}`. */
const FromTwoTexts = diff('FromTwoTexts', {
  source: {
    path: 'config/flags.yaml',
    before: [
      'flags:',
      '  checkout_v2: false',
      '  dark_mode: true',
      '  search_suggestions: false',
      '  # owner: payments',
      '  retries: 3',
    ].join('\n'),
    after: [
      'flags:',
      '  checkout_v2: true',
      '  dark_mode: true',
      '  search_suggestions: false',
      '  # owner: payments',
      '  retries: 5',
      '  timeout_ms: 2000',
    ].join('\n'),
  },
});

/**
 * A rewrite too large to compare line by line: the changed lines fold behind a
 * labeled control until the reader shows them.
 */
const LargeChange = diff('LargeChange', {
  source: {
    path: 'src/generated/schema.ts',
    before: [
      '// Generated file. Do not edit.',
      ...Array.from(
        {length: 6000},
        (_, i) => `export const field${i} = 'v1-${i}';`,
      ),
      'export default {};',
    ].join('\n'),
    after: [
      '// Generated file. Do not edit.',
      ...Array.from(
        {length: 6000},
        (_, i) => `export const field${i} = 'v2-${i}';`,
      ),
      'export default {};',
    ].join('\n'),
  },
});

/** File header actions: a "Viewed" checkbox that also folds the file away. */
const ViewedToggle = story('ViewedToggle', args => {
  const isViewed = ref(false);
  const isOpen = ref(true);
  return () => h(CodeDiff, {
    source: TOTAL,
    ...args,
    collapsible: {
      isOpen: isOpen.value,
      onOpenChange: (open: boolean) => { isOpen.value = open; },
    },
    endContent: h(CheckboxInput, {
      label: 'Viewed',
      value: isViewed.value,
      onChange: (checked: boolean) => {
        isViewed.value = checked;
        isOpen.value = !checked;
      },
    }),
  });
});

interface Comment {
  id: number;
  side: CodeDiffLineRef['side'];
  lineNumber: number;
}

/**
 * Review comments: click a line number to open a comment under that line.
 * Anchors (side + lineNumber) stay put when switching view modes.
 */
const ReviewComments = story('ReviewComments', args => {
  const viewMode = ref<'unified' | 'split'>('unified');
  const comments = ref<Comment[]>([{id: 1, side: 'new', lineNumber: 13}]);
  return () => h(VStack, {gap: 3}, {default: () => [
    h(HStack, {gap: 2, vAlign: 'center'}, {default: () => [
      h(StackItem, {size: 'fill'}, {default: () =>
        h(Text, {type: 'supporting', color: 'secondary'}, () => 'Click a line number to add a comment.'),
      }),
      h(Button, {
        label: viewMode.value === 'unified' ? 'Split view' : 'Unified view',
        variant: 'secondary',
        onClick: () => { viewMode.value = viewMode.value === 'unified' ? 'split' : 'unified'; },
      }),
    ]}),
    h(CodeDiff, {
      source: TOTAL,
      ...args,
      viewMode: viewMode.value,
      onLineNumberClick: (line: CodeDiffLineRef) => {
        comments.value = [...comments.value, {id: Date.now(), side: line.side, lineNumber: line.lineNumber}];
      },
      renderLineAnnotation: (line: CodeDiffLineRef) => {
        const here = comments.value.filter(comment =>
          comment.side === line.side && comment.lineNumber === line.lineNumber);
        if (here.length === 0) {
          return null;
        }
        return h(VStack, {gap: 2}, {default: () =>
          here.map(comment => h(Card, {key: comment.id}, {default: () =>
            h(HStack, {gap: 2, vAlign: 'center'}, {default: () => [
              h(StackItem, {size: 'fill'}, {default: () =>
                h(Text, null, () => `Comment on ${comment.side} line ${comment.lineNumber}`),
              }),
              h(Button, {
                label: 'Resolve',
                variant: 'ghost',
                size: 'sm',
                onClick: () => {
                  comments.value = comments.value.filter(item => item.id !== comment.id);
                },
              }),
            ]}),
          })),
        });
      },
    }),
  ]});
});

/**
 * A multi-sentence comment wraps within the width the code sets; it never
 * widens the table.
 */
const LongComment = diff('LongComment', {
  renderLineAnnotation: line =>
    line.side === 'new' && line.lineNumber === 13
      ? h(Text, {type: 'body'}, () =>
        'Rounding once after the subtotal fixes the drift we saw on large carts, but it changes totals for carts that relied on per-item rounding. Before this lands, check the receipt snapshots, confirm the discount still applies to gift cards, and add a test with a 33% discount on three items so the rounding rule is pinned. If any partner integrations read the per-item totals, they need a heads-up as well.')
      : null,
});

/** Without line numbers, capped height. */
const Compact = diff('Compact', {hasLineNumbers: false, maxHeight: 240});

const stories: readonly Fixture[] = [
  Default,
  Split,
  SplitIndependentScroll,
  DisplayOptions,
  NoBackground,
  CharacterHighlight,
  Wrapped,
  RightToLeft,
  MultiFilePatch,
  FromTwoTexts,
  LargeChange,
  ViewedToggle,
  ReviewComments,
  LongComment,
  Compact,
];

export default stories;
