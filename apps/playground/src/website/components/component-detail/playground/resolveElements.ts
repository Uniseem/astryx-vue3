// Vue replication of apps/docsite/src/components/component-detail/resolveElements.ts

/**
 * Resolves ElementDescriptor objects into Vue vnodes at render time.
 * Shared between InteractivePreview (for playground defaults) and
 * PlaygroundPropsTable (for slot element controls).
 *
 * Upstream resolves descriptors to React elements eagerly inside
 * buildInitialState; here the descriptors stay as plain JSON in state and
 * resolution happens when the preview renders. The visible contract — which
 * component tree appears on stage — is identical, while state stays
 * serializable and free of reactivity pitfalls with VNode instances.
 */

import {h, type Component, type VNode, type VNodeChild} from 'vue';
import * as coreBarrel from '@syntrofic/core';
import * as labBarrel from '@syntrofic/lab';
import * as chartsBarrel from '@syntrofic/charts';
import * as richtextBarrel from '@syntrofic/richtext';
import * as vegaBarrel from '@syntrofic/vega';
import type {ElementDescriptor} from '../../../data/componentLibrary';

const barrel = coreBarrel as unknown as Record<string, unknown>;

// externalComponentPreviews from upstream componentPreviewRegistry.ts:
// non-core packages resolve through their own barrels.
const externalComponentPreviews: Record<string, unknown> = {
  ...(labBarrel as unknown as Record<string, unknown>),
  ...(chartsBarrel as unknown as Record<string, unknown>),
  ...(richtextBarrel as unknown as Record<string, unknown>),
  ...(vegaBarrel as unknown as Record<string, unknown>),
};

export function getComponent(name: string): Component | null {
  // Resolve by bare name first, falling back to the legacy XDS-prefixed
  // export, mirroring upstream resolveElements.ts.
  const value =
    (barrel[name] as unknown) ??
    (barrel[`XDS${name}`] as unknown) ??
    externalComponentPreviews[name];
  return typeof value === 'function' ||
    (value != null && typeof value === 'object')
    ? (value as Component)
    : null;
}

export function isElementDescriptor(v: unknown): v is ElementDescriptor {
  return v != null && typeof v === 'object' && '__element' in v;
}

function isPlainObject(v: unknown): v is Record<string, unknown> {
  if (v == null || typeof v !== 'object' || isElementDescriptor(v)) {
    return false;
  }
  const proto = Object.getPrototypeOf(v);
  return proto === Object.prototype || proto === null;
}

export function resolveElementDescriptor(
  desc: ElementDescriptor,
  key?: number,
): VNode {
  const Comp = getComponent(desc.__element.replace(/^XDS/, ''));
  const tag = (Comp ?? desc.__element) as string | Component;

  // Resolve nested ElementDescriptors anywhere inside props.
  const resolvedProps: Record<string, unknown> = {};
  if (desc.props) {
    for (const [propKey, val] of Object.entries(desc.props)) {
      resolvedProps[propKey] = resolveValue(val);
    }
  }
  if (key != null) {
    resolvedProps.key = key;
  }

  const children =
    desc.children == null
      ? undefined
      : (resolveValue(desc.children) as VNodeChild);

  // Vue ports route ReactNode children to the default slot (the documented
  // porting convention), so descriptor children become vnode children in
  // h()'s third argument — never a `children` prop, which would fall through
  // as a broken attribute on undeclaring components.
  if (typeof tag === 'string') {
    return h(tag, resolvedProps, children as never);
  }
  return children === undefined
    ? h(tag, resolvedProps)
    : h(tag, resolvedProps, () => children as VNodeChild);
}

export function resolveValue(v: unknown): unknown {
  if (isElementDescriptor(v)) {
    return resolveElementDescriptor(v);
  }

  if (Array.isArray(v)) {
    return v.map((item, index) => resolveValueWithKey(item, index));
  }

  if (isPlainObject(v)) {
    const resolved: Record<string, unknown> = {};
    let changed = false;
    for (const [key, value] of Object.entries(v)) {
      const next = resolveValue(value);
      resolved[key] = next;
      changed ||= next !== value;
    }
    return changed ? resolved : v;
  }

  return v;
}

function resolveValueWithKey(item: unknown, index: number): unknown {
  if (isElementDescriptor(item)) {
    return resolveElementDescriptor(item, index);
  }
  return resolveValue(item);
}
