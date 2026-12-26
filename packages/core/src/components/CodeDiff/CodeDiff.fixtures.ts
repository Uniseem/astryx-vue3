// Copyright (c) Meta Platforms, Inc. and affiliates.
// CodeDiff parity fixtures（parity-dom 的输入；每个枚举值 + 每个条件分支至少一例）。
//
// 注意：parity:dom 需要官方 React 侧实现做对照，而 .reference（0.7.23）早于
// CodeDiff 进入 core 的版本（main @ c753a1b4），在参考包更新前本文件是
// fixtures 备案，parities 暂不可跑——见 docs/parity/CodeDiff.md。
//
// 不可 JSON 序列化的 props（renderLineAnnotation / onLineNumberClick /
// syntaxTheme / codeLanguages 语言值）不进 fixtures，由 CodeDiff.test.ts 覆盖。

/**
 * @file CodeDiff.fixtures.ts
 * @output CodeDiff 的 parity fixtures
 * @position `node scripts/parity/parity-dom.mjs CodeDiff` 的输入（待参考包更新）。
 *
 * 覆盖：
 * - 输入分支：{before,after} / 带 git header 的 patch / 无 header 的裸 patch /
 *   新增文件 / 删除文件 / 重命名 / 二进制 / 无内容变更 / contextLines 自定义；
 * - 枚举 props：viewMode unified/split × changeIndicator classic/bars/none ×
 *   inlineHighlight word/char/none；
 * - 布尔分支：hasLineNumbers false、isWrapped、hasChangeBackground false；
 * - 折叠：collapsible false / {defaultIsOpen:false}；无 path（无 header）；
 * - 大文件替换块（isReplacedBlock 折叠行）；
 * - maxHeight 数字与字符串；endContent 字符串；language 显式字符串；
 * - className / data-* 透传。
 */

const SIMPLE_PATCH = `diff --git a/src/greet.ts b/src/greet.ts
index 257cc56..5716ca5 100644
--- a/src/greet.ts
+++ b/src/greet.ts
@@ -1,3 +1,4 @@
 export function greet(name: string) {
-  return 'Hello ' + name;
+  const greeting = 'Hello';
+  return \`\${greeting}, \${name}\`;
 }
`;

const BARE_PATCH = `@@ -1,2 +1,2 @@
-const oldValue = 1;
+const newValue = 2;
 keep();
`;

const ADDED_PATCH = `diff --git a/src/new.ts b/src/new.ts
new file mode 100644
--- /dev/null
+++ b/src/new.ts
@@ -0,0 +1,2 @@
+export const answer = 42;
+export const question = 'unknown';
`;

const DELETED_PATCH = `diff --git a/src/old.ts b/src/old.ts
deleted file mode 100644
--- a/src/old.ts
+++ /dev/null
@@ -1,2 +0,0 @@
-export const legacy = true;
-export const unused = 0;
`;

const RENAMED_PATCH = `diff --git a/src/before.ts b/src/after.ts
similarity index 88%
rename from src/before.ts
rename to src/after.ts
--- a/src/before.ts
+++ b/src/after.ts
@@ -1,2 +1,2 @@
-export const name = 'before';
+export const name = 'after';
 export const same = true;
`;

const BINARY_PATCH = `diff --git a/assets/logo.png b/assets/logo.png
index 5a0b3c1..f2e1a09 100644
Binary files a/assets/logo.png and b/assets/logo.png differ
`;

const MODE_ONLY_PATCH = `diff --git a/src/run.sh b/src/run.sh
old mode 100644
new mode 100755
`;

const TWO_TEXTS = {
  before: 'export function add(a: number, b: number) {\n  return a + b;\n}\n',
  after: 'export function add(a: number, b: number) {\n  const sum = a + b;\n  return sum;\n}\n',
  path: 'src/math.ts',
} as const;

/** 一个被整块替换（isReplacedBlock）的 patch：旧侧 40 行全删、新侧 40 行全加。 */
function replacedBlockPatch(): string {
  const removed = Array.from({length: 40}, (_, i) => `-line old ${i + 1}`).join('\n');
  const added = Array.from({length: 40}, (_, i) => `+line new ${i + 1}`).join('\n');
  return `diff --git a/src/blob.ts b/src/blob.ts
--- a/src/blob.ts
+++ b/src/blob.ts
@@ -1,42 +1,42 @@
 head();
${removed}
${added}
 tail();
`;
}

export const fixtures = [
  // ---- 输入分支 ----
  {name: 'patch-header-unified', props: {source: {patch: SIMPLE_PATCH}}},
  {name: 'patch-bare-no-header', props: {source: {patch: BARE_PATCH}}},
  {name: 'two-texts', props: {source: {...TWO_TEXTS}}},
  {name: 'two-texts-context-1', props: {source: {...TWO_TEXTS, contextLines: 1}}},
  {name: 'patch-added-file', props: {source: {patch: ADDED_PATCH}}},
  {name: 'patch-deleted-file', props: {source: {patch: DELETED_PATCH}}},
  {name: 'patch-renamed-file', props: {source: {patch: RENAMED_PATCH}}},
  {name: 'patch-binary', props: {source: {patch: BINARY_PATCH}}},
  {name: 'patch-no-content-changes', props: {source: {patch: MODE_ONLY_PATCH}}},
  {
    name: 'two-texts-renamed-by-props',
    props: {source: {...TWO_TEXTS, oldPath: 'src/old-math.ts'}},
  },
  // ---- viewMode ----
  {name: 'split', props: {source: {patch: SIMPLE_PATCH}, viewMode: 'split'}},
  // ---- changeIndicator × viewMode ----
  {name: 'indicator-bars', props: {source: {patch: SIMPLE_PATCH}, changeIndicator: 'bars'}},
  {name: 'indicator-none', props: {source: {patch: SIMPLE_PATCH}, changeIndicator: 'none'}},
  {name: 'split-indicator-bars', props: {source: {patch: SIMPLE_PATCH}, viewMode: 'split', changeIndicator: 'bars'}},
  {name: 'split-indicator-none', props: {source: {patch: SIMPLE_PATCH}, viewMode: 'split', changeIndicator: 'none'}},
  // ---- inlineHighlight ----
  {name: 'highlight-char', props: {source: {patch: SIMPLE_PATCH}, inlineHighlight: 'char'}},
  {name: 'highlight-none', props: {source: {patch: SIMPLE_PATCH}, inlineHighlight: 'none'}},
  // ---- 布尔分支 ----
  {name: 'no-line-numbers', props: {source: {patch: SIMPLE_PATCH}, hasLineNumbers: false}},
  {name: 'split-no-line-numbers', props: {source: {patch: SIMPLE_PATCH}, viewMode: 'split', hasLineNumbers: false}},
  {name: 'wrapped', props: {source: {patch: SIMPLE_PATCH}, isWrapped: true}},
  {name: 'split-wrapped', props: {source: {patch: SIMPLE_PATCH}, viewMode: 'split', isWrapped: true}},
  {name: 'no-change-background', props: {source: {patch: SIMPLE_PATCH}, hasChangeBackground: false}},
  // ---- 折叠 ----
  {name: 'collapsible-false', props: {source: {patch: SIMPLE_PATCH}, collapsible: false}},
  {name: 'collapsible-default-closed', props: {source: {patch: SIMPLE_PATCH}, collapsible: {defaultIsOpen: false}}},
  {name: 'replaced-block-folded', props: {source: {patch: replacedBlockPatch()}}},
  {name: 'replaced-block-split', props: {source: {patch: replacedBlockPatch()}, viewMode: 'split'}},
  // ---- 杂项 props ----
  {name: 'max-height-number', props: {source: {patch: SIMPLE_PATCH}, maxHeight: 240}},
  {name: 'max-height-string', props: {source: {patch: SIMPLE_PATCH}, maxHeight: '20rem'}},
  {name: 'end-content-string', props: {source: {patch: SIMPLE_PATCH}, endContent: 'Viewed'}},
  {name: 'language-explicit', props: {source: {patch: SIMPLE_PATCH}, language: 'rust'}},
  {name: 'language-plaintext-on-unknown', props: {source: {patch: SIMPLE_PATCH, path: 'notes.unknownext'}}},
  {name: 'no-path-no-header', props: {source: {before: 'a\n', after: 'b\n'}}},
  {name: 'no-path-end-content-only', props: {source: {before: 'a\n', after: 'b\n'}, endContent: 'x'}},
  {
    name: 'classname-data-attrs',
    props: {source: {patch: SIMPLE_PATCH}, className: 'consumer', 'data-testid': 'diff'},
  },
] as const;
