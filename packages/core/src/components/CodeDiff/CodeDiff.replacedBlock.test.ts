// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自上游 meta/astryx main @ c753a1b4 CodeDiff.replacedBlock.test.tsx（264 行）。
// RTL → @vue/test-utils 适配（与 CodeDiff.test.ts 同一套约定）：
// - `vi.mock('./diffTexts')` 逐字保留（vitest 的模块 mock 与框架无关）。
// - user-event 的键盘激活 → `el.click()`（Enter/Space 对按钮的净效果即 click）。

/**
 * @file CodeDiff.replacedBlock.test.ts
 * @input CodeDiff, with diffTexts replaced by a stub that returns the model
 *   of a change too large to compare line by line
 * @output Tests the replaced block's fold, its control, and the annotations
 *   that open it (FR10, FR12)
 * @position Testing; a real replaced block needs a change past the line
 *   diff's work bound, which diffTexts.test.ts covers
 */

import {afterEach, describe, expect, it, vi} from 'vitest';
import {h, nextTick, type Component} from 'vue';
import {mount} from '@vue/test-utils';
import CodeDiff from './CodeDiff.vue';
import type * as DiffTextsModule from './diffTexts';
import type {DiffFile} from './diffTypes';

const {LINE_COUNT, REPLACED} = vi.hoisted(() => {
  // The model a change too large to compare line by line reads into:
  // shared context, every old line removed, every new line added.
  const LINE_COUNT = 3;
  const numbers = Array.from({length: LINE_COUNT}, (_, i) => i);
  const REPLACED: DiffFile = {
    oldPath: 'big.txt',
    newPath: 'big.txt',
    status: 'modified',
    isBinary: false,
    hunks: [
      {
        header: `@@ -1,${LINE_COUNT + 2} +1,${LINE_COUNT + 2} @@`,
        oldStart: 1,
        oldLines: LINE_COUNT + 2,
        newStart: 1,
        newLines: LINE_COUNT + 2,
        isReplacedBlock: true,
        lines: [
          {
            kind: 'context',
            content: 'head',
            oldLineNumber: 1,
            newLineNumber: 1,
          },
          ...numbers.map(i => ({
            kind: 'removed' as const,
            content: `old ${i}`,
            oldLineNumber: i + 2,
            newLineNumber: null,
          })),
          ...numbers.map(i => ({
            kind: 'added' as const,
            content: `new ${i}`,
            oldLineNumber: null,
            newLineNumber: i + 2,
          })),
          {
            kind: 'context',
            content: 'tail',
            oldLineNumber: LINE_COUNT + 2,
            newLineNumber: LINE_COUNT + 2,
          },
        ],
      },
    ],
  };
  return {LINE_COUNT, REPLACED};
});

vi.mock('./diffTexts', async importOriginal => ({
  ...(await importOriginal<typeof DiffTextsModule>()),
  diffTexts: (): DiffFile => structuredClone(REPLACED),
}));

/** Any two texts: the stub reads every input into the replaced block. */
const INPUT = {before: 'old text', after: 'new text', path: 'big.txt'};

// ---------------------------------------------------------------------------
// screen helpers（与 CodeDiff.test.ts 同源的最小 RTL 语义实现）
// ---------------------------------------------------------------------------

function nodeText(element: Element): string {
  return Array.from(element.childNodes)
    .filter(node => node.nodeType === 3)
    .map(node => node.textContent ?? '')
    .join('')
    .replace(/\s+/g, ' ')
    .trim();
}

function isHiddenFromQueries(element: Element): boolean {
  for (let node: Element | null = element; node; node = node.parentElement) {
    if (node.getAttribute('aria-hidden') === 'true' || node.hasAttribute('hidden')) {
      return true;
    }
  }
  return false;
}

type NameQuery = string | RegExp;

function nameMatches(name: string, query: NameQuery): boolean {
  return typeof query === 'string' ? name === query : query.test(name);
}

function accessibleName(element: Element): string {
  const label = element.getAttribute('aria-label');
  if (label != null) {
    return label;
  }
  return (element.textContent ?? '').replace(/\s+/g, ' ').trim();
}

function queryAllByRole(role: string, options?: {name?: NameQuery}): Element[] {
  const selector = role === 'button' ? 'button, [role="button"]' : `[role="${role}"]`;
  const found = Array.from(document.querySelectorAll(selector)).filter(
    element => !isHiddenFromQueries(element),
  );
  if (options?.name == null) {
    return found;
  }
  const query = options.name;
  return found.filter(element => nameMatches(accessibleName(element), query));
}

function getByRole(role: string, options?: {name?: NameQuery}): Element {
  const found = queryAllByRole(role, options);
  if (found.length === 0) {
    throw new Error(`getByRole(${role}, ${String(options?.name)}): no match`);
  }
  // 上方 length===0 已 throw，索引必然有值（noUncheckedIndexedAccess 打字）。
  return found[0] as Element;
}

function getAllByRole(role: string, options?: {name?: NameQuery}): Element[] {
  const found = queryAllByRole(role, options);
  if (found.length === 0) {
    throw new Error(`getAllByRole(${role}): no match`);
  }
  return found;
}

function getAllByText(text: string, root: ParentNode = document): Element[] {
  return Array.from(root.querySelectorAll('*')).filter(
    element => nodeText(element) === text,
  );
}

function getByText(text: string): Element {
  const found = getAllByText(text);
  if (found.length === 0) {
    throw new Error(`getByText(${JSON.stringify(text)}): no match`);
  }
  // 上方 length===0 已 throw，索引必然有值（noUncheckedIndexedAccess 打字）。
  return found[0] as Element;
}

function queryByText(text: string): Element | null {
  return getAllByText(text)[0] ?? null;
}

const screen = {
  getByRole,
  getAllByRole,
  getByText,
  queryByText,
};

async function clickElement(element: Element): Promise<void> {
  (element as HTMLElement).click();
  await nextTick();
}

function render(props: Record<string, unknown>) {
  const wrapper = mount(CodeDiff as Component, {
    props,
    attachTo: document.body,
  });
  return {
    container: wrapper.element as HTMLElement,
    wrapper,
    unmount: () => wrapper.unmount(),
    rerender: async (next: Record<string, unknown>) => {
      await wrapper.setProps(next);
      await nextTick();
    },
  };
}

afterEach(() => {
  document.body.innerHTML = '';
});

const CHANGE_LABELS = {added: 'Added', removed: 'Removed'} as const;

/**
 * The code cells of changed lines, in document order. A code cell follows
 * its marker cell, which holds the line's hidden "Added" or "Removed" label.
 */
function changedCodeCells(
  root: ParentNode,
  kind?: 'added' | 'removed',
): Element[] {
  const labels: ReadonlyArray<string> =
    kind == null ? Object.values(CHANGE_LABELS) : [CHANGE_LABELS[kind]];
  return Array.from(root.querySelectorAll('td, [role="cell"]')).filter(cell => {
    const marker = cell.previousElementSibling;
    return (
      marker != null &&
      Array.from(marker.querySelectorAll('span')).some(
        span =>
          span.childElementCount === 0 &&
          labels.includes(span.textContent ?? ''),
      )
    );
  });
}

function codeRows(container: HTMLElement) {
  return Array.from(container.querySelectorAll('tbody tr'));
}

const PANE_NAMES = {old: 'Original code', new: 'Changed code'} as const;

/** A split-view pane: the scroller named for its side. */
function pane(container: HTMLElement, side: 'old' | 'new'): HTMLElement {
  const found = queryAllByRole('group', {name: PANE_NAMES[side]}).filter(
    element => container.contains(element),
  )[0];
  if (found == null) {
    throw new Error(`pane ${side}: no match`);
  }
  return found as HTMLElement;
}

/** A split-view pane's rows, after its column-header row. */
function paneRows(container: HTMLElement, side: 'old' | 'new') {
  return Array.from(
    pane(container, side).querySelectorAll('[role="row"]'),
  ).slice(1);
}

/**
 * The inline highlights inside changed code cells: a cell's direct span
 * children that are not syntax tokens.
 */
function changedText(container: HTMLElement, kind: 'added' | 'removed') {
  return changedCodeCells(container, kind)
    .flatMap(cell =>
      Array.from(cell.children).filter(
        child =>
          child.tagName === 'SPAN' &&
          !child.className.includes('astryx-token-'),
      ),
    )
    .map(span => span.textContent);
}

describe('CodeDiff', () => {
  describe('replaced blocks', () => {
    it('folds the changed lines behind a labeled control', () => {
      const {container} = render({source: INPUT});
      expect(screen.getByText('Large change: 6 lines')).toBeTruthy();
      const button = screen.getByRole('button', {name: 'Show full diff'});
      expect(button.getAttribute('aria-expanded')).toBe('false');
      // The hunk header, the leading context, the fold, the trailing context.
      expect(codeRows(container)).toHaveLength(4);
      expect(changedCodeCells(container, 'removed')[0] ?? null).toBeNull();
      expect(screen.getByText('head')).toBeTruthy();
      expect(screen.getByText('tail')).toBeTruthy();
      // The header still counts the whole change.
      expect(screen.getByText('3 lines added, 3 lines removed')).toBeTruthy();
    });

    it('shows and hides the full diff from the keyboard', async () => {
      const {container} = render({source: INPUT});
      const button = screen.getByRole('button', {name: 'Show full diff'});
      (button as HTMLElement).focus();
      await clickElement(button);
      const hide = screen.getByRole('button', {name: 'Hide full diff'});
      expect(hide.getAttribute('aria-expanded')).toBe('true');
      expect(hide).toBe(document.activeElement);
      expect(changedCodeCells(container, 'removed')).toHaveLength(LINE_COUNT);
      expect(changedCodeCells(container, 'added')).toHaveLength(LINE_COUNT);
      // Space on the focused button activates it again (jsdom 不模拟激活，
      // Enter/Space 的净效果即 click)。
      await clickElement(document.activeElement as HTMLElement);
      expect(
        screen
          .getByRole('button', {name: 'Show full diff'})
          .getAttribute('aria-expanded'),
      ).toBe('false');
      expect(changedCodeCells(container, 'added')[0] ?? null).toBeNull();
    });

    it('gives the expanded block no inline highlight', async () => {
      const {container} = render({source: INPUT});
      await clickElement(screen.getByRole('button', {name: 'Show full diff'}));
      expect(changedText(container, 'removed')).toEqual([]);
      expect(changedText(container, 'added')).toEqual([]);
    });

    it('puts one control in split view and labels the fold on both sides', async () => {
      const {container} = render({source: INPUT, viewMode: 'split'});
      expect(
        screen.getAllByRole('button', {name: 'Show full diff'}),
      ).toHaveLength(1);
      for (const side of ['old', 'new'] as const) {
        const rows = paneRows(container, side);
        // The hunk header, the leading context, the fold, the trailing context.
        expect(rows).toHaveLength(4);
        expect((rows[2] as Element).textContent).toContain('Large change: 6 lines');
      }
      await clickElement(screen.getByRole('button', {name: 'Show full diff'}));
      expect(paneRows(container, 'old')).toHaveLength(4 + LINE_COUNT);
      expect(paneRows(container, 'new')).toHaveLength(4 + LINE_COUNT);
    });

    it('folds the block again for a new file', async () => {
      const {rerender} = render({source: INPUT});
      await clickElement(screen.getByRole('button', {name: 'Show full diff'}));
      await rerender({source: {...INPUT, after: 'another text'}});
      expect(screen.getByRole('button', {name: 'Show full diff'})).toBeTruthy();
    });

    it('opens a block that holds an annotated line, and can still fold it', async () => {
      const {container} = render({
        source: INPUT,
        renderLineAnnotation: (ref: {side: string; lineNumber: number}) =>
          ref.side === 'old' && ref.lineNumber === 3
            ? h('span', 'Why was this removed?')
            : null,
      });
      expect(screen.getByText('Why was this removed?')).toBeTruthy();
      const hide = screen.getByRole('button', {name: 'Hide full diff'});
      expect(hide.getAttribute('aria-expanded')).toBe('true');
      await clickElement(hide);
      expect(screen.queryByText('Why was this removed?')).toBeNull();
      expect(changedCodeCells(container, 'removed')[0] ?? null).toBeNull();
    });

    it('keeps a block folded when its annotations render nothing', () => {
      render({
        source: INPUT,
        renderLineAnnotation: (ref: {side: string}) => (ref.side === 'old' ? '' : false),
      });
      expect(
        screen
          .getByRole('button', {name: 'Show full diff'})
          .getAttribute('aria-expanded'),
      ).toBe('false');
    });
  });

  it('calls renderLineAnnotation once for each line in a render, also in an open block', () => {
    const seen: string[] = [];
    render({
      source: INPUT,
      renderLineAnnotation: (ref: {side: string; lineNumber: number}) => {
        seen.push(`${ref.side}${ref.lineNumber}`);
        return ref.side === 'old' && ref.lineNumber === 3 ? h('span', 'Note') : null;
      },
    });
    expect(screen.getByRole('button', {name: 'Hide full diff'})).toBeTruthy();
    // Head, three removed, three added, and tail, each as often as the
    // others: once for each render.
    const counts = new Map<string, number>();
    for (const key of seen) {
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    expect(counts.size).toBe(2 + LINE_COUNT * 2);
    expect(new Set(counts.values()).size).toBe(1);
  });
});
