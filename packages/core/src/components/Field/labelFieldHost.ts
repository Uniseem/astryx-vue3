// Copyright (c) Meta Platforms, Inc. and affiliates.
import {inject, type InjectionKey} from 'vue';

/** Provided only around a SelectableCard's editable label. */
export interface LabelFieldHost {
  readonly label: string;
  readonly textID: string;
  readonly controlID: string;
  readonly isDisabled: boolean;
  readonly isPicked: boolean;
  pick(): void;
  focusControl(): void;
}
export const labelFieldHostKey: InjectionKey<LabelFieldHost> = Symbol('astryx.LabelFieldHost');

export function useLabelFieldHost() {
  const host = inject(labelFieldHostKey, null);
  function labelledBy(externalID?: string) {
    return !host || externalID == null ? undefined : host.controlID + ' ' + externalID;
  }
  function keyDown(event: KeyboardEvent) {
    if (!host) return false;
    host.pick();
    const input = event.currentTarget as HTMLInputElement | HTMLTextAreaElement;
    if (event.key === 'ArrowUp' && !(input.selectionEnd ?? input.value)) {
      event.preventDefault();
      host.focusControl();
      return true;
    }
    return false;
  }
  return {host, labelledBy, keyDown};
}
