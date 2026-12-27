// Vue replication of apps/docsite/src/components/component-detail/formatElementCode.ts

/**
 * @file formatElementCode.ts
 * @input An ElementDescriptor from playground state
 * @output One line of JSX source for the element, its props and children
 * @position Component detail playground, "Show code" panel.
 *
 * Upstream formats React elements resolved from slot descriptors; this port
 * formats the descriptors themselves (state keeps descriptors, not vnodes),
 * producing byte-identical output for the same input.
 */

import type {ElementDescriptor} from '../../../data/componentLibrary';
import {isElementDescriptor} from './resolveElements';

function elementTypeName(desc: ElementDescriptor): string {
  return desc.__element.replace(/^XDS/, '');
}

function formatJsxProp([key, value]: [string, unknown]): string {
  if (typeof value === 'string') {
    return `${key}="${value}"`;
  }
  if (isElementDescriptor(value)) {
    return `${key}={${formatElementCode(value)}}`;
  }
  if (Array.isArray(value)) {
    const inner = value
      .map(item =>
        isElementDescriptor(item) ? formatElementCode(item) : formatScalar(item),
      )
      .join(', ');
    return `${key}={[${inner}]}`;
  }
  try {
    return `${key}={${JSON.stringify(value)}}`;
  } catch {
    return `${key}={/* ... */}`;
  }
}

function formatScalar(value: unknown): string {
  try {
    return JSON.stringify(value) ?? '';
  } catch {
    return '/* ... */';
  }
}

function escapeJsxText(text: string): string {
  return text.replace(/[{}<>]/g, ch => `{'${ch}'}`);
}

function formatChildren(children: unknown): string {
  if (children == null || typeof children === 'boolean') {
    return '';
  }
  if (Array.isArray(children)) {
    return children.map(formatChildren).join('');
  }
  if (isElementDescriptor(children)) {
    return formatElementCode(children);
  }
  if (typeof children === 'string' || typeof children === 'number') {
    return escapeJsxText(String(children));
  }
  return '{/* ... */}';
}

export function formatElementCode(desc: ElementDescriptor): string {
  const type = elementTypeName(desc);
  const rest = desc.props ?? {};
  const propStr = Object.entries(rest).map(formatJsxProp).join(' ');
  const open = propStr === '' ? `<${type}` : `<${type} ${propStr}`;
  const inner = formatChildren(desc.children);
  return inner === '' ? `${open} />` : `${open}>${inner}</${type}>`;
}
