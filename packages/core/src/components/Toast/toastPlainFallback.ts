// Copyright (c) Meta Platforms, Inc. and affiliates.
// Port of @astryxdesign/core 0.7.36 Toast/toastPlainFallback.tsx.
import {Fragment, h, render, type VNodeChild} from 'vue';
import {announceInModal, announceMessage, enclosingModalDialog} from '../../composables/useAnnounce';
import {sharedState} from '../../utils/sharedRealm';
import {getActiveModalOutlet, subscribeModalOutlets} from '../Layer/modalOutlet';
import type {ToastEntry} from './Toast.types';
import {renderContentValue} from './toastMedia';

interface PlainRow {
  element: HTMLDivElement;
  timer?: ReturnType<typeof setTimeout>;
}

// One strip across copies of Core. Cards carry no live role of their own.
const plain = sharedState('vue/toast/plain-fallback', 1, () => ({
  strip: null as HTMLDivElement | null,
  unsubscribe: null as (() => void) | null,
  rows: new Map<string, PlainRow>(),
}));

function place(): void {
  const strip = plain.strip;
  if (!strip) return;
  const parent = getActiveModalOutlet(strip.ownerDocument) ?? strip.ownerDocument.body;
  if (strip.parentNode !== parent) parent.appendChild(strip);
  if (typeof strip.showPopover !== 'function') return;
  try {
    if (strip.matches(':popover-open')) strip.hidePopover();
    strip.showPopover();
  } catch {
    // A partial popover implementation can still display the fixed strip.
    strip.removeAttribute('popover');
  }
}

export function hidePlainToast(id: string): void {
  const row = plain.rows.get(id);
  if (!row) return;
  plain.rows.delete(id);
  clearTimeout(row.timer);
  render(null, row.element);
  row.element.remove();
  if (!plain.rows.size) {
    plain.unsubscribe?.();
    plain.unsubscribe = null;
    plain.strip?.remove();
    plain.strip = null;
  }
}

export function clearPlainToasts(): void {
  for (const id of plain.rows.keys()) hidePlainToast(id);
}

export function showPlainToasts(entries: readonly ToastEntry[], onAutoHide: (id: string) => void): void {
  if (typeof document === 'undefined') return;
  for (const entry of entries) {
    if (plain.rows.has(entry.id)) continue;
    if (!plain.strip) {
      plain.strip = document.createElement('div');
      plain.strip.className = 'astryx-toast__plain-strip';
      plain.strip.setAttribute('popover', 'manual');
      place();
      plain.unsubscribe = subscribeModalOutlets(place);
    }
    const element = document.createElement('div');
    element.className = 'astryx-toast__plain';
    const row: PlainRow = {element};
    plain.rows.set(entry.id, row);
    plain.strip.appendChild(element);
    const {type, body, isAutoHide = type !== 'error', autoHideDuration = 5000} = entry.options;
    render(h(Fragment, [renderContentValue(body) as VNodeChild]), element);
    const text = element.textContent?.trim();
    if (text && !entry.isAnnounced) {
      entry.isAnnounced = true;
      const modal = enclosingModalDialog(element);
      const urgency = type === 'error' ? 'assertive' : 'polite';
      if (modal) announceInModal(modal, text, urgency);
      else announceMessage(text, urgency);
    }
    if (isAutoHide) {
      row.timer = setTimeout(() => {
        hidePlainToast(entry.id);
        onAutoHide(entry.id);
      }, autoHideDuration);
    }
  }
}
