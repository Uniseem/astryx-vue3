// Copyright (c) Meta Platforms, Inc. and affiliates.
// Vue replication of apps/docsite/src/app/playground/themeEditor/icons.tsx —
// Lucide glyph paths (ISC license), rendered at the 16px the editor expects.

/**
 * @file icons.ts
 * @output the eight RawTokensPanel token-category icons as Vue components
 * @position playground/themeEditor — icon shim (upstream aliases internal icon
 *   names to Lucide; we render the same Lucide glyphs directly).
 */
import {defineComponent, h, type PropType} from 'vue';

type GlyphChild = [tag: string, attrs: Record<string, string>];

function lucide(name: string, children: GlyphChild[]) {
  return defineComponent({
    name,
    props: {size: {type: [Number, String] as PropType<number | string>, default: 16}},
    setup: props => () =>
      h(
        'svg',
        {
          xmlns: 'http://www.w3.org/2000/svg',
          width: props.size,
          height: props.size,
          viewBox: '0 0 24 24',
          fill: 'none',
          stroke: 'currentColor',
          'stroke-width': '2',
          'stroke-linecap': 'round',
          'stroke-linejoin': 'round',
          'aria-hidden': 'true',
          style: {display: 'block'},
        },
        children.map(([tag, attrs]) => h(tag, attrs)),
      ),
  });
}

const path = (d: string): GlyphChild => ['path', {d}];
const circle = (cx: number, cy: number, r: number, fill?: string): GlyphChild => [
  'circle',
  {cx: String(cx), cy: String(cy), r: String(r), ...(fill ? {fill} : {})},
];
const rect = (
  x: number,
  y: number,
  width: number,
  height: number,
  rx?: number,
  ry?: number,
): GlyphChild => [
  'rect',
  {
    x: String(x), y: String(y), width: String(width), height: String(height),
    ...(rx == null ? {} : {rx: String(rx)}),
    ...(ry == null ? {} : {ry: String(ry)}),
  },
];

// RawTokensPanel token-category icons (upstream lucide: Palette)
export const PaletteOutline16Icon = lucide('PaletteOutline16Icon', [
  path('M12 22a1 1 0 0 1 0-20 10 9 0 0 1 10 9 5 5 0 0 1-5 5h-2.25a1.75 1.75 0 0 0-1.4 2.8l.3.4a1.75 1.75 0 0 1-1.4 2.8z'),
  circle(13.5, 6.5, 0.5, 'currentColor'),
  circle(17.5, 10.5, 0.5, 'currentColor'),
  circle(6.5, 12.5, 0.5, 'currentColor'),
  circle(8.5, 7.5, 0.5, 'currentColor'),
]);

// upstream lucide: LayoutGrid
export const FourRectangleGridOutline16Icon = lucide('FourRectangleGridOutline16Icon', [
  rect(3, 3, 7, 7, 1),
  rect(14, 3, 7, 7, 1),
  rect(14, 14, 7, 7, 1),
  rect(3, 14, 7, 7, 1),
]);

// upstream lucide: Copy
export const FrameDashedOutline16Icon = lucide('FrameDashedOutline16Icon', [
  rect(8, 8, 14, 14, 2, 2),
  path('M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2'),
]);

// upstream lucide: Languages
export const BigALittleAOutline16Icon = lucide('BigALittleAOutline16Icon', [
  path('m5 8 6 6'),
  path('m4 14 6-6 2-3'),
  path('M2 5h12'),
  path('M7 2h1'),
  path('m22 22-5-10-5 10'),
  path('M14 18h6'),
]);

// upstream lucide: Maximize2
export const AspectRatioOutline16Icon = lucide('AspectRatioOutline16Icon', [
  path('M15 3h6v6'),
  path('m21 3-7 7'),
  path('m3 21 7-7'),
  path('M9 21H3v-6'),
]);

// upstream lucide: Layers
export const SquareOutline16Icon = lucide('SquareOutline16Icon', [
  path('M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z'),
  path('M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12'),
  path('M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17'),
]);

// upstream lucide: Clock
export const StopwatchOutline16Icon = lucide('StopwatchOutline16Icon', [
  circle(12, 12, 10),
  path('M12 6v6l4 2'),
]);

// upstream lucide: Zap
export const BoltOutline16Icon = lucide('BoltOutline16Icon', [
  path('M15.914 4a1.5 1.5 0 00-2.474-1.561l-9 9A1.5 1.5 0 005.5 14h4.002a.5.5 0 01.471.666L8.086 20a1.5 1.5 0 002.475 1.56l9-9A1.5 1.5 0 0018.5 10h-3.997a.5.5 0 01-.472-.667z'),
]);
