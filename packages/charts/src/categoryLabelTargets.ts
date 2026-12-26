// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file categoryLabelTargets.ts — 移植上游 packages/charts/src/categoryLabelTargets.tsx
 * @input The targets of shortened category labels and the svg's anchor name
 * @output Exports `CategoryLabelTargetLayer`, the targets after the svg, and
 *   `CategoryLabelTargetsInSvg`, the same targets inside an axis for browsers
 *   without CSS anchor positioning
 * @position Rendered by Chart after its svg and by ChartAxis inside its
 *   group. Each draws a target for every shortened label that draws a glyph,
 *   in the first render that draws the label.
 */

import {defineComponent, h} from 'vue';
import {
  SvgTruncationTarget,
  TruncationTarget,
} from './internal/TruncationTarget';
import type {LabelTarget} from './labelRoom';

export const CategoryLabelTargetLayer = defineComponent(
  (props: {targets: readonly LabelTarget[]; anchorName: string}) => {
    return () => props.targets.map(target =>
      h(TruncationTarget, {
        key: target.key,
        anchorName: props.anchorName,
        box: target.box,
        rotation: target.rotation,
        text: target.text,
      }),
    );
  },
  {props: ['targets', 'anchorName'], name: 'CategoryLabelTargetLayer'},
);

export const CategoryLabelTargetsInSvg = defineComponent(
  (props: {targets: readonly LabelTarget[]}) => {
    return () => props.targets.map(target =>
      h(SvgTruncationTarget, {
        key: target.key,
        box: target.box,
        rotation: target.rotation,
        text: target.text,
      }),
    );
  },
  {props: ['targets'], name: 'CategoryLabelTargetsInSvg'},
);
