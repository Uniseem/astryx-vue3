// Copyright (c) Meta Platforms, Inc. and affiliates.
/**
 * @file Development diagnostics of the Table accessibility slot.
 * @input The `accessibility` prop, the plugins in order, the plugin names,
 *   and the Table facts that keep a module inert.
 * @output The diagnostics for a malformed prop, plugin defaults that
 *   disagree, and an inert module, and the hook that warns with them.
 * @position Private to Table. BaseTable resolves the module in effect and
 *   decides whether it is active; a production build drops this code.
 */
import type {TableAccessibilityModule, TablePlugin} from './Table.types';
import {sharedWeakMap} from '../../utils/sharedRealm';


// Only development diagnostics read the names.
const pluginNames = /* @__PURE__ */ sharedWeakMap<object, string>(
  'table/table-accessibility/plugin-names',
  1,
);

/** Records a named plugin's name for the slot's development warning. */
export function nameTablePlugin(plugin: object, name: string): void {
  pluginNames.set(plugin, name);
}

/**
 * The development diagnostic for a malformed prop or for plugin defaults of
 * different modes, or an empty string.
 */
export function describeTableAccessibilitySource<
  T extends Record<string, unknown>,
>(
  accessibility: unknown,
  plugins: ReadonlyArray<TablePlugin<T>>,
  isTableAccessibilityModule: (
    value: unknown,
  ) => value is TableAccessibilityModule,
): string {
  if (accessibility === null || isTableAccessibilityModule(accessibility)) {
    return '';
  }
  if (accessibility !== undefined) {
    return 'accessibility is not a module: pass a {mode, plugin} module, or null. Table uses no module from it.';
  }
  let winner: {module: TableAccessibilityModule; plugin: object} | null = null;
  for (const plugin of plugins) {
    const module = plugin.accessibility?.defaultModule;
    if (!isTableAccessibilityModule(module)) {
      continue;
    }
    if (winner == null) {
      winner = {module, plugin};
    } else if (module.mode !== winner.module.mode) {
      return `the plugins "${pluginNames.get(winner.plugin) ?? '?'}" and "${pluginNames.get(plugin) ?? '?'}" give default accessibility modules of different modes (${winner.module.mode}, ${module.mode}). Table uses the first; pass accessibility to choose.`;
    }
  }
  return '';
}

/** The Table facts the inert-module diagnostic names. Internal. */
export interface TableAccessibilityAdmissionInput {
  readonly rowModel: string;
  readonly idKey: unknown;
  readonly isRowWindowed: boolean;
  readonly hasCallerRole: boolean;
}

/**
 * Why an inert module stays inert in data mode, for the development
 * diagnostic.
 */
export function describeTableAccessibilityInertness(
  module: TableAccessibilityModule,
  facts: TableAccessibilityAdmissionInput,
): string {
  if (module.mode === 'treeGrid') {
    return 'no plugin gives the tree facts a tree grid needs';
  }
  if (facts.hasCallerRole) {
    return 'the Table has a caller role';
  }
  if (facts.rowModel !== 'flat') {
    return `the "${facts.rowModel}" row model is not flat`;
  }
  if (facts.isRowWindowed) {
    return 'row windowing is on';
  }
  return facts.idKey == null
    ? 'the Table has no explicit idKey'
    : 'a row has no unique valid key';
}

/**
 * The module in effect: the prop's module, then `null` as the default mode,
 * then the first plugin default in plugin order, then the default mode. A
 * module is an object with a known mode and a runtime.
 */
export function resolveTableAccessibility<T extends Record<string, unknown>>(
  accessibility: unknown,
  plugins: ReadonlyArray<TablePlugin<T>>,
): TableAccessibilityModule | null {
  if (accessibility === null) {
    return null;
  }
  const candidates = [
    accessibility,
    ...plugins.map(plugin => plugin.accessibility?.defaultModule),
  ] as (Partial<TableAccessibilityModule> | null | undefined)[];
  return (
    (candidates.find(
      module =>
        typeof module?.plugin === 'function' &&
        (module.mode === 'grid' || module.mode === 'treeGrid'),
    ) as TableAccessibilityModule | undefined) ?? null
  );
}

/** Whether a value has the module shape. Development diagnostics read it. */
export function isTableAccessibilityModule(
  value: unknown,
): value is TableAccessibilityModule {
  return value != null && resolveTableAccessibility(value, []) === value;
}
