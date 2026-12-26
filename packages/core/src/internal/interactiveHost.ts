// Copyright (c) Meta Platforms, Inc. and affiliates.
import {computed, defineComponent, inject, provide, toValue, type MaybeRefOrGetter, type PropType} from 'vue';
import {createLayerScopedContext} from '../components/Layer/layerScopedContext';

type Host = boolean | 'static';
const context = createLayerScopedContext<MaybeRefOrGetter<Host>>('InteractiveHostContext', 1, false);

/** A control owns taps. Decorative slots suppress focus without swallowing taps. */
export function provideInteractiveHost(value: MaybeRefOrGetter<Host> = true) {
  const parent = inject(context, false);
  provide(context, computed(() => {
    const host = toValue(value);
    if (host === true) return true;
    const inherited = toValue(parent);
    return inherited === true ? true : host || inherited;
  }));
}

export function useIsInsideInteractiveHost() {
  const host = inject(context, false);
  return computed(() => toValue(host) !== false);
}

export function useHostOwnsTap() {
  const host = inject(context, false);
  return computed(() => toValue(host) === true);
}

/** Slot boundary for components that contain both controls and plain content. */
export const InteractiveHost = defineComponent({
  name: 'AstryxInteractiveHost',
  props: {value: {type: [Boolean, String] as PropType<Host>, default: true}},
  setup(props, {slots}) {
    provideInteractiveHost(() => props.value);
    return () => slots.default?.();
  },
});
