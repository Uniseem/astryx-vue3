// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自上游 meta/astryx main @ c753a1b4 CodeDiff.syntaxTheme.test.tsx（306 行）。
//
// RTL/构建差异适配（断言意图不变）：
// - 上游 StyleX 把组件样式以原子类注入文档；本仓 SFC `<style>` 被 vitest
//   `css:false` 剥离，因此在 beforeAll 手工把 CodeDiff.vue 的 `<style>` 内容
//   注入 document.head（`?raw` 读取 + 正则提取）。highlightStyles 由组件
//   挂载时自行注入（与上游一致）。
// - 上游 `declaredValue` 断言「恰好一条匹配规则」依赖 StyleX 编译期属性合并
//   （后者覆盖前者，同名属性只留一条声明）；本仓按契约 §3.15 用**类叠加**
//   表达同一覆盖方向，匹配规则可能多条、由层叠裁决。适配：`declaredValue`
//   按（特异度, 文档顺序）取**层叠赢家**——视觉上等价于上游的唯一声明。
// - `tint()` 的空格形式对齐本仓 CSS 原文（`, ` 分隔；jsdom cssom 保留原始
//   空白，上游 StyleX 编译产物无空格）。

/**
 * @file CodeDiff.syntaxTheme.test.ts
 * @input CodeDiff, the Astryx default syntax tokens, and every syntax preset
 * @output Tests that each hunk-area colour resolves from the syntax theme's
 *   slots, and that a syntax-theme switch repaints the same DOM nodes
 * @position Syntax-theme compatibility evidence for CodeDiff
 */

import {afterEach, beforeAll, describe, expect, it} from 'vitest';
import {defineComponent, h, nextTick, type Component} from 'vue';
import {mount} from '@vue/test-utils';

import SyntaxTheme from '../../theme/syntax/SyntaxTheme.vue';
import {
  syntaxThemeStyle,
  type SyntaxThemeDefinition,
} from '../../theme/syntax/defineSyntaxTheme';
import {allSyntaxPresets, dracula, githubLight} from '../../theme/syntax/presets';
import {syntaxTokenDefaults} from '../../theme/syntax/tokens';
import CodeDiff from './CodeDiff.vue';
import type {DiffFile} from './diffTypes';
import {patchOf} from './__tests__/patchOf';
import sfcSource from './CodeDiff.vue?raw';

// vitest 的 `css:false` 剥掉 SFC 样式；本文件的断言扫描 document.styleSheets，
// 需要组件规则真实存在于文档中。
beforeAll(() => {
  if (document.querySelector('style[data-codediff-test-styles]') != null) {
    return;
  }
  const match = /<style>([\s\S]*?)<\/style>/.exec(sfcSource);
  if (match == null || match[1] == null) {
    throw new Error('CodeDiff.vue: no <style> block found');
  }
  const style = document.createElement('style');
  style.setAttribute('data-codediff-test-styles', '');
  style.textContent = match[1];
  document.head.appendChild(style);
});

afterEach(() => {
  document.body.innerHTML = '';
});

const HUNK_HEADER = '@@ -1,2 +1,2 @@';

const FILE: DiffFile = {
  oldPath: 'cart.ts',
  newPath: 'cart.ts',
  status: 'modified',
  isBinary: false,
  hunks: [
    {
      header: HUNK_HEADER,
      oldStart: 1,
      oldLines: 2,
      newStart: 1,
      newLines: 2,
      lines: [
        {
          kind: 'context',
          content: 'let count = 1;',
          oldLineNumber: 1,
          newLineNumber: 1,
        },
        {
          kind: 'removed',
          content: 'const total = price * qty;',
          oldLineNumber: 2,
          newLineNumber: null,
        },
        {
          kind: 'added',
          content: 'const total = price * quantity;',
          oldLineNumber: null,
          newLineNumber: 2,
        },
      ],
    },
  ],
};

const SYNTAX_VAR = /var\((--color-syntax-[a-z-]+)\)/g;

type SyntaxSlot = keyof typeof syntaxTokenDefaults;

// ---------------------------------------------------------------------------
// screen helpers（本文件用到的最小 RTL 语义）
// ---------------------------------------------------------------------------

function nodeText(element: Element): string {
  return Array.from(element.childNodes)
    .filter(node => node.nodeType === 3)
    .map(node => node.textContent ?? '')
    .join('')
    .replace(/\s+/g, ' ')
    .trim();
}

function getAllByText(text: string, root: ParentNode = document): Element[] {
  return Array.from(root.querySelectorAll('*')).filter(
    element => nodeText(element) === text,
  );
}

function getByText(text: string): Element {
  const found = getAllByText(text);
  if (found.length !== 1) {
    throw new Error(`getByText(${JSON.stringify(text)}): ${found.length} matches`);
  }
  // 上方 length!==1 已 throw，索引必然有值（noUncheckedIndexedAccess 打字）。
  return found[0] as Element;
}

const screen = {getByText};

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

// ---------------------------------------------------------------------------
// 样式表扫描（上游 declaredValues 逐字 + 层叠赢家适配）
// ---------------------------------------------------------------------------

interface DeclaredMatch {
  value: string;
  specificity: [number, number, number];
  order: number;
}

/** 近似特异度：id / 类+属性+伪类 / 元素+伪元素（`:is()` 计入内部选择器）。 */
function specificityOf(selectorText: string): [number, number, number] {
  const withoutStrings = selectorText.replace(/"[^"]*"|'[^']*'/g, '');
  const ids = (withoutStrings.match(/#[\w-]+/g) ?? []).length;
  const classes = (withoutStrings.match(/\.[\w-]+/g) ?? []).length;
  const attrs = (withoutStrings.match(/\[[^\]]*\]/g) ?? []).length;
  const pseudoElements = (withoutStrings.match(/::[\w-]+/g) ?? []).length;
  const pseudoClasses = (withoutStrings.match(/(?<!:):[\w-]+(?:\([^)]*\))?/g) ?? []).length;
  return [ids, classes + attrs + pseudoClasses, pseudoElements];
}

function compareSpecificity(a: [number, number, number], b: [number, number, number]): number {
  for (let i = 0; i < 3; i++) {
    // 定长元组的下标访问（noUncheckedIndexedAccess 打字）。
    const left = a[i] as number;
    const right = b[i] as number;
    if (left !== right) {
      return left - right;
    }
  }
  return 0;
}

/** Each value that `property` takes from a plain style rule on `element`. */
function declaredMatches(element: Element, property: string): DeclaredMatch[] {
  const values: DeclaredMatch[] = [];
  let order = 0;
  const visit = (rules: CSSRuleList) => {
    for (const rule of Array.from(rules)) {
      order++;
      if (rule instanceof CSSStyleRule) {
        let isMatch = false;
        try {
          isMatch = element.matches(rule.selectorText);
        } catch {
          // A selector with a pseudo-element never matches an element.
        }
        const value = rule.style.getPropertyValue(property).trim();
        if (isMatch && value !== '') {
          values.push({value, specificity: specificityOf(rule.selectorText), order});
        }
      } else if (
        !(rule instanceof CSSMediaRule) &&
        !(rule instanceof CSSSupportsRule) &&
        'cssRules' in rule
      ) {
        visit((rule as CSSGroupingRule).cssRules);
      }
    }
  };
  for (const sheet of Array.from(document.styleSheets)) {
    visit(sheet.cssRules);
  }
  return values;
}

function declaredValues(element: Element, property: string): string[] {
  return declaredMatches(element, property).map(match => match.value);
}

/**
 * The value `property` cascades to on `element`: the highest-specificity
 * matching rule, ties broken by document order. 上游断言唯一匹配（StyleX
 * 编译期属性合并保证）；本仓类叠加下同属性可有多条匹配，层叠赢家即视觉值。
 */
function declaredValue(element: Element, property: string): string {
  const matches = declaredMatches(element, property);
  expect(
    matches.length,
    `${property} on ${element.outerHTML.slice(0, 80)}`,
  ).toBeGreaterThan(0);
  // 上方 length>0 已断言，索引必然有值（noUncheckedIndexedAccess 打字）。
  let winner = matches[0] as DeclaredMatch;
  for (const match of matches) {
    if (
      compareSpecificity(match.specificity, winner.specificity) > 0 ||
      (compareSpecificity(match.specificity, winner.specificity) === 0 &&
        match.order > winner.order)
    ) {
      winner = match;
    }
  }
  return winner.value;
}

/**
 * Replace each syntax slot reference with the value the DOM gives it: the
 * nearest ancestor that sets it inline (a SyntaxTheme), else the default.
 */
function resolveInDom(value: string, element: Element): string {
  return value.replace(SYNTAX_VAR, (_, slot: SyntaxSlot) => {
    for (let node: Element | null = element; node; node = node.parentElement) {
      const own = (node as HTMLElement).style?.getPropertyValue(slot).trim();
      if (own) {
        return resolveInDom(own, node);
      }
    }
    return resolveInDom(syntaxTokenDefaults[slot], element);
  });
}

/** The value a syntax theme (or the Astryx default) gives one slot. */
function slotValue(
  theme: SyntaxThemeDefinition | undefined,
  slot: SyntaxSlot,
): string {
  const own = theme == null ? undefined : syntaxThemeStyle(theme)[slot]?.trim();
  return (own ?? syntaxTokenDefaults[slot]).replace(
    SYNTAX_VAR,
    (_, inner: SyntaxSlot) => slotValue(theme, inner),
  );
}

function paint(element: Element, property: string): string {
  return resolveInDom(declaredValue(element, property), element);
}

function tint(theme: SyntaxThemeDefinition | undefined, slot: SyntaxSlot) {
  const colour = slotValue(theme, slot);
  // 本仓 CSS 原文的两个色标以 `, ` 分隔（jsdom cssom 保留原始空白）。
  return `linear-gradient(${colour}, ${colour})`;
}

/** The code cell of the changed line, found from its hidden change label. */
function codeCell(label: 'Added' | 'Removed'): Element {
  const marker = screen.getByText(label).closest('td, [role="cell"]');
  const cell = marker?.nextElementSibling;
  expect(cell).not.toBeNull();
  return cell as Element;
}

function markerCell(label: 'Added' | 'Removed'): Element {
  return screen.getByText(label).closest('td, [role="cell"]') as Element;
}

/** The inline change mark inside a changed code cell. */
function changeMark(cell: Element): Element {
  const mark = Array.from(cell.children).find(
    child =>
      child.tagName === 'SPAN' && !child.className.includes('astryx-token-'),
  );
  expect(mark).toBeDefined();
  return mark as Element;
}

const THEMES: ReadonlyArray<[string, SyntaxThemeDefinition | undefined]> = [
  ['Astryx default', undefined],
  ...allSyntaxPresets.map(
    preset => [preset.name, preset] as [string, SyntaxThemeDefinition],
  ),
];

describe('CodeDiff syntax themes', () => {
  it.each(THEMES)('paints every hunk-area colour from %s', (_, theme) => {
    const {container, unmount} = render({
      source: {patch: patchOf(FILE)},
      syntaxTheme: theme,
    });
    const added = codeCell('Added');
    const removed = codeCell('Removed');

    const keyword = added.querySelector('.astryx-token-keyword');
    expect(keyword).not.toBeNull();
    expect(paint(keyword as Element, 'color')).toBe(
      slotValue(theme, '--color-syntax-keyword'),
    );

    expect(paint(added, 'background-image')).toBe(
      tint(theme, '--color-syntax-added'),
    );
    expect(paint(removed, 'background-image')).toBe(
      tint(theme, '--color-syntax-removed'),
    );
    expect(paint(markerCell('Added'), 'color')).toBe(
      slotValue(theme, '--color-syntax-added-marker'),
    );
    expect(paint(markerCell('Removed'), 'color')).toBe(
      slotValue(theme, '--color-syntax-removed-marker'),
    );

    // The inline mark lays its row's slot again over the row tint.
    expect(paint(changeMark(added), 'background-color')).toBe(
      slotValue(theme, '--color-syntax-added'),
    );
    expect(paint(changeMark(removed), 'background-color')).toBe(
      slotValue(theme, '--color-syntax-removed'),
    );

    const hunkHeader = screen.getByText(HUNK_HEADER).parentElement as Element;
    expect(paint(hunkHeader, 'background-color')).toBe(
      slotValue(theme, '--color-syntax-diff-header'),
    );
    expect(paint(hunkHeader, 'color')).toBe(
      slotValue(theme, '--color-syntax-punctuation'),
    );

    // No colour in the hunk area comes from anything but a syntax slot.
    const table = container.querySelector('table') as Element;
    for (const element of [table, ...Array.from(table.querySelectorAll('*'))]) {
      for (const property of [
        'color',
        'background-color',
        'background-image',
      ]) {
        for (const value of declaredValues(element, property)) {
          expect(
            value
              .replace(SYNTAX_VAR, '')
              .replace(/linear-gradient\(\s*,\s*\)/, ''),
            `${property}: ${value}`,
          ).toMatch(/^(transparent|inherit|currentcolor|none)?$/i);
        }
      }
    }
    unmount();
  });

  it('repaints the same rows when the syntaxTheme prop changes', async () => {
    const {rerender} = render({
      source: {patch: patchOf(FILE)},
      syntaxTheme: dracula,
    });
    const added = codeCell('Added');
    const keyword = added.querySelector('.astryx-token-keyword') as Element;
    expect(paint(keyword, 'color')).toBe(
      slotValue(dracula, '--color-syntax-keyword'),
    );

    await rerender({source: {patch: patchOf(FILE)}, syntaxTheme: githubLight});
    expect(codeCell('Added')).toBe(added);
    expect(added.querySelector('.astryx-token-keyword')).toBe(keyword);
    expect(paint(keyword, 'color')).toBe(
      slotValue(githubLight, '--color-syntax-keyword'),
    );
    expect(paint(added, 'background-image')).toBe(
      tint(githubLight, '--color-syntax-added'),
    );
  });

  it('repaints remounted rows when a syntaxTheme is added where none was set', async () => {
    const {rerender} = render({source: {patch: patchOf(FILE)}});
    const added = codeCell('Added');
    expect(paint(added, 'background-image')).toBe(
      tint(undefined, '--color-syntax-added'),
    );

    await rerender({source: {patch: patchOf(FILE)}, syntaxTheme: dracula});
    // The theme wrapper is new, so the rows are new nodes.
    const remounted = codeCell('Added');
    expect(remounted).not.toBe(added);
    const keyword = remounted.querySelector('.astryx-token-keyword') as Element;
    expect(paint(keyword, 'color')).toBe(
      slotValue(dracula, '--color-syntax-keyword'),
    );
    expect(paint(remounted, 'background-image')).toBe(
      tint(dracula, '--color-syntax-added'),
    );
  });

  it('repaints the same rows when an enclosing SyntaxTheme switches', async () => {
    const Host = defineComponent({
      props: {theme: {type: Object, required: true}},
      setup(props) {
        return () =>
          h(
            SyntaxTheme as Component,
            {theme: props.theme},
            {
              default: () =>
                h(CodeDiff as Component, {source: {patch: patchOf(FILE)}}),
            },
          );
      },
    });
    const wrapper = mount(Host, {
      props: {theme: dracula},
      attachTo: document.body,
    });
    await nextTick();
    const added = codeCell('Added');
    const marker = markerCell('Added');

    await wrapper.setProps({theme: githubLight});
    await nextTick();
    expect(codeCell('Added')).toBe(added);
    expect(markerCell('Added')).toBe(marker);
    expect(paint(added, 'background-image')).toBe(
      tint(githubLight, '--color-syntax-added'),
    );
    expect(paint(marker, 'color')).toBe(
      slotValue(githubLight, '--color-syntax-added-marker'),
    );
    wrapper.unmount();
  });
});
