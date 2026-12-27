// formatType from upstream PlaygroundPropsTable.tsx

import type {PropDoc, TypeDefinition} from '../../../data/componentLibrary';

export interface TypeSegment {
  text: string;
  isDefault?: boolean;
  suffix?: string;
  dimmed?: boolean;
  breakAfter?: boolean;
}

/**
 * A literal-union type renders one option per line as `| 'option'`, the
 * documented default in bold followed by ` (default)`; other types print
 * inline with ` (default: x)` dimmed when present.
 */
export function formatTypeSegments(
  type: string,
  defaultValue?: string,
): TypeSegment[] {
  const parts = type.split(/\s*\|\s*/);
  const isEnum = parts.length > 1 && parts.every(p => /^['"]/.test(p.trim()));
  if (isEnum) {
    const segments: TypeSegment[] = [];
    parts.forEach((part, i) => {
      const trimmed = part.trim();
      const isDefault = defaultValue != null && trimmed === defaultValue;
      segments.push({
        text: `| ${trimmed}`,
        isDefault,
        suffix: isDefault ? ' (default)' : undefined,
        breakAfter: i < parts.length - 1,
      });
    });
    return segments;
  }
  if (defaultValue != null) {
    return [
      {text: type},
      {text: ` (default: ${defaultValue})`, dimmed: true},
    ];
  }
  return [{text: type}];
}

export function hasTypeRefs(prop: PropDoc, typeDefs: TypeDefinition[]): boolean {
  const names = new Set(typeDefs.map(d => d.name));
  return (prop.typeRefs ?? []).some(name => names.has(name));
}
