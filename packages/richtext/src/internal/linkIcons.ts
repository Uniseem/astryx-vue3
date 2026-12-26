// Copyright (c) Meta Platforms, Inc. and affiliates.
import {h} from 'vue';
const glyph = (d: string) => h('svg', {width: 16, height: 16, viewBox: '0 0 24 24', fill: 'none', 'aria-hidden': 'true'}, [
  h('path', {d, stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round'}),
]);
export const unlinkIcon = () => glyph('M18 13l2-2a5 5 0 0 0-7-7l-2 2M6 11l-2 2a5 5 0 0 0 7 7l2-2M8 2v3M2 8h3M16 22v-3M22 16h-3');
export const editIcon = () => glyph('M4 20h4L19 9a2.83 2.83 0 0 0-4-4L4 16zM13.5 6.5l4 4');
