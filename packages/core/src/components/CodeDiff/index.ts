// Copyright (c) Meta Platforms, Inc. and affiliates.
// 对应 meta/astryx main @ c753a1b4 packages/core/src/CodeDiff/index.ts 的导出集合。

/**
 * @file index.ts
 * @output CodeDiff 组件 + 其 props/source/line anchor/value 类型 +
 *   splitUnifiedDiff 与 UnifiedDiffFile（与官方 index.ts 导出集合一致）
 * @position `@syntrofic/core/CodeDiff` 子路径入口；由 packages/core/src/index.ts re-export。
 */

export {default as CodeDiff} from './CodeDiff.vue';
export type {
  CodeDiffChangeIndicator,
  CodeDiffInlineHighlight,
  CodeDiffProps,
  CodeDiffSource,
  CodeDiffViewMode,
} from './CodeDiff.types';
export type {CodeDiffLineRef} from './codeDiffRows';
export {splitUnifiedDiff} from './splitUnifiedDiff';
export type {UnifiedDiffFile} from './splitUnifiedDiff';
