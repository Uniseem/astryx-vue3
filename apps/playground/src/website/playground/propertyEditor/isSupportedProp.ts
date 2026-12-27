// Copyright (c) Meta Platforms, Inc. and affiliates.
// Vue replication of apps/docsite/src/app/playground/propertyEditor/isSupportedProp.ts.

/**
 * @file isSupportedProp.ts
 * @input A PropDoc (its `type` string and `slotElements`), plus the parsed control
 * @output Whether the editor renders a control for the prop at all
 * @position Pure gate for PropertyEditor.
 */

import {
  parsePropType,
  type PropControlDescriptor,
} from './parsePropType';
import type {PropDoc} from './componentLookup';
import type {AttrInfo} from './vueInstances';

export function isEditable(
  control: PropControlDescriptor,
  attr?: AttrInfo,
): boolean {
  if (attr?.valueKind === 'expression') {
    return false;
  }
  return (
    control.kind === 'boolean' ||
    control.kind === 'enum' ||
    control.kind === 'string' ||
    control.kind === 'number'
  );
}

// Prop types that have no inline control in the popover and so are
// hidden entirely (ReactNode parses to a string control but isn't meaningfully
// editable here; StyleXStyles/AriaRole have no control at all).
//
// Matched as an exact type string. A union that holds one of these falls
// through to the parse below. A prop with `slotElements` or an icon prop name
// gets an element control, which the editor does not show.
const UNSUPPORTED_PROP_TYPES = new Set([
  'ReactNode',
  'StyleXStyles',
  'AriaRole',
]);

/** Whether a prop can be edited through the editor (and should be shown). */
export function isSupportedProp(prop: PropDoc): boolean {
  if (UNSUPPORTED_PROP_TYPES.has(prop.type.trim())) {
    return false;
  }
  return isEditable(parsePropType(prop.type, prop.name, prop.slotElements));
}
