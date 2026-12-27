// Copyright (c) Meta Platforms, Inc. and affiliates.
// Vue replication of apps/docsite/src/app/playground/propertyEditor/targetingOverlay.tsx.

/**
 * @file targetingOverlay.ts
 * @input Pointer events inside the preview iframe + the current clean source
 * @output Hover/selection overlays, the selection badge, and the Properties popover
 * @position Playground preview iframe — the element-targeting half of property editing.
 *
 * Runs inside the preview iframe. The hover/selection overlays are vanilla DOM
 * (created imperatively and positioned every animation frame for performance);
 * each label hosts a mini Vue app (see badgeRoot.ts) rendering the selection
 * badge, whose popover embeds the PropertyEditor — the Vue counterpart of
 * upstream's per-label React roots. The preview page drives this via
 * createTargetingController() and the badgeRoot setters.
 *
 * Overlays key on `data-pg-id` fallthrough attributes injected into the
 * template by the playground's annotateInstanceIds pass, exactly like
 * upstream's JSX annotation: the id is `Component#index` in source order, so
 * a selected element maps back to one editable component instance.
 */

import './targetingOverlay.css';
import {badgeChrome, mountTargetLabel} from './badgeRoot';

function parsePgId(id: string): {component: string; index: number} | null {
  const sep = id.lastIndexOf('#');
  if (sep < 0) {
    return null;
  }
  return {
    component: id.slice(0, sep),
    index: parseInt(id.slice(sep + 1), 10),
  };
}

/**
 * Manages the targeting overlay lifecycle inside the iframe. When enabled,
 * intercepts pointer events to highlight hovered Astryx components and report
 * clicks back to the parent frame.
 */
export function createTargetingController(
  postToParent: (msg: Record<string, unknown>) => void,
) {
  let enabled = false;
  let overlayEl: HTMLDivElement | null = null;
  let hoverLabel: ReturnType<typeof mountTargetLabel> | null = null;
  let rafId = 0;
  let lastHoveredId: string | null = null;

  // ———————— hover overlay ————————

  function createLabelHost(): HTMLDivElement {
    const label = document.createElement('div');
    label.className = 'pg-target-label';
    return label;
  }

  function ensureOverlay() {
    if (overlayEl) {
      return;
    }
    overlayEl = document.createElement('div');
    overlayEl.className = 'pg-target-overlay';
    const host = createLabelHost();
    overlayEl.appendChild(host);
    document.body.appendChild(overlayEl);
    hoverLabel = mountTargetLabel(host, {name: '', id: '', interactive: false});
  }

  function findTargetable(el: Element | null): HTMLElement | null {
    let node = el;
    while (node && node !== document.body) {
      if (node instanceof HTMLElement && node.dataset.pgId) {
        return node;
      }
      node = node.parentElement;
    }
    return null;
  }

  function positionOverlay(target: HTMLElement) {
    if (!overlayEl) {
      return;
    }
    const rect = target.getBoundingClientRect();
    const pgId = target.dataset.pgId ?? '';
    overlayEl.style.top = `${rect.top - 2}px`;
    overlayEl.style.left = `${rect.left - 2}px`;
    overlayEl.style.width = `${rect.width + 4}px`;
    overlayEl.style.height = `${rect.height + 4}px`;
    overlayEl.dataset.visible = 'true';

    const parsed = parsePgId(pgId);
    hoverLabel?.update({
      name: parsed ? parsed.component : pgId,
      id: '',
      interactive: false,
    });

    // Flip label below if it would overflow above the viewport.
    const label = overlayEl.querySelector('.pg-target-label');
    if (label) {
      if (rect.top < 28) {
        label.classList.add('pg-target-label-bottom');
      } else {
        label.classList.remove('pg-target-label-bottom');
      }
    }
  }

  function hideOverlay() {
    if (overlayEl) {
      overlayEl.dataset.visible = 'false';
    }
    lastHoveredId = null;
  }

  // ———————— selection overlay ————————
  // Same visual treatment as the hover overlay (blue border + tinted fill +
  // component name label), living in a separate DOM element so it can coexist
  // with (or be hidden by) the hover overlay.

  const selectionState = {
    overlay: null as HTMLDivElement | null,
    label: null as ReturnType<typeof mountTargetLabel> | null,
    labelEl: null as HTMLDivElement | null,
    id: null as string | null,
    rafId: 0,
  };

  function ensureSelectionOverlay() {
    if (selectionState.overlay) {
      return;
    }
    const overlay = document.createElement('div');
    overlay.className = 'pg-target-selection';
    const host = createLabelHost();
    overlay.appendChild(host);
    document.body.appendChild(overlay);
    selectionState.overlay = overlay;
    selectionState.labelEl = host;
    selectionState.label = mountTargetLabel(host, {
      name: '',
      id: '',
      interactive: true,
    });
  }

  function updateSelectionPosition() {
    const {overlay, label, labelEl, id} = selectionState;
    if (!overlay || !label || !id) {
      return;
    }
    const el = document.querySelector<HTMLElement>(`[data-pg-id="${id}"]`);
    if (!el) {
      overlay.dataset.visible = 'false';
      return;
    }
    const rect = el.getBoundingClientRect();
    overlay.style.top = `${rect.top - 2}px`;
    overlay.style.left = `${rect.left - 2}px`;
    overlay.style.width = `${rect.width + 4}px`;
    overlay.style.height = `${rect.height + 4}px`;
    overlay.dataset.visible = 'true';

    // Carry the full id (Component#index) so the selection badge's popover
    // can scope its PropertyEditor to this exact instance.
    const sep = id.lastIndexOf('#');
    const name = sep >= 0 ? id.slice(0, sep) : id;
    label.update({name, id, interactive: true});

    if (labelEl) {
      if (rect.top < 28) {
        labelEl.classList.add('pg-target-label-bottom');
      } else {
        labelEl.classList.remove('pg-target-label-bottom');
      }
    }
  }

  function selectElement(id: string) {
    ensureSelectionOverlay();
    selectionState.id = id;
    const el = document.querySelector<HTMLElement>(`[data-pg-id="${id}"]`);
    if (el) {
      el.scrollIntoView({block: 'nearest', behavior: 'smooth'});
    }
    updateSelectionPosition();

    // Keep the overlay positioned during scroll.
    cancelAnimationFrame(selectionState.rafId);
    const track = () => {
      updateSelectionPosition();
      if (selectionState.id === id) {
        selectionState.rafId = requestAnimationFrame(track);
      }
    };
    selectionState.rafId = requestAnimationFrame(track);
  }

  function clearSelectionOverlay() {
    cancelAnimationFrame(selectionState.rafId);
    selectionState.id = null;
    if (selectionState.overlay) {
      selectionState.overlay.dataset.visible = 'false';
    }
  }

  // The badge's Deselect button clears through the shared chrome state.
  badgeChrome.clearSelection = clearSelectionOverlay;

  // ———————— pointer handling ————————

  function hitTestThroughOverlay(x: number, y: number): Element | null {
    const overlays = [overlayEl, selectionState.overlay].filter(
      Boolean,
    ) as HTMLElement[];
    for (const overlay of overlays) {
      overlay.style.display = 'none';
    }
    const hit = document.elementFromPoint(x, y);
    for (const overlay of overlays) {
      overlay.style.display = '';
    }
    return hit;
  }

  function onMouseMove(e: MouseEvent) {
    cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(() => {
      const hit = hitTestThroughOverlay(e.clientX, e.clientY);
      const target = findTargetable(hit);
      if (!target) {
        hideOverlay();
        postToParent({type: 'targeting-hover', id: null});
        return;
      }

      const id = target.dataset.pgId ?? '';
      if (id !== lastHoveredId) {
        lastHoveredId = id;
        positionOverlay(target);
        const parsed = parsePgId(id);
        postToParent({
          type: 'targeting-hover',
          id,
          component: parsed?.component ?? null,
          index: parsed?.index ?? 0,
        });
      }
    });
  }

  function onClick(e: MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    e.stopImmediatePropagation();

    const hit = hitTestThroughOverlay(e.clientX, e.clientY);
    const target = findTargetable(hit);
    if (!target) {
      return;
    }

    const id = target.dataset.pgId ?? '';
    const parsed = parsePgId(id);
    if (!parsed) {
      return;
    }

    clearSelectionOverlay();
    selectElement(id);

    postToParent({
      type: 'targeting-select',
      id,
      component: parsed.component,
      index: parsed.index,
    });
  }

  function onKeyDown(e: KeyboardEvent) {
    if (e.key === 'Escape') {
      e.preventDefault();
      disable();
      postToParent({type: 'targeting-exit'});
    }
  }

  function enable() {
    if (enabled) {
      return;
    }
    enabled = true;
    clearSelectionOverlay();
    ensureOverlay();
    document.documentElement.classList.add('pg-targeting');
    document.addEventListener('mousemove', onMouseMove, true);
    document.addEventListener('click', onClick, true);
    document.addEventListener('keydown', onKeyDown, true);
  }

  function disable() {
    if (!enabled) {
      return;
    }
    enabled = false;
    cancelAnimationFrame(rafId);
    document.documentElement.classList.remove('pg-targeting');
    document.removeEventListener('mousemove', onMouseMove, true);
    document.removeEventListener('click', onClick, true);
    document.removeEventListener('keydown', onKeyDown, true);
    hideOverlay();
  }

  return {enable, disable, clearSelection: clearSelectionOverlay};
}
