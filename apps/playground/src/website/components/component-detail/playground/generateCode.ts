// Vue replication of the code-generation half of upstream InteractivePreview.tsx

/**
 * generateCode / formatValue — the "Show code" panel of the Properties
 * preview. Mirrors upstream byte-for-byte for serializable state; element
 * values are ElementDescriptors in this port and print through
 * formatElementCode exactly like upstream's resolved elements.
 */

import {formatElementCode} from './formatElementCode';
import {isElementDescriptor} from './resolveElements';
import {syntaxPresetName} from './syntaxThemeChoices';

function toIdentifierName(name: string): string {
  return name
    .split(/[^a-zA-Z0-9]+/)
    .filter(Boolean)
    .map((part, index) => {
      const lower = part.charAt(0).toLowerCase() + part.slice(1);
      if (index === 0) {
        return lower;
      }
      return lower.charAt(0).toUpperCase() + lower.slice(1);
    })
    .join('');
}

export function formatValue(
  value: unknown,
  propName?: string,
  componentName?: string,
): string {
  if (value === undefined) {
    return 'undefined';
  }
  if (value === null) {
    return 'null';
  }
  const syntaxPreset = syntaxPresetName(value);
  if (syntaxPreset != null) {
    return toIdentifierName(syntaxPreset);
  }
  if (
    value != null &&
    typeof value === 'object' &&
    'name' in value &&
    typeof (value as {name?: unknown}).name === 'string' &&
    propName === 'theme'
  ) {
    const identifier = toIdentifierName((value as {name: string}).name);
    return componentName === 'Theme' ? `${identifier}Theme` : identifier;
  }
  if (typeof value === 'string') {
    return `"${value}"`;
  }
  if (typeof value === 'boolean' || typeof value === 'number') {
    return String(value);
  }
  if (isElementDescriptor(value)) {
    return formatElementCode(value);
  }
  if (Array.isArray(value) && value.every(isElementDescriptor)) {
    // Slot-list state prints as an array of JSX elements; upstream prints
    // whatever JSON.stringify survives on resolved elements, but the array
    // of elements is what the generated code is meant to convey.
    return `[\n${value.map(item => `    ${formatElementCode(item)}`).join(',\n')}\n  ]`;
  }
  try {
    // JSON.stringify on a function returns undefined; upstream prints that as
    // `key={undefined}` for seeded callback noops — mirrored verbatim.
    const json = JSON.stringify(value);
    return json === undefined ? 'undefined' : json;
  } catch {
    return '/* ... */';
  }
}

export function generateCode(
  name: string,
  state: Record<string, unknown>,
): string {
  const componentName = name;
  // Filter out docs-only props that shouldn't appear in user code.
  const entries = Object.entries(state).filter(
    ([k, v]) => v !== undefined && k !== 'isInline',
  );

  if (entries.length === 0) {
    return `<${componentName} />`;
  }

  const propLines = entries.map(([key, value]) => {
    if (typeof value === 'boolean' && value === true) {
      return `  ${key}`;
    }
    if (typeof value === 'string') {
      return `  ${key}="${value}"`;
    }
    return `  ${key}={${formatValue(value, key, name)}}`;
  });

  return `<${componentName}\n${propLines.join('\n')}\n/>`;
}
