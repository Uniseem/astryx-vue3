// Copyright (c) Meta Platforms, Inc. and affiliates.
// Vue replication of apps/docsite/src/app/playground/propertyEditor/componentInstances.ts.

/**
 * @file vueInstances.ts
 * @input Playground source code (Vue SFC string)
 * @output Detected Astryx component instances + targeted source-range editors
 * @position Playground — backs the Properties popover knobs and preview targeting.
 *
 * Upstream parses TSX with @babel/parser; the deliberate compilation-target
 * divergence means the playground authors Vue SFCs, so this module uses the
 * official `@vue/compiler-sfc` parser instead — already a playground
 * dependency (the preview runner compiles with it), fully bundled, no CDN.
 * `descriptor.template.ast` carries absolute character offsets for every
 * element and attribute inside the SFC source, so a prop edit splices a
 * single span of the original file — preserving the rest of the file's
 * formatting and comments, exactly like upstream.
 *
 * Vue mapping of upstream's JSX literal kinds:
 * - boolean shorthand `<Button is-disabled />`  ↔ JSX `<Button isDisabled />`
 *   (Vue casts the empty string to `true` for Boolean props)
 * - static `type="body"`                        ↔ JSX `type="body"`
 * - bound literal `:width="400"` / `:level="2"` ↔ JSX `width={400}`
 *
 * Prop names match case-insensitively against kebab-case so an attribute
 * authored either way keeps the user's spelling on rewrite; newly inserted
 * attributes are kebab-case, the in-template Vue idiom (the default seed
 * uses `has-divider` / `h-align`).
 */

import {parse} from '@vue/compiler-sfc';
import {getComponentByModule} from './componentLookup';

/**
 * True if a template tag refers to a registry component. Falls back to the
 * `XDS` prefix for components not yet in the registry, mirroring upstream's
 * prefix-agnostic rule.
 */
function isAstryxComponent(name: string): boolean {
  return getComponentByModule(name) != null || name.startsWith('XDS');
}

/** Convert `isDisabled` → `is-disabled` (no-op for already-kebab names). */
export function kebabCase(name: string): string {
  return name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
}

/** Case/kebab-insensitive comparison of an authored attr vs a prop name. */
export function attrNameMatches(sourceName: string, propName: string): boolean {
  return (
    sourceName === propName || kebabCase(sourceName) === kebabCase(propName)
  );
}

/** Literal value kinds we can round-trip through a knob. */
export type AttrValueKind =
  | 'boolean' // bare attribute or :name="true"/"false"
  | 'string' // static attr or :name="'...'"
  | 'number' // :name="123" (incl. negative literals)
  | 'expression' // :name="someExpr" — not a literal, render read-only
  | 'none'; // attribute present but no value we understand

export interface AttrInfo {
  /** Registry prop name (camelCase) this attribute maps to. */
  name: string;
  /** The attribute's spelling in the source, e.g. `is-disabled`. */
  sourceName: string;
  /** True when authored as a `:binding`. */
  bound: boolean;
  /** Offset of the attribute node start in the SFC source. */
  start: number;
  /** Offset of the attribute node end in the SFC source. */
  end: number;
  valueKind: AttrValueKind;
  value?: string | number | boolean;
}

export interface InstanceInfo {
  /** Component tag as written, e.g. `Button`. */
  component: string;
  /** Start offset of the opening element (`<`). */
  openingStart: number;
  /**
   * Offset of the safe insertion point for new attributes — immediately
   * after the tag name. Derived from the element start rather than an AST
   * name node (the Vue template AST exposes none); the source there is
   * guaranteed to be `<` + tag because the parser produced the element.
   */
  nameEnd: number;
  attrs: AttrInfo[];
}

interface SourceLocation {
  start: {offset: number};
  end: {offset: number};
}

interface TemplateNode {
  type: number;
  tag?: string;
  children?: TemplateNode[];
  props?: Array<Record<string, unknown>>;
  loc: SourceLocation;
}

const NUMERIC_LITERAL_RE = /^-?\d+(\.\d+)?$/;

/** Read a `:bind` expression as a literal, mirroring upstream readAttrValue. */
function readBoundExpression(exp: string): {
  valueKind: AttrValueKind;
  value?: string | number | boolean;
} {
  const trimmed = exp.trim();
  if (trimmed === 'true') {
    return {valueKind: 'boolean', value: true};
  }
  if (trimmed === 'false') {
    return {valueKind: 'boolean', value: false};
  }
  if (NUMERIC_LITERAL_RE.test(trimmed)) {
    return {valueKind: 'number', value: Number(trimmed)};
  }
  const stringMatch =
    /^'([^']*)'$/.exec(trimmed) ?? /^"([^"]*)"$/.exec(trimmed);
  if (stringMatch && stringMatch[1] != null) {
    return {valueKind: 'string', value: stringMatch[1]};
  }
  return {valueKind: 'expression'};
}

/**
 * Read a static attribute. No `=value` at all is the boolean-shorthand case:
 * Vue compiles a bare attribute to the empty string, which Boolean props
 * cast to `true` (mirroring upstream's JSX boolean shorthand).
 */
function readStaticAttribute(attr: {
  value?: {content: string} | null;
}): {valueKind: AttrValueKind; value?: string | number | boolean} {
  if (attr.value == null) {
    return {valueKind: 'boolean', value: true};
  }
  return {valueKind: 'string', value: attr.value.content};
}

/**
 * Parse an SFC and return every registry-component instance in its template
 * with attribute offsets. Returns null on a syntax error so callers keep the
 * previous good analysis while the user is mid-edit — same contract as
 * upstream's analyzeCode.
 */
export function analyzeCode(code: string): InstanceInfo[] | null {
  let descriptor;
  try {
    const parsed = parse(code, {filename: 'playground.vue'});
    if (parsed.errors.length > 0) {
      return null;
    }
    descriptor = parsed.descriptor;
  } catch {
    return null;
  }
  const root = descriptor.template?.ast as TemplateNode | undefined;
  if (!root) {
    return [];
  }

  const instances: InstanceInfo[] = [];

  const walk = (node: TemplateNode): void => {
    if (node.type === 1 && typeof node.tag === 'string') {
      // type 1 = ELEMENT. Component tags are the capitalized ones; plain
      // lowercase tags (div/span/…) are never registry components, and
      // `template`/`slot` are template machinery, not instances.
      const component = node.tag;
      if (
        isAstryxComponent(component) &&
        component !== 'template' &&
        component !== 'slot'
      ) {
        const attrs: AttrInfo[] = [];
        for (const prop of node.props ?? []) {
          const loc = prop.loc as SourceLocation;
          // type 6 = static attribute
          if (prop.type === 6) {
            const attr = prop as unknown as {
              type: number;
              name: string;
              value?: {content: string} | null;
            };
            attrs.push({
              name: attr.name,
              sourceName: attr.name,
              bound: false,
              start: loc.start.offset,
              end: loc.end.offset,
              ...readStaticAttribute(attr),
            });
            continue;
          }
          // type 7 = directive; only plain `:arg`/`v-bind:arg` bindings are
          // prop candidates — v-if/v-for/v-on/slots skip like JSX spreads.
          if (prop.type === 7) {
            const dir = prop as unknown as {
              type: number;
              name: string;
              arg?: {content: string};
              exp?: {content: string};
            };
            if (dir.name !== 'bind' || dir.arg == null) {
              continue;
            }
            const name = dir.arg.content;
            const exp = dir.exp?.content;
            attrs.push({
              name,
              sourceName: name,
              bound: true,
              start: loc.start.offset,
              end: loc.end.offset,
              ...(exp == null
                ? {valueKind: 'none' as const}
                : readBoundExpression(exp)),
            });
          }
        }
        instances.push({
          component,
          openingStart: node.loc.start.offset,
          nameEnd: node.loc.start.offset + 1 + component.length,
          attrs,
        });
      }
    }
    for (const child of node.children ?? []) {
      walk(child);
    }
  };

  for (const child of root.children ?? []) {
    walk(child);
  }
  return instances;
}

function escapeStringAttr(value: string): string | null {
  // Static attributes can't contain a literal double quote without entity
  // encoding; multi-line values can't be static either. Return null for
  // those so the caller falls back to a bound expression form.
  if (/["\n]/.test(value)) {
    return null;
  }
  return value;
}

/**
 * Build the attribute snippet (no leading space) in the target spelling,
 * e.g. `label="Save"`, `is-disabled`, `size="lg"`, or `:count="3"`.
 *
 * `attrName` is the user's spelling when rewriting an existing attribute
 * (kebab or camel), or the kebab-case prop name for fresh insertions.
 */
export function formatAttr(
  attrName: string,
  kind: 'boolean' | 'string' | 'number',
  value: string | number | boolean,
): string {
  if (kind === 'boolean') {
    return value ? attrName : `:${attrName}="false"`;
  }
  if (kind === 'number') {
    return `:${attrName}="${value}"`;
  }
  // string / enum-as-string
  const str = String(value);
  const safe = escapeStringAttr(str);
  if (safe != null) {
    return `${attrName}="${safe}"`;
  }
  // Bound string literal — single quotes inside the double-quoted binding.
  return `:${attrName}="'${str.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\n/g, '\\n')}'"`;
}

/** Replace an existing attribute or insert a new one after the tag name. */
export function setAttribute(
  code: string,
  instance: InstanceInfo,
  name: string,
  attrText: string,
): string {
  const existing = instance.attrs.find(a => attrNameMatches(a.name, name));
  if (existing) {
    return code.slice(0, existing.start) + attrText + code.slice(existing.end);
  }
  const at = instance.nameEnd;
  return `${code.slice(0, at)} ${attrText}${code.slice(at)}`;
}

/** Remove an attribute (and one leading whitespace char, if present). */
export function removeAttribute(
  code: string,
  instance: InstanceInfo,
  name: string,
): string {
  const existing = instance.attrs.find(a => attrNameMatches(a.name, name));
  if (!existing) {
    return code;
  }
  let start = existing.start;
  if (start > 0 && /\s/.test(code[start - 1] ?? '')) {
    start -= 1;
  }
  return code.slice(0, start) + code.slice(existing.end);
}

/**
 * Insert a `data-pg-id="Component#index"` marker on every registry-component
 * element in the template so the preview can map a selected component /
 * instance back to its DOM node. The index is per-component-type in source
 * order, matching the Properties popover's instance lookup. Returns the
 * original code unchanged on a parse error.
 *
 * The marker is a fallthrough attribute: Vue merges it onto the component's
 * root element at runtime, the same runtime position upstream's JSX spread
 * relies on. Markers are only applied to the copy SENT to the preview —
 * never to the code the user sees, edits, or shares.
 */
export function annotateInstanceIds(code: string): string {
  const instances = analyzeCode(code);
  if (!instances || instances.length === 0) {
    return code;
  }
  const counts = new Map<string, number>();
  const inserts = instances.map(inst => {
    const index = counts.get(inst.component) ?? 0;
    counts.set(inst.component, index + 1);
    return {at: inst.nameEnd, text: ` data-pg-id="${inst.component}#${index}"`};
  });
  // Insert from the end so earlier offsets stay valid.
  inserts.sort((a, b) => b.at - a.at);
  let out = code;
  for (const ins of inserts) {
    out = out.slice(0, ins.at) + ins.text + out.slice(ins.at);
  }
  return out;
}
