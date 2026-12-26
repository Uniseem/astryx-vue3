// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自上游 meta/astryx main @ c753a1b4 CodeDiff.test.tsx（1192 行）。
// RTL → @vue/test-utils 适配（逐用例翻译，断言意图不变）：
// - `render(<CodeDiff/>)` → `mount(CodeDiff, {props})`，screen 系查询用本文件
//   顶部按 RTL 语义实现的最小 helper（getNodeText / role 隐含映射 / aria-label
//   计算 / aria-hidden|hidden 子树排除）。
// - user-event 未安装：`user.click` → `el.click()` + `nextTick`；`user.keyboard`
//   的 Enter/Space 激活按钮 → `el.click()`（jsdom 与 user-event 的净效果一致）；
//   `{ArrowDown}` 等不激活键 → 派发 keydown（无监听器则无净效果，断言意图保留）；
//   `user.tab()` → 自实现的最小 tab-order 遍历。
// - `createRef`/`ref` 转发 → `elementRef` prop（`{current}` 对象）+ `wrapper.element`。
// - 镜像规则在外层 chevron 上，内部图标只旋转。
// - rerender(<X/>) → `wrapper.setProps(...)`（全量替换 props，与上游每次全量 JSX 等价）。

import {afterEach, describe, expect, it, vi} from 'vitest';
import {h, nextTick, type Component} from 'vue';
import {mount, type VueWrapper} from '@vue/test-utils';
import CodeDiff from './CodeDiff.vue';
import type {CodeDiffLineRef} from './codeDiffRows';
import type {CodeDiffProps} from './CodeDiff.types';
import type {DiffFile} from './diffTypes';
import {patchOf} from './__tests__/patchOf';
import {dockerfile} from '../CodeBlock/languages/dockerfile';
import {graphql} from '../CodeBlock/languages/graphql';
import {createCodeLanguage} from '../CodeBlock/grammar';

// ---------------------------------------------------------------------------
// screen helpers（RTL 语义的最小实现）
// ---------------------------------------------------------------------------

/** RTL getNodeText：只拼接元素直接子级的文本节点。 */
function nodeText(element: Element): string {
  return Array.from(element.childNodes)
    .filter(node => node.nodeType === 3)
    .map(node => node.textContent ?? '')
    .join('')
    .replace(/\s+/g, ' ')
    .trim();
}

/** 该节点（或祖先）被 aria-hidden/hidden 隐藏时从 a11y 查询中排除。 */
function isHiddenFromQueries(element: Element): boolean {
  for (let node: Element | null = element; node; node = node.parentElement) {
    if (node.getAttribute('aria-hidden') === 'true' || node.hasAttribute('hidden')) {
      return true;
    }
  }
  return false;
}

/** RTL 的 implicit role 映射（本文件用到的子集）。 */
const ROLE_SELECTORS: Record<string, string> = {
  button: 'button, [role="button"]',
  table: 'table, [role="table"]',
  row: 'tr, [role="row"]',
  cell: 'td, [role="cell"]',
  columnheader: 'th, [role="columnheader"]',
  group: '[role="group"]',
};

type NameQuery = string | RegExp;

function nameMatches(name: string, query: NameQuery): boolean {
  return typeof query === 'string' ? name === query : query.test(name);
}

/** 简化可访问名：aria-label 优先，否则规范化 textContent。 */
function accessibleName(element: Element): string {
  const label = element.getAttribute('aria-label');
  if (label != null) {
    return label;
  }
  return (element.textContent ?? '').replace(/\s+/g, ' ').trim();
}

function candidates(role: string): Element[] {
  const selector = ROLE_SELECTORS[role];
  if (selector == null) {
    throw new Error(`unmapped role: ${role}`);
  }
  return Array.from(document.querySelectorAll(selector)).filter(
    element => !isHiddenFromQueries(element),
  );
}

function queryAllByRole(role: string, options?: {name?: NameQuery}): Element[] {
  const found = candidates(role);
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

function queryByRole(role: string, options?: {name?: NameQuery}): Element | null {
  return queryAllByRole(role, options)[0] ?? null;
}

function getAllByText(text: string, root: ParentNode = document): Element[] {
  return Array.from(root.querySelectorAll('*')).filter(
    element => nodeText(element) === text,
  );
}

function getByText(text: string, root: ParentNode = document): Element {
  const found = getAllByText(text, root);
  if (found.length === 0) {
    throw new Error(`getByText(${JSON.stringify(text)}): no match`);
  }
  // 上方 length===0 已 throw，索引必然有值（noUncheckedIndexedAccess 打字）。
  return found[0] as Element;
}

function queryByText(text: string, root: ParentNode = document): Element | null {
  return getAllByText(text, root)[0] ?? null;
}

/** 只读 screen 门面，命名贴近 RTL。 */
const screen = {
  getByRole,
  queryByRole,
  queryAllByRole,
  getAllByRole: (role: string, options?: {name?: NameQuery}) => {
    const found = queryAllByRole(role, options);
    if (found.length === 0) {
      throw new Error(`getAllByRole(${role}): no match`);
    }
    return found;
  },
  getByText: (text: string) => getByText(text),
  getAllByText: (text: string) => getAllByText(text),
  queryByText: (text: string) => queryByText(text),
  getByTestId: (testId: string) => {
    const found = document.querySelector(`[data-testid="${testId}"]`);
    if (found == null) {
      throw new Error(`getByTestId(${testId}): no match`);
    }
    return found;
  },
};

// ---------------------------------------------------------------------------
// 交互模拟（无 user-event 的最小等价物）
// ---------------------------------------------------------------------------

async function clickElement(element: Element): Promise<void> {
  (element as HTMLElement).click();
  await nextTick();
}

async function keydown(element: Element, key: string): Promise<void> {
  element.dispatchEvent(new KeyboardEvent('keydown', {key, bubbles: true}));
  await nextTick();
}

/** jsdom 不模拟激活：Enter/Space 的净效果就是一次 click。 */
async function activate(element: Element): Promise<void> {
  await clickElement(element);
}

function tabbables(root: ParentNode = document): HTMLElement[] {
  const selector = 'button, [tabindex], a[href], input, select, textarea';
  return Array.from(root.querySelectorAll<HTMLElement>(selector)).filter(
    element =>
      !element.hasAttribute('disabled') &&
      element.tabIndex >= 0 &&
      !isHiddenFromQueries(element),
  );
}

/** 最小 tab-order：DOM 顺序的下一个可聚焦元素。 */
function pressTab(): void {
  const order = tabbables();
  const active = document.activeElement as HTMLElement | null;
  const index = active == null ? -1 : order.indexOf(active);
  const next = order[index + 1] ?? order[0];
  next?.focus();
}

// ---------------------------------------------------------------------------
// 挂载：container = 根元素（RTL 同义），screen 查询挂在 document.body
// ---------------------------------------------------------------------------

interface RenderResult {
  container: HTMLElement;
  wrapper: VueWrapper;
  unmount: () => void;
  rerender: (props: Record<string, unknown>) => Promise<void>;
}

function render(props: Record<string, unknown>): RenderResult {
  const wrapper = mount(CodeDiff as Component, {
    props,
    attachTo: document.body,
  });
  return {
    container: wrapper.element as HTMLElement,
    wrapper,
    unmount: () => wrapper.unmount(),
    rerender: async next => {
      await wrapper.setProps(next);
      await nextTick();
    },
  };
}

afterEach(() => {
  document.body.innerHTML = '';
});

const FILE: DiffFile = {
  oldPath: 'src/greet.ts',
  newPath: 'src/greet.ts',
  status: 'modified',
  isBinary: false,
  hunks: [
    {
      header: '@@ -1,4 +1,5 @@',
      oldStart: 1,
      oldLines: 4,
      newStart: 1,
      newLines: 5,
      lines: [
        {
          kind: 'context',
          content: 'export function greet(name: string) {',
          oldLineNumber: 1,
          newLineNumber: 1,
        },
        {
          kind: 'removed',
          content: "  return 'Hello ' + name;",
          oldLineNumber: 2,
          newLineNumber: null,
        },
        {
          kind: 'added',
          content: "  const greeting = 'Hello';",
          oldLineNumber: null,
          newLineNumber: 2,
        },
        {
          kind: 'added',
          content: '  return `${greeting}, ${name}`;',
          oldLineNumber: null,
          newLineNumber: 3,
        },
        {kind: 'context', content: '}', oldLineNumber: 3, newLineNumber: 4},
        {kind: 'context', content: '', oldLineNumber: 4, newLineNumber: 5},
      ],
    },
  ],
};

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
    element => container.contains(element) || element === container,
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
function highlights(container: HTMLElement, kind?: 'added' | 'removed') {
  const cells = changedCodeCells(container, kind);
  return Array.from(cells).flatMap(cell =>
    Array.from(cell.children).filter(
      child =>
        child.tagName === 'SPAN' && !child.className.includes('astryx-token-'),
    ),
  );
}

/** The line-number buttons, found by the names they report. */
function lineButtons() {
  return screen.queryAllByRole('button', {
    name: /^(Original|Changed) line \d+$/,
  });
}

/** The empty, hidden marker spans: bars, and forced-colors-only bars. */
function emptyMarkers(container: HTMLElement) {
  return Array.from(
    container.querySelectorAll('span[aria-hidden="true"]:empty'),
  );
}

/** A file whose one line `removed` became `added`. */
function pairOf(removed: string, added: string): DiffFile {
  return {
    oldPath: 'a.ts',
    newPath: 'a.ts',
    status: 'modified',
    isBinary: false,
    hunks: [
      {
        header: '@@ -1 +1 @@',
        oldStart: 1,
        oldLines: 1,
        newStart: 1,
        newLines: 1,
        lines: [
          {
            kind: 'removed',
            content: removed,
            oldLineNumber: 1,
            newLineNumber: null,
          },
          {
            kind: 'added',
            content: added,
            oldLineNumber: null,
            newLineNumber: 1,
          },
        ],
      },
    ],
  };
}

function changedText(container: HTMLElement, kind: 'added' | 'removed') {
  return highlights(container, kind).map(span => span.textContent);
}

describe('CodeDiff', () => {
  it('renders the path, the change counts, and every line', () => {
    render({source: {patch: patchOf(FILE)}});
    expect(screen.getByText('src/greet.ts')).not.toBeNull();
    expect(screen.getByText('+2')).not.toBeNull();
    expect(screen.getByText('−1')).not.toBeNull();
    expect(
      screen.getByText('2 lines added, 1 line removed'),
    ).not.toBeNull();
    expect(screen.getByText('@@ -1,4 +1,5 @@')).not.toBeNull();
    expect(screen.getByText('const')).not.toBeNull();
  });

  it('keeps code text intact through syntax highlighting', () => {
    const {container} = render({source: {patch: patchOf(FILE)}});
    const removed = changedCodeCells(container, 'removed')[0] ?? null;
    expect(removed?.textContent).toBe("  return 'Hello ' + name;");
    // ts inferred from the extension: tokens are painted with span classes.
    expect(container.querySelector('.astryx-token-keyword')).not.toBeNull();
  });

  describe('language values (CodeBlock FR13)', () => {
    const keywords = (root: ParentNode) =>
      Array.from(root.querySelectorAll('.astryx-token-keyword')).map(
        node => node.textContent,
      );
    const schema = {
      before: 'type User {}\n',
      after: 'type User { name: String }\n',
      path: 'api/schema.graphql',
    };

    it('takes a language value as language', () => {
      const plain = render({source: schema, language: 'graphql'});
      expect(keywords(plain.container)).toEqual([]);
      plain.unmount();
      const {container, unmount} = render({source: schema, language: graphql});
      expect(keywords(container)).toContain('type');
      unmount();
    });

    it('infers a listed value from the file extension or name', () => {
      const unlisted = render({source: schema});
      expect(keywords(unlisted.container)).toEqual([]);
      unlisted.unmount();
      const listed = render({
        source: schema,
        codeLanguages: [dockerfile, graphql],
      });
      expect(keywords(listed.container)).toContain('type');
      listed.unmount();
      const docker = {
        before: 'FROM node:20\n',
        after: 'FROM node:22\n',
        path: 'Dockerfile',
      };
      const byName = render({
        source: docker,
        codeLanguages: [graphql, dockerfile],
      });
      expect(keywords(byName.container)).toContain('FROM');
      byName.unmount();
    });

    it('infers a custom language from its extension', () => {
      const zig = createCodeLanguage({
        name: 'zig',
        identifiers: ['zig'],
        fileExtensions: ['zig'],
        tokenize: () => [{type: 'keyword', start: 0, end: 3}],
      });
      const file = {
        before: 'pub a\n',
        after: 'pub b\n',
        path: 'src/main.zig',
      };
      const {container, unmount} = render({source: file, codeLanguages: [zig]});
      expect(keywords(container)).toContain('pub');
      unmount();
    });

    it('infers the newer built-ins from their extensions', () => {
      const rust = {
        before: 'fn a() {}\n',
        after: 'fn b() {}\n',
        path: 'src/lib.rs',
      };
      const {container, unmount} = render({source: rust});
      expect(keywords(container)).toContain('fn');
      unmount();
    });
  });

  it('marks changed lines for assistive technology', () => {
    const {container} = render({source: {patch: patchOf(FILE)}});
    const addedCells = changedCodeCells(container, 'added');
    expect(addedCells).toHaveLength(2);
    expect(screen.getAllByText('Added')).toHaveLength(2);
    expect(screen.getAllByText('Removed')).toHaveLength(1);
  });

  it('renders one row per line plus the hunk header in unified view', () => {
    const {container} = render({source: {patch: patchOf(FILE)}});
    // 1 hunk header + 6 lines.
    expect(codeRows(container)).toHaveLength(7);
  });

  it('pairs removed and added lines side by side in split view', () => {
    const {container} = render({
      source: {patch: patchOf(FILE)},
      viewMode: 'split',
    });
    // Each pane: 1 hunk header + context + 2 paired change rows + 2 context.
    const oldRows = paneRows(container, 'old');
    const newRows = paneRows(container, 'new');
    expect(oldRows).toHaveLength(6);
    expect(newRows).toHaveLength(6);
    // 长度断言（toHaveLength(6)）在前，索引有值（noUncheckedIndexedAccess 打字）。
    expect(changedCodeCells(oldRows[2] as Element, 'removed')[0] ?? null).not.toBeNull();
    expect(changedCodeCells(newRows[2] as Element, 'added')[0] ?? null).not.toBeNull();
    // The second added line has no removed counterpart: the old pane's row
    // is spacing, hidden from assistive technology.
    expect(changedCodeCells(oldRows[3] as Element)[0] ?? null).toBeNull();
    expect((oldRows[3] as Element).getAttribute('aria-hidden')).toBe('true');
    expect(changedCodeCells(newRows[3] as Element, 'added')[0] ?? null).not.toBeNull();
  });

  it('gives each split-view side its own labelled, sideways-scrolling table', () => {
    const {container} = render({
      source: {patch: patchOf(FILE)},
      viewMode: 'split',
    });
    const oldPane = screen.getByRole('group', {name: 'Original code'});
    const newPane = screen.getByRole('group', {name: 'Changed code'});
    expect(oldPane.querySelector('table, [role="table"]')).not.toBeNull();
    expect(newPane.querySelector('table, [role="table"]')).not.toBeNull();
    expect(oldPane.getAttribute('data-scroll-axis')).toBe('inline');
    // The shared viewport only scrolls vertically in split view.
    const sharedViewport = container.querySelector('[data-scroll-axis="block"]');
    expect(sharedViewport?.contains(oldPane)).toBe(true);
  });

  it('hides the line-number gutters when hasLineNumbers is false', () => {
    const {container} = render({
      source: {patch: patchOf(FILE)},
      hasLineNumbers: false,
    });
    const firstLine = codeRows(container)[1] as Element;
    expect(firstLine.querySelectorAll('td')).toHaveLength(2);
  });

  it('collapses and expands from the header', async () => {
    const onOpenChange = vi.fn();
    const {container} = render({
      source: {patch: patchOf(FILE)},
      collapsible: {onOpenChange},
    });
    const toggle = screen.getByRole('button', {name: 'src/greet.ts'});
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    const regionId = toggle.getAttribute('aria-controls');
    expect(regionId).toBeTruthy();
    expect(container.querySelector(`[id="${regionId}"]`)).not.toBeNull();

    await clickElement(toggle);
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(container.querySelector('table')).toBeNull();

    await clickElement(toggle);
    expect(onOpenChange).toHaveBeenLastCalledWith(true);
    expect(container.querySelector('table')).not.toBeNull();
  });

  it('starts collapsed with defaultIsOpen false', async () => {
    const {container} = render({
      source: {patch: patchOf(FILE)},
      collapsible: {defaultIsOpen: false},
    });
    const toggle = screen.getByRole('button', {name: 'src/greet.ts'});
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(container.querySelector('table')).toBeNull();

    await clickElement(toggle);
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(container.querySelector('table')).not.toBeNull();
  });

  it('rotates the chevron glyph itself, inside one mirroring box', async () => {
    render({source: {patch: patchOf(FILE)}});
    const toggle = screen.getByRole('button', {name: 'src/greet.ts'});
    const box = toggle.firstElementChild as HTMLElement;
    const glyph = box.firstElementChild as Element;
    expect(box.children).toHaveLength(1);
    const mirror = ['astryx-code-diff__chevron'];
    expect(mirror.length).toBeGreaterThan(0);
    const mirrorsOnBoxOnly = () => {
      for (const className of mirror) {
        expect(box.classList.contains(className)).toBe(true);
        expect(glyph.classList.contains(className)).toBe(false);
      }
    };
    mirrorsOnBoxOnly();
    const expanded = {box: box.className, glyph: glyph.getAttribute('class')};

    await clickElement(toggle);
    // The glyph turns. The box mirrors in RTL, in either state.
    mirrorsOnBoxOnly();
    expect(box.className).toBe(expanded.box);
    expect(glyph.getAttribute('class')).not.toBe(expanded.glyph);
  });

  it('follows a controlled open state', async () => {
    const onOpenChange = vi.fn();
    const {container} = render({
      source: {patch: patchOf(FILE)},
      collapsible: {isOpen: false, onOpenChange},
    });
    await clickElement(screen.getByRole('button', {name: 'src/greet.ts'}));
    expect(onOpenChange).toHaveBeenCalledWith(true);
    // Still collapsed: the caller owns the state.
    expect(container.querySelector('table')).toBeNull();
  });

  it('renders the path as plain text when not collapsible', () => {
    const {container} = render({
      source: {patch: patchOf(FILE)},
      collapsible: false,
    });
    expect(screen.queryByRole('button', {name: 'src/greet.ts'})).toBeNull();
    expect(screen.getByText('src/greet.ts')).not.toBeNull();
    expect(container.querySelector('table')).not.toBeNull();
  });

  it('writes no data attribute of its own beyond the target reflection', () => {
    // `data-view-mode` is the root's target reflection. The scroll hook
    // writes `data-scroll*` and the status Token writes `data-color` and
    // `data-size`. CodeDiff adds no other: rows, panes, and line kinds are
    // styled through StyleX.
    const allowed = (name: string) =>
      name === 'data-view-mode' ||
      name.startsWith('data-scroll') ||
      name === 'data-color' ||
      name === 'data-size';
    const names = (root: Element) =>
      new Set(
        [root, ...Array.from(root.querySelectorAll('*'))].flatMap(element =>
          Array.from(element.attributes)
            .map(attribute => attribute.name)
            .filter(name => name.startsWith('data-')),
        ),
      );
    for (const viewMode of ['unified', 'split'] as const) {
      const {container, unmount} = render({
        source: {patch: patchOf(FILE)},
        viewMode,
        onLineNumberClick: () => {},
        renderLineAnnotation: (ref: CodeDiffLineRef) =>
          ref.side === 'new' && ref.lineNumber === 2 ? h('p', 'Note') : null,
      });
      const found = [...names(container)].filter(name => !allowed(name));
      expect(found).toEqual([]);
      unmount();
    }
  });

  it('renders annotation rows under the lines they belong to', () => {
    const seen: CodeDiffLineRef[] = [];
    const {container} = render({
      source: {patch: patchOf(FILE)},
      renderLineAnnotation: (ref: CodeDiffLineRef) => {
        seen.push(ref);
        return ref.side === 'new' && ref.lineNumber === 2
          ? h('p', 'Nice rename')
          : null;
      },
    });
    expect(screen.getByText('Nice rename')).not.toBeNull();
    // Called once for every line in each render, with the canonical side.
    const keys = seen.map(ref => `${ref.side}${ref.lineNumber}`);
    const lines = ['new1', 'old2', 'new2', 'new3', 'new4', 'new5'];
    expect(keys.length % lines.length).toBe(0);
    for (let i = 0; i < keys.length; i += lines.length) {
      expect(keys.slice(i, i + lines.length)).toEqual(lines);
    }
    const rows = codeRows(container);
    const noteRow = rows.findIndex(row => row.textContent === 'Nice rename');
    expect(
      changedCodeCells(rows[noteRow - 1] as Element, 'added')[0]?.textContent,
    ).toBe("  const greeting = 'Hello';");
  });

  it('draws no annotation row when the callback returns false', () => {
    for (const viewMode of ['unified', 'split'] as const) {
      const {container, unmount} = render({
        source: {patch: patchOf(FILE)},
        viewMode,
        renderLineAnnotation: (ref: CodeDiffLineRef) =>
          ref.side === 'new' && ref.lineNumber === 2 ? h('p', 'Only note') : false,
      });
      expect(screen.getByText('Only note')).not.toBeNull();
      // One annotation row on top of the line rows of each view.
      if (viewMode === 'unified') {
        expect(codeRows(container)).toHaveLength(8);
      } else {
        expect(paneRows(container, 'old')).toHaveLength(7);
        expect(paneRows(container, 'new')).toHaveLength(7);
      }
      unmount();
    }
  });

  it('places split-view annotations on their own side', () => {
    const {container} = render({
      source: {patch: patchOf(FILE)},
      viewMode: 'split',
      renderLineAnnotation: (ref: CodeDiffLineRef) =>
        ref.side === 'old' && ref.lineNumber === 2 ? h('p', 'Old note') : null,
    });
    const note = screen.getByText('Old note');
    const oldRows = paneRows(container, 'old');
    const newRows = paneRows(container, 'new');
    const noteRow = oldRows.findIndex(row => row.contains(note));
    // Right under the removed line, with an empty, hidden row facing it.
    expect(
      changedCodeCells(oldRows[noteRow - 1] as Element, 'removed')[0] ?? null,
    ).not.toBeNull();
    expect((newRows[noteRow] as Element).getAttribute('aria-hidden')).toBe('true');
    expect((newRows[noteRow] as Element).textContent).toBe('');
    expect(oldRows).toHaveLength(7);
    expect(newRows).toHaveLength(7);
  });

  it('makes line numbers buttons that report their line', async () => {
    const onLineNumberClick = vi.fn();
    render({
      source: {patch: patchOf(FILE)},
      onLineNumberClick,
    });
    await clickElement(screen.getByRole('button', {name: 'Changed line 3'}));
    expect(onLineNumberClick).toHaveBeenCalledTimes(1);
    const [ref] = onLineNumberClick.mock.calls[0] as [CodeDiffLineRef];
    expect(ref).toEqual({
      side: 'new',
      lineNumber: 3,
      kind: 'added',
      text: '  return `${greeting}, ${name}`;',
    });

    await clickElement(screen.getByRole('button', {name: 'Original line 2'}));
    expect((onLineNumberClick.mock.calls[1] as unknown[])[0]).toMatchObject({
      side: 'old',
      lineNumber: 2,
    });
  });

  it('makes only the anchor side of each line a button, labelled with the line it reports', async () => {
    for (const viewMode of ['unified', 'split'] as const) {
      const onLineNumberClick = vi.fn();
      const {unmount} = render({
        source: {patch: patchOf(FILE)},
        viewMode,
        onLineNumberClick,
      });
      const buttons = lineButtons();
      // One per line: 4 context (new side), 1 removed (old), 2 added (new).
      expect(buttons).toHaveLength(6);
      for (const button of buttons) {
        await clickElement(button);
        const [ref] = onLineNumberClick.mock.lastCall as [CodeDiffLineRef];
        const side = ref.side === 'old' ? 'Original' : 'Changed';
        expect(accessibleName(button)).toBe(`${side} line ${ref.lineNumber}`);
      }
      // A context line's old number is plain text, not a second button.
      expect(
        screen.queryByRole('button', {name: 'Original line 1'}),
      ).toBeNull();
      unmount();
    }
  });

  it('names every column for assistive technology', () => {
    const first = render({source: {patch: patchOf(FILE)}});
    expect(
      screen.getAllByRole('columnheader').map(th => th.textContent),
    ).toEqual([
      'Original line number',
      'Changed line number',
      'Change',
      'Code',
    ]);
    first.unmount();

    render({
      source: {patch: patchOf(FILE)},
      viewMode: 'split',
      hasLineNumbers: false,
    });
    expect(
      screen.getAllByRole('columnheader').map(th => th.textContent),
    ).toEqual(['Change', 'Original code', 'Change', 'Changed code']);
  });

  it('keeps every line-number button in the Tab order with no arrow-key movement', async () => {
    render({source: {patch: patchOf(FILE)}, onLineNumberClick: () => {}});
    const buttons = lineButtons();
    expect(buttons.length).toBeGreaterThan(2);
    expect(buttons.every(b => (b as HTMLElement).tabIndex === 0)).toBe(true);

    // 长度断言（toBeGreaterThan(2)）在前，索引有值。
    const first = buttons[0] as HTMLElement;
    const second = buttons[1] as HTMLElement;
    first.focus();
    await keydown(first, 'ArrowDown');
    expect(document.activeElement).toBe(first);
    pressTab();
    expect(document.activeElement).toBe(second);
  });

  it('scrolls the split panes sideways in lockstep when unwrapped', async () => {
    const {container} = render({
      source: {patch: patchOf(FILE)},
      viewMode: 'split',
    });
    const oldPane = pane(container, 'old');
    const newPane = pane(container, 'new');
    oldPane.scrollLeft = 120;
    oldPane.dispatchEvent(new Event('scroll'));
    expect(newPane.scrollLeft).toBe(120);
    // The echo on the other pane is not mirrored back.
    newPane.dispatchEvent(new Event('scroll'));
    expect(oldPane.scrollLeft).toBe(120);

    newPane.scrollLeft = 40;
    newPane.dispatchEvent(new Event('scroll'));
    expect(oldPane.scrollLeft).toBe(40);
  });

  it('lays out the hunk header with the same width on both split sides', () => {
    const {container} = render({
      source: {patch: patchOf(FILE)},
      viewMode: 'split',
    });
    const headers = (['old', 'new'] as const).map(
      side => paneRows(container, side)[0] as Element,
    );
    // hunk 头行恒存在（两侧各一行），索引有值（noUncheckedIndexedAccess 打字）。
    const oldHeader = headers[0] as Element;
    const newHeader = headers[1] as Element;
    expect(oldHeader.textContent).toBe('@@ -1,4 +1,5 @@');
    // The new side holds an invisible copy for width plus one for screen
    // readers.
    expect(newHeader.querySelector('[aria-hidden="true"]')?.textContent).toBe(
      '@@ -1,4 +1,5 @@',
    );
  });

  it('sizes both split panes to the widest line of either side', async () => {
    const {container, rerender} = render({
      source: {patch: patchOf(FILE)},
      viewMode: 'split',
    });
    const widest = 'export function greet(name: string) {';
    // The sizer is the hidden child of a pane's table that is not a row.
    const sizers = (side: 'old' | 'new') =>
      Array.from(
        pane(container, side).querySelectorAll(
          '[role="table"] > div[aria-hidden="true"]:not([role])',
        ),
      );
    for (const side of ['old', 'new'] as const) {
      expect(sizers(side).map(sizer => sizer.textContent)).toEqual([widest]);
    }
    // Wrapped panes never scroll sideways: no sizer row.
    await rerender({source: {patch: patchOf(FILE)}, viewMode: 'split', isWrapped: true});
    for (const side of ['old', 'new'] as const) {
      expect(sizers(side)).toHaveLength(0);
    }
  });

  it("contains a split pane's sideways overscroll only while its code overflows sideways", async () => {
    const frames: FrameRequestCallback[] = [];
    vi.stubGlobal(
      'requestAnimationFrame',
      vi.fn((callback: FrameRequestCallback) => frames.push(callback)),
    );
    vi.stubGlobal('cancelAnimationFrame', vi.fn());
    // jsdom does not resolve the hook's overflow custom properties: report
    // every scroller as scroll-capable so its geometry alone decides.
    const nativeGetComputedStyle = window.getComputedStyle.bind(window);
    vi.spyOn(window, 'getComputedStyle').mockImplementation(element => {
      const computed = nativeGetComputedStyle(element);
      return new Proxy(computed, {
        get(target, property): string | number | object | null | undefined {
          if (property === 'overflowX' || property === 'overflowY') {
            return 'auto';
          }
          return Reflect.get(target, property, target) as
            | string
            | number
            | object
            | null
            | undefined;
        },
      });
    });
    // jsdom lays nothing out: give a scroller its geometry, then let the
    // scrollable-area hook remeasure it.
    async function measure(element: HTMLElement, scrollWidth: number) {
      for (const [key, value] of Object.entries({
        clientWidth: 100,
        clientHeight: 100,
        scrollWidth,
        scrollHeight: 100,
        scrollLeft: 0,
        scrollTop: 0,
      })) {
        Object.defineProperty(element, key, {configurable: true, value});
      }
      element.dispatchEvent(new Event('scroll'));
      frames.splice(0).forEach(callback => callback(performance.now()));
      await nextTick();
      await nextTick();
    }
    try {
      const {container, rerender} = render({source: {patch: patchOf(FILE)}});
      await nextTick();
      const viewport = container.querySelector<HTMLElement>(
        '[data-scroll-axis="both"]',
      );
      if (viewport == null) {
        throw new Error('missing viewport');
      }
      // Unified view keeps the hook's default: sideways gestures reach the
      // page whether or not the code overflows.
      await measure(viewport, 100);
      expect(viewport.style.overscrollBehaviorX).toBe('auto');
      await measure(viewport, 180);
      expect(viewport.style.overscrollBehaviorX).toBe('auto');

      await rerender({
        source: {patch: patchOf(FILE)},
        viewMode: 'split',
        maxHeight: 100,
      });
      // Split view's shared viewport only scrolls vertically.
      const blockViewport = container.querySelector<HTMLElement>(
        '[data-scroll-axis="block"]',
      );
      if (blockViewport == null) {
        throw new Error('missing split viewport');
      }
      await measure(blockViewport, 180);
      expect(blockViewport.style.overscrollBehaviorX).toBe('');
      for (const side of ['old', 'new'] as const) {
        const scroller = pane(container, side);
        // Fits: sideways gestures reach the page.
        await measure(scroller, 100);
        expect(scroller.style.overscrollBehaviorX).toBe('auto');
        // Overflows sideways: no swipe navigation, no scroll chaining.
        await measure(scroller, 180);
        expect(scroller.style.overscrollBehaviorX).toBe('contain');
      }
    } finally {
      vi.restoreAllMocks();
      vi.unstubAllGlobals();
    }
  });

  it('highlights the changed words of a paired line', () => {
    const file = pairOf(
      'const total = price * qty;',
      'const total = price * quantity;',
    );
    const {container} = render({source: {patch: patchOf(file)}});
    expect(changedText(container, 'removed')).toEqual(['qty']);
    expect(changedText(container, 'added')).toEqual(['quantity']);
    // Highlighting keeps the line's text and its syntax paint intact.
    expect(changedCodeCells(container, 'added')[0]?.textContent).toBe(
      'const total = price * quantity;',
    );
    expect(container.querySelector('.astryx-token-keyword')).not.toBeNull();
  });

  it('joins changed words separated only by whitespace', () => {
    const file = pairOf(
      'call(alpha beta, x, y, z)',
      'call(gamma delta, x, y, z)',
    );
    const {container} = render({source: {patch: patchOf(file)}});
    expect(changedText(container, 'removed')).toEqual(['alpha beta']);
    expect(changedText(container, 'added')).toEqual(['gamma delta']);
  });

  it('highlights changed characters with inlineHighlight="char"', () => {
    const file = pairOf('let qty = 1;', 'let quantity = 1;');
    const {container} = render({
      source: {patch: patchOf(file)},
      inlineHighlight: 'char',
      viewMode: 'split',
    });
    expect(changedText(container, 'removed')).toEqual([]);
    expect(changedText(container, 'added').join('')).toHaveLength(5);
  });

  it('skips the inline highlight for unrelated lines and when turned off', () => {
    const unrelated = pairOf('foo()', 'return 42;');
    const first = render({source: {patch: patchOf(unrelated)}});
    expect(highlights(first.container)).toHaveLength(0);
    first.unmount();

    const file = pairOf('let a = 1;', 'let a = 2;');
    const view = render({source: {patch: patchOf(file)}, inlineHighlight: 'none'});
    expect(highlights(view.container)).toHaveLength(0);
    view.unmount();
  });

  it('marks changed lines with bars or no indicator, still named for assistive technology', () => {
    let barClasses: string[] = [];
    for (const changeIndicator of ['bars', 'none'] as const) {
      const {container, unmount} = render({
        source: {patch: patchOf(FILE)},
        changeIndicator,
      });
      const glyphs = Array.from(
        container.querySelectorAll('span[aria-hidden="true"]'),
      ).filter(span => span.textContent === '+' || span.textContent === '-');
      expect(glyphs).toHaveLength(0);
      const markers = emptyMarkers(container).map(span => span.className);
      if (changeIndicator === 'bars') {
        // One bar per changed line.
        expect(markers).toHaveLength(3);
        barClasses = markers;
      } else {
        // No bar on screen: only the forced-colors-only marks remain.
        expect(markers.some(name => barClasses.includes(name))).toBe(false);
      }
      expect(screen.getAllByText('Added')).toHaveLength(2);
      expect(screen.getAllByText('Removed')).toHaveLength(1);
      unmount();
    }
  });

  it('gives a tint-only change a bar that shows only in forced colors', async () => {
    // With no bars on screen, every empty hidden marker is forced-colors-only.
    const forcedOnly = emptyMarkers;
    const {container, rerender} = render({
      source: {patch: patchOf(FILE)},
      changeIndicator: 'none',
    });
    // One per changed line, hidden until forced colors drop the tint.
    expect(forcedOnly(container)).toHaveLength(3);
    // Without the tint, forced colors still draw the bar on every change.
    await rerender({
      source: {patch: patchOf(FILE)},
      changeIndicator: 'none',
      hasChangeBackground: false,
    });
    expect(forcedOnly(container)).toHaveLength(3);
    await rerender({source: {patch: patchOf(FILE)}, changeIndicator: 'classic'});
    expect(forcedOnly(container)).toHaveLength(0);
  });

  it('drops the row tint when hasChangeBackground is false', async () => {
    const {container, rerender} = render({source: {patch: patchOf(FILE)}});
    const tinted = changedCodeCells(container, 'added')[0]?.className;
    await rerender({source: {patch: patchOf(FILE)}, hasChangeBackground: false});
    const plain = changedCodeCells(container, 'added')[0]?.className;
    expect(plain).not.toBe(tinted);
    // The change is still marked in text.
    expect(screen.getAllByText('Added')).toHaveLength(2);
  });

  it('shows the file status and the rename path', () => {
    const renamed = {
      before: 'same\n',
      after: 'same\n',
      oldPath: 'a.ts',
      path: 'b.ts',
    };
    render({source: renamed});
    expect(screen.getByText('Renamed')).not.toBeNull();
    expect(screen.getByText('a.ts → b.ts')).not.toBeNull();
    expect(screen.getByText('No content changes')).not.toBeNull();
  });

  it('shows no fold for an ordinary diff', () => {
    render({source: {patch: patchOf(FILE)}});
    expect(screen.queryByRole('button', {name: 'Show full diff'})).toBeNull();
  });

  describe('large files', () => {
    /** One hunk that adds `count` lines to an empty file. */
    function addedFile(count: number): DiffFile {
      return {
        oldPath: null,
        newPath: 'generated.txt',
        status: 'added',
        isBinary: false,
        hunks: [
          {
            header: `@@ -0,0 +1,${count} @@`,
            oldStart: 0,
            oldLines: 0,
            newStart: 1,
            newLines: count,
            lines: Array.from({length: count}, (_, i) => ({
              kind: 'added' as const,
              content: `line ${i}`,
              oldLineNumber: null,
              newLineNumber: i + 1,
            })),
          },
        ],
      };
    }

    it('folds a file with more than 2,000 changed lines until the reader opens it', async () => {
      const {container} = render({source: {patch: patchOf(addedFile(2001))}});
      expect(screen.getByText('Large change: 2,001 lines')).toBeTruthy();
      expect(container.querySelector('table')).toBeNull();
      // The header still counts every line.
      expect(
        screen.getByText('2,001 lines added, 0 lines removed'),
      ).toBeTruthy();
      const button = screen.getByRole('button', {name: 'Show full diff'});
      (button as HTMLElement).focus();
      await activate(button);
      const hide = screen.getByRole('button', {name: 'Hide full diff'});
      expect(hide.getAttribute('aria-expanded')).toBe('true');
      expect(hide).toBe(document.activeElement);
      expect(changedCodeCells(container, 'added')).toHaveLength(2001);
      await clickElement(hide);
      expect(container.querySelector('table')).toBeNull();
    }, 30_000);

    it('shows a file with 2,000 changed lines without a fold', () => {
      const {container} = render({source: {patch: patchOf(addedFile(2000))}});
      expect(screen.queryByRole('button', {name: 'Show full diff'})).toBeNull();
      expect(changedCodeCells(container, 'added')).toHaveLength(2000);
    });

    it('opens a large file that has an annotated line', () => {
      render({
        source: {patch: patchOf(addedFile(2001))},
        renderLineAnnotation: (ref: CodeDiffLineRef) =>
          ref.lineNumber === 1500 ? h('span', 'Generated?') : null,
      });
      expect(screen.getByText('Generated?')).toBeTruthy();
      expect(
        screen
          .getByRole('button', {name: 'Hide full diff'})
          .getAttribute('aria-expanded'),
      ).toBe('true');
    });
  });

  it('shows a message for binary files', () => {
    const binary: DiffFile = {
      oldPath: 'x.png',
      newPath: 'x.png',
      status: 'modified',
      isBinary: true,
      hunks: [],
    };
    render({source: {patch: patchOf(binary)}});
    expect(screen.getByText('Binary file not shown')).not.toBeNull();
  });

  it('renders the endContent slot', () => {
    render({
      source: {patch: patchOf(FILE)},
      endContent: h('button', {type: 'button'}, 'Viewed'),
    });
    const header = screen
      .getByText('src/greet.ts')
      .closest('.astryx-code-diff-header');
    expect(header).not.toBeNull();
    const viewed = Array.from(
      (header as HTMLElement).querySelectorAll('button'),
    ).find(button => accessibleName(button) === 'Viewed');
    expect(viewed).toBeDefined();
  });

  it('renders no header for a file with no path and nothing in endContent', async () => {
    const file = {before: 'a\n', after: 'b\n'};
    const {container, rerender} = render({source: file, endContent: false});
    expect(container.querySelector('.astryx-code-diff-header')).toBeNull();
    await rerender({
      source: file,
      endContent: h('button', {type: 'button'}, 'Viewed'),
    });
    expect(container.querySelector('.astryx-code-diff-header')).not.toBeNull();
  });

  it.each(
    (['endContent', 'renderLineAnnotation'] as const).flatMap(slot =>
      (['', true, false, null, 0] as const).map(
        value => [slot, value] as const,
      ),
    ),
  )(
    '%s given %j renders like the omitted slot, except 0, which renders',
    async (slot, value) => {
      const slotProps =
        slot === 'endContent'
          ? {endContent: value}
          : {renderLineAnnotation: () => value};
      // Generated ids differ from one render to the next.
      const withoutIds = (html: string) =>
        html.replace(/ (id|aria-controls|aria-labelledby)="[^"]*"/g, '');
      const omitted = render({source: {patch: patchOf(FILE)}});
      const omittedHtml = withoutIds(omitted.container.innerHTML);
      omitted.unmount();

      const {container, unmount} = render({
        source: {patch: patchOf(FILE)},
        ...slotProps,
      });
      if (value === 0) {
        expect(getAllByText('0', container).length).toBeGreaterThan(0);
      } else {
        expect(withoutIds(container.innerHTML)).toBe(omittedHtml);
      }
      unmount();
    },
  );

  it('forwards ref, className, and DOM props to the root', () => {
    const ref: {current: HTMLDivElement | null} = {current: null};
    render({
      source: {patch: patchOf(FILE)},
      elementRef: ref,
      className: 'custom',
      'data-testid': 'viewer',
      viewMode: 'split',
    });
    const root = screen.getByTestId('viewer');
    expect(ref.current).toBe(root);
    expect(root.classList.contains('custom')).toBe(true);
    expect(root.classList.contains('astryx-code-diff')).toBe(true);
    expect(root.getAttribute('data-view-mode')).toBe('split');
  });

  describe('input (FR18)', () => {
    /** The status token in the file header, if any. */
    const statusOf = () => {
      const header = document.querySelector('.astryx-code-diff-header');
      return header == null
        ? []
        : ['Added', 'Deleted', 'Renamed'].filter(
            label => queryByText(label, header) != null,
          );
    };

    it('diffs two texts and names the file from path', () => {
      render({
        source: {before: 'a\nb\nc\n', after: 'a\nB\nc\n', path: 'x.ts'},
      });
      expect(screen.getByText('x.ts')).not.toBeNull();
      expect(screen.getByText('1 line added, 1 line removed')).toBeTruthy();
      expect(statusOf()).toEqual([]);
    });

    it('marks a file added, deleted, or renamed from the texts and paths', () => {
      const added = render({source: {before: null, after: 'a\n', path: 'n.ts'}});
      expect(statusOf()).toEqual(['Added']);
      added.unmount();
      const deleted = render({source: {before: 'a\n', after: null, path: 'o.ts'}});
      expect(statusOf()).toEqual(['Deleted']);
      deleted.unmount();
      render({
        source: {before: 'a\n', after: 'b\n', path: 'b.ts', oldPath: 'a.ts'},
      });
      expect(statusOf()).toEqual(['Renamed']);
      expect(screen.getByText('a.ts → b.ts')).not.toBeNull();
    });

    it('shows and infers from `path` for a deleted file with another oldPath', () => {
      const texts = render({
        source: {
          before: 'const a = 1;\n',
          after: null,
          path: 'y.ts',
          oldPath: 'z.md',
        },
      });
      expect(statusOf()).toEqual(['Deleted']);
      expect(screen.getByText('y.ts')).not.toBeNull();
      expect(screen.queryByText('z.md')).toBeNull();
      expect(
        texts.container.querySelector('.astryx-token-keyword'),
      ).not.toBeNull();
      texts.unmount();
      const patch = [
        'diff --git a/z.md b/z.md',
        'deleted file mode 100644',
        '--- a/z.md',
        '+++ /dev/null',
        '@@ -1 +0,0 @@',
        '-const a = 1;',
        '',
      ].join('\n');
      const {container, unmount} = render({
        source: {patch, path: 'y.ts', oldPath: 'z.md'},
      });
      expect(statusOf()).toEqual(['Deleted']);
      expect(screen.getByText('y.ts')).not.toBeNull();
      expect(screen.queryByText('z.md')).toBeNull();
      expect(container.querySelector('.astryx-token-keyword')).not.toBeNull();
      unmount();
    });

    it('reads a patch as written, without diffing it again', () => {
      const {container} = render({
        source: {patch: '@@ -1,1 +1,1 @@\n-same\n+same\n', path: 'x.ts'},
      });
      expect(changedCodeCells(container, 'removed')).toHaveLength(1);
      expect(changedCodeCells(container, 'added')).toHaveLength(1);
    });

    it('takes paths and status from the patch header, and path and oldPath over it', () => {
      const patch = patchOf(FILE);
      const fromHeader = render({source: {patch}});
      expect(screen.getByText('src/greet.ts')).not.toBeNull();
      fromHeader.unmount();
      const renamed = render({source: {patch, path: 'src/hello.ts'}});
      expect(screen.getByText('src/hello.ts')).not.toBeNull();
      expect(statusOf()).toEqual([]);
      renamed.unmount();
      render({source: {patch, oldPath: 'src/old.ts'}});
      expect(screen.getByText('src/old.ts → src/greet.ts')).not.toBeNull();
      expect(statusOf()).toEqual(['Renamed']);
    });

    it('shows the first file of a multi-file patch and warns in development', () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      const second = patchOf({...FILE, oldPath: 'b.ts', newPath: 'b.ts'});
      render({source: {patch: patchOf(FILE) + second}});
      expect(screen.getByText('src/greet.ts')).not.toBeNull();
      expect(screen.queryByText('b.ts')).toBeNull();
      expect(warn).toHaveBeenCalledWith(
        expect.stringContaining('splitUnifiedDiff'),
      );
      warn.mockRestore();
    });

    it('takes exactly one source shape', () => {
      // 上游用 JSX 的 @ts-expect-error 断言类型互斥；本移植保留同一组编译期
      // 断言（vue-tsc 会检查这个文件，错误缺失即编译失败）。
      const check = (props: CodeDiffProps) => props;
      check({
        // @ts-expect-error: both shapes together.
        source: {before: 'a', after: 'b', patch: '@@ -1 +1 @@'},
      });
      // @ts-expect-error: no input in the source.
      check({source: {path: 'a.ts'}});
      // @ts-expect-error: contextLines belongs to two texts.
      check({source: {patch: '@@ -1 +1 @@', contextLines: 1}});
      check({
        source: {before: 'a', after: 'b'},
        // @ts-expect-error: the input goes in source, not on CodeDiff.
        before: 'a',
      });
      expect(true).toBe(true);
    });
  });
});
