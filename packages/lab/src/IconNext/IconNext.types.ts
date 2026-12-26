// Copyright (c) Meta Platforms, Inc. and affiliates.
import type {IconProps, IconVariant} from '@syntrofic/core/Icon';
import type {TopoiconGlyph} from './glyphs';
import type {AxisTypes, IconSet, PixelGrid} from '../topoicon/generate/glyphTypes';

/** Variants a topoicon glyph can carry. A set may ship others. */
export type TopoiconVariant = 'outline' | 'filled' | 'duotone';

/** Props for IconNext: every core Icon prop, plus glyph data and axis values. */
export interface IconNextProps extends Omit<IconProps, 'icon' | 'variant'> {
  /**
   * Icon to render: a semantic name, a namespaced name, an SVG component, or
   * a topoicon glyph (from `topoiconGlyphs()` or `topoiconStarterGlyphs`).
   */
  icon: IconProps['icon'] | TopoiconGlyph;
  /**
   * For a name, the theme's alternate artwork, as in core Icon. For a glyph,
   * the glyph variant: `'outline'` (default), `'filled'` or `'duotone'`. A
   * variant the glyph does not ship draws its outline (or its first variant)
   * with the same axes.
   */
  variant?: IconVariant | TopoiconVariant | (string & {});
  /**
   * Glyph only. The stroke weight, a value of the icon set's weight axis. The
   * standard set takes 300, 400, 500 (default), 600 or 700. Heavier weights
   * never close a counter or a gap.
   */
  weight?: number;
  /**
   * Glyph only. Draws the glyph on a grid of square cells across the frame:
   * 8, 10, 12, 16 or 24. `0` (default) draws it smooth.
   */
  pixelGrid?: PixelGrid;
  /**
   * Glyph only. The icon set that owns the axes. Defaults to the standard set.
   * A theme can swap one axis with `withTopoiconAxis`.
   */
  set?: IconSet<AxisTypes>;
  /**
   * Glyph only. Values of the glyph's own axes, such as a battery `level`.
   * Undeclared axes are ignored. When set, the glyph's value wording (for
   * example "Battery 60%") becomes the accessible name unless `label` is
   * given; `label=""` keeps the icon decorative.
   */
  axes?: Readonly<Record<string, number>>;
}
