// Copyright (c) Meta Platforms, Inc. and affiliates.
import {expect, it, vi} from 'vitest';
import {holdMenuTouchOutside} from './inputHold';
import {outsideDismissalCount} from './outsidePress';

function pointer(target: Element, type: string, pointerId: number, y = 10, pointerType = 'touch') {
  const event = new PointerEvent(type, {pointerType, pointerId, clientX: 10, clientY: y,
    composed: true, bubbles: true, cancelable: true});
  target.dispatchEvent(event);
  return event;
}

it.each(['touch', 'pen'])('holds an outside %s press until lift while leaving owner and menu presses alone', pointerType => {
  const layer = document.createElement('div');
  const owner = document.createElement('button');
  const outside = document.createElement('button');
  document.body.append(layer, owner, outside);
  const count = outsideDismissalCount(document);
  const close = vi.fn();
  const release = holdMenuTouchOutside(layer, owner, close);
  try {
    for (const target of [owner, layer]) {
      expect(pointer(target, 'pointerdown', 1, 10, pointerType).defaultPrevented).toBe(false);
      pointer(target, 'pointerup', 1, 10, pointerType);
    }
    expect(pointer(outside, 'pointerdown', 2, 10, pointerType).defaultPrevented).toBe(true);
    expect(close).not.toHaveBeenCalled();
    pointer(outside, 'pointerup', 2, 10, pointerType);
    expect(close).toHaveBeenCalledOnce();
    expect(outsideDismissalCount(document)).toBe(count + 1);
    release();
    expect(pointer(outside, 'pointerdown', 3, 10, pointerType).defaultPrevented).toBe(false);
    pointer(outside, 'pointerup', 3, 10, pointerType);
  } finally {
    release();
    layer.remove(); owner.remove(); outside.remove();
  }
});

it('dismisses on pan without cancelling the move or dismissing a second time on lift', () => {
  const layer = document.createElement('div');
  document.body.append(layer);
  const close = vi.fn();
  const release = holdMenuTouchOutside(layer, null, close);
  try {
    pointer(document.body, 'pointerdown', 4, 100);
    pointer(document.body, 'pointermove', 4, 95);
    expect(close).not.toHaveBeenCalled();
    expect(pointer(document.body, 'pointermove', 4, 65).defaultPrevented).toBe(false);
    expect(close).toHaveBeenCalledOnce();
    pointer(document.body, 'pointerup', 4, 65);
    expect(close).toHaveBeenCalledOnce();
  } finally {
    release();
    layer.remove();
  }
});
