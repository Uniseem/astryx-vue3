// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 meta/astryx packages/lab/src/IconNext/index.ts

/**
 * @file index.ts
 * @input IconNext, glyph helpers, the starter glyphs and topoicon icon sets
 * @output Barrel exports for the IconNext Lab component
 * @position Lab IconNext entry; re-exported from packages/lab/src/index.ts
 */

export {default as IconNext} from './IconNext.vue';
export type {IconNextProps, TopoiconVariant} from './IconNext.types';
export {topoiconGlyphs, isTopoiconGlyph, type TopoiconGlyph} from './glyphs';
export {topoiconStarterGlyphs} from './starterGlyphs';
export {
  define as defineTopoiconSet,
  withAxis as withTopoiconAxis,
  standard as topoiconStandardSet,
  mono as topoiconMonoSet,
} from '../topoicon/generate/iconSet';
export type {
  AxisDecl as TopoiconAxis,
  IconSet as TopoiconSet,
  PixelGrid as TopoiconPixelGrid,
} from '../topoicon/generate/glyphTypes';
