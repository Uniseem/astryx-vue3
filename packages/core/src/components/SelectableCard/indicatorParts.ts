// Copyright (c) Meta Platforms, Inc. and affiliates.
import type {InjectionKey} from 'vue';
export const indicatorParts: InjectionKey<{
  readonly card: HTMLElement | null;
  readonly input: HTMLInputElement | null;
  readonly group: HTMLElement | null;
}> = Symbol('astryx.SelectableCardParts');
