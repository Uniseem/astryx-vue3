// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file TruncationTarget.ts — 移植上游 packages/charts/src/internal/TruncationTarget.tsx
 * @input A box over shortened chart text, in the user units of the SVG that
 *   draws it, an optional turn for text drawn at an angle, the SVG's CSS
 *   anchor name, and that text in full
 * @output Exports `TruncationTarget`, a hidden hover and tap target after the
 *   SVG, and `SvgTruncationTarget`, the same target inside the SVG for
 *   browsers without CSS anchor positioning. Each shows the full text in
 *   Core's truncation tooltip.
 * @position Private to the chart text whose records admit it: axis titles
 *   and category axis labels. The caller draws the text, estimates its box,
 *   names the SVG as a CSS anchor, and renders both targets: CSS shows one
 *   of them.
 *
 * Vue 移植说明：上游 React 的 `frame` 高阶渲染拆为 TruncationTarget /
 * SvgTruncationTarget 两个公开组件，内部共享 TargetCore（对应上游 Target）。
 * StyleX 的 `@supports (anchor-name: --a)` 显示/隐藏切换翻为 CSS 类规则
 * （见文件底部 injectTruncationTargetStyles）。
 */

import {defineComponent, h, ref, type CSSProperties} from 'vue';
import {
  TruncationTooltip,
  useTruncationTooltipInterest,
} from '@syntrofic/core/internal/line-clamp';

export interface TruncationTargetBox {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/** A turn of the target's box, for text drawn at an angle. */
export interface TruncationTargetRotation {
  /** Degrees, clockwise, as an SVG `rotate()` turns. */
  readonly angle: number;
  /** The center of the turn, from the box's top left corner. */
  readonly originX: number;
  readonly originY: number;
}

export interface TruncationTargetProps {
  /** The CSS anchor name of the SVG that draws the text, such as `--plot`. */
  readonly anchorName: string;
  /** The target's box, in CSS pixels from the SVG's top left corner. */
  readonly box: TruncationTargetBox;
  /** The turn of the box when the text draws at an angle. */
  readonly rotation?: TruncationTargetRotation;
  /** The full text that the tooltip shows. */
  readonly text: string;
}

export interface SvgTruncationTargetProps {
  /** The target's box, in the user units of the SVG element it renders in. */
  readonly box: TruncationTargetBox;
  /** The turn of the box when the text draws at an angle. */
  readonly rotation?: TruncationTargetRotation;
  /** The full text that the tooltip shows. */
  readonly text: string;
}

// The upstream StyleX `@supports` switch: where CSS anchor positioning works
// the HTML target after the SVG shows (and the in-SVG one hides); where it
// does not, only the in-SVG target shows.
let stylesInjected = false;
export function injectTruncationTargetStyles(): void {
  if (stylesInjected || typeof document === 'undefined') return;
  stylesInjected = true;
  const style = document.createElement('style');
  style.textContent = [
    '.astryx-charts-truncation-target-anchored{position:absolute}',
    '@supports not (anchor-name: --a){.astryx-charts-truncation-target-anchored{display:none}}',
    '@supports (anchor-name: --a){.astryx-charts-truncation-target-in-svg{visibility:hidden}}',
  ].join('\n');
  document.head.appendChild(style);
}

/**
 * The shared target: a pointer-only, aria-hidden span plus Core's truncation
 * tooltip. Mirrors upstream `Target`.
 */
const TargetCore = defineComponent(
  (props: {text: string; targetStyle?: CSSProperties; targetClass?: string}) => {
    const targetRef = ref<HTMLSpanElement | null>(null);
    const interest = useTruncationTooltipInterest(true, undefined, targetRef);
    return () => [
      h('span', {
        ref: targetRef,
        'aria-hidden': 'true',
        class: props.targetClass,
        style: props.targetStyle,
        onPointermove: interest.onPointerMove,
        onPointerleave: interest.onPointerLeave,
        onPointerdown: interest.onPointerDown,
      }),
      interest.isWanted.value
        ? h(TruncationTooltip, {
            anchorRef: targetRef,
            content: props.text,
            placement: 'above',
            interest,
          })
        : null,
    ];
  },
  {props: ['text', 'targetStyle', 'targetClass'], name: 'ChartTruncationTargetCore'},
);

/** The target after the SVG, where CSS anchor positioning works. */
export const TruncationTarget = defineComponent(
  (props: TruncationTargetProps) => {
    injectTruncationTargetStyles();
    return () => {
      const targetStyle: CSSProperties = {
        positionAnchor: props.anchorName,
        left: `calc(anchor(left) + ${props.box.x}px)`,
        top: `calc(anchor(top) + ${props.box.y}px)`,
        width: `${props.box.width}px`,
        height: `${props.box.height}px`,
      };
      if (props.rotation != null && props.rotation.angle !== 0) {
        targetStyle.transform = `rotate(${props.rotation.angle}deg)`;
        targetStyle.transformOrigin = `${props.rotation.originX}px ${props.rotation.originY}px`;
      }
      return h(TargetCore, {
        text: props.text,
        targetStyle,
        targetClass: 'astryx-charts-truncation-target-anchored',
      });
    };
  },
  {props: ['anchorName', 'box', 'rotation', 'text'], name: 'TruncationTarget'},
);

/** The target inside the SVG, where CSS anchor positioning does not work. */
export const SvgTruncationTarget = defineComponent(
  (props: SvgTruncationTargetProps) => {
    injectTruncationTargetStyles();
    return () => h(
      'foreignObject',
      {
        x: props.box.x,
        y: props.box.y,
        width: props.box.width,
        height: props.box.height,
        transform:
          props.rotation != null && props.rotation.angle !== 0
            ? `rotate(${props.rotation.angle} ${props.box.x + props.rotation.originX} ${props.box.y + props.rotation.originY})`
            : undefined,
        style: {pointerEvents: 'none'},
      },
      [
        h(TargetCore, {
          text: props.text,
          targetClass: 'astryx-charts-truncation-target-in-svg',
          targetStyle: {
            display: 'block',
            pointerEvents: 'auto',
            width: '100%',
            height: '100%',
          },
        }),
      ],
    );
  },
  {props: ['box', 'rotation', 'text'], name: 'SvgTruncationTarget'},
);
