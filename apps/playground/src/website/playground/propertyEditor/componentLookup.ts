// Copyright (c) Meta Platforms, Inc. and affiliates.
// Vue replication of apps/docsite/src/app/playground/propertyEditor/componentLookup.ts.

/**
 * @file componentLookup.ts
 * @input Generated component registry
 * @output Module-name → ComponentEntry lookup
 * @position Playground Properties popover support.
 *
 * Upstream indexes `@astryxdesign/*` packages. The Vue port publishes the
 * same component surface as `@syntrofic/*` but keeps the upstream registry
 * data verbatim, so the lookup iterates every package group in the registry
 * — the module names (Button, Card, …) are identical across the rename.
 */

import registry from '../../data/componentRegistry.generated.json';

export interface PropDoc {
  name: string;
  type: string;
  description?: string;
  required?: boolean;
  default?: string;
  slotElements?: Array<{__element: string; props?: Record<string, unknown>}>;
}

export interface ComponentEntry {
  name: string;
  displayName: string;
  moduleName: string;
  props: PropDoc[];
  [key: string]: unknown;
}

type RegistryData = {
  components: Record<string, ComponentEntry[]>;
};

const data = registry as unknown as RegistryData;

const byModuleName: Map<string, ComponentEntry> = (() => {
  const map = new Map<string, ComponentEntry>();
  for (const entries of Object.values(data.components)) {
    for (const entry of entries) {
      // moduleName is the component identifier authored in code, e.g. `Button`.
      if (entry.moduleName && !map.has(entry.moduleName)) {
        map.set(entry.moduleName, entry);
      }
    }
  }
  return map;
})();

export function getComponentByModule(
  moduleName: string,
): ComponentEntry | undefined {
  return byModuleName.get(moduleName);
}
