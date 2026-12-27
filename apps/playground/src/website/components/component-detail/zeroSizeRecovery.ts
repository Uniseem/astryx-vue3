// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file Zero-size recovery for the docsite's example and showcase frames.
 * Vue port of upstream `component-detail/zeroSizeRecovery.ts`.
 * @input A frame element whose first element child is the preview's box, the
 *   frame's current loaded preview (null while none is loaded), and its layout.
 * @output Whether the frame recovers its preview: true once the preview's box
 *   has zero width and some height while the frame itself has width.
 */

import {onBeforeUnmount, ref, watch, type Ref} from 'vue';

function isCollapsed(frame: Element, box: Element): boolean {
  const frameBox = frame.getBoundingClientRect();
  const previewBox = box.getBoundingClientRect();
  return frameBox.width > 0 && previewBox.width === 0 && previewBox.height > 0;
}

/**
 * Watches `frameRef` while it shows `preview`. The frame's first element
 * child is the preview's box. When that box has zero width and some height in
 * a frame that has width, `recovered` turns true and the frame offers the
 * preview its width. A new preview or layout token starts unrecovered,
 * matching upstream's identity-keyed reset.
 */
export function useZeroSizeRecovery(
  frameRef: Ref<HTMLElement | null>,
  preview: Ref<unknown>,
  layout: Ref<unknown>,
): {recovered: Ref<boolean>} {
  const recovered = ref(false);
  let stopObserving: (() => void) | null = null;

  function detach(): void {
    stopObserving?.();
    stopObserving = null;
  }

  function attach(): void {
    detach();
    recovered.value = false;
    const frame = frameRef.value;
    if (frame == null || preview.value == null || typeof ResizeObserver === 'undefined') {
      return;
    }
    let observedBox: Element | null = null;
    let boxObserver: ResizeObserver | null = null;
    const check = (): void => {
      const box = frame.firstElementChild;
      if (box !== observedBox) {
        boxObserver?.disconnect();
        boxObserver = null;
        observedBox = box;
        if (box != null) {
          boxObserver = new ResizeObserver(check);
          boxObserver.observe(box);
        }
      }
      if (box == null || !isCollapsed(frame, box)) {
        return;
      }
      recovered.value = true;
    };
    const frameObserver = new ResizeObserver(check);
    frameObserver.observe(frame);
    check();
    stopObserving = () => {
      frameObserver.disconnect();
      boxObserver?.disconnect();
    };
  }

  watch([frameRef, preview, layout], attach, {flush: 'post'});
  onBeforeUnmount(detach);

  return {recovered};
}
