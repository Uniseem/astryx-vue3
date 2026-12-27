<script setup lang="ts">
// Vue replication of the InteractivePreviewStage in upstream InteractivePreview.tsx
//
// The Properties tab's live stage: builds a runtime prop state from the
// playground store (with change handlers bridged back into state), renders
// the real component — never a fixture — inside the muted preview card, and
// offers the upstream "Show code" overlay. ElementDescriptor values resolve
// to vnodes at render time through resolveValue.

import {computed, h, onErrorCaptured, provide, ref, watch, type VNodeChild} from 'vue';
import {Button} from '@syntrofic/core/Button';
import {Card} from '@syntrofic/core/Card';
import {Center} from '@syntrofic/core/Center';
import {VStack} from '@syntrofic/core/Stack';
import {Text} from '@syntrofic/core/Text';
import {AppShellMobileContext} from '@syntrofic/core/AppShell';
import type {PlaygroundConfig} from '../../data/componentLibrary';
import type {KnobProp} from './playground/interactiveState';
import {
  buildRuntimePreviewState,
  getOverlayPreviewControl,
  isOverlayPreviewClosed,
} from './playground/interactiveState';
import {getComponent, resolveValue} from './playground/resolveElements';
import {generateCode} from './playground/generateCode';
import CodeExampleBlock from './CodeExampleBlock.vue';
import ComponentPreviewTheme from './ComponentPreviewTheme.vue';

const props = defineProps<{
  name: string;
  state: Record<string, unknown>;
  knobs?: KnobProp[];
  playground?: PlaygroundConfig | null;
  missingRequiredProps?: string[];
  canControlOpenState?: boolean;
  embedded?: boolean;
}>();
const emit = defineEmits<{
  propChange: [name: string, value: unknown];
}>();
const onPropChange = (name: string, value: unknown) => emit('propChange', name, value);

const showCode = ref(false);

const Component = computed(() => getComponent(props.name));

const runtimeState = computed(
  () =>
    resolveValue(
      buildRuntimePreviewState(props.state, onPropChange, {
        canControlOpenState: props.canControlOpenState,
        knobs: props.knobs,
      }),
    ) as Record<string, unknown>,
);

// ── wrapper: sub-components that need a parent context declare it via
// playground.wrapper; the previewed component renders inside that parent. ──
const wrapper = computed(() => props.playground?.wrapper ?? null);
const WrapperComponent = computed(() =>
  wrapper.value ? getComponent(wrapper.value.component) : null,
);
const wrapperValue = ref<unknown>(undefined);
const isWrapperMenuOpen = ref<boolean | undefined>(undefined);
const wrapperProps = computed(() => {
  const resolved = wrapper.value?.props
    ? (resolveValue(wrapper.value.props) as Record<string, unknown>)
    : {};

  const activeValue =
    wrapperValue.value !== undefined ? wrapperValue.value : resolved.value;

  return {
    ...resolved,
    value: activeValue,
    onChange: (newVal: unknown) => {
      wrapperValue.value = newVal;
      if ('value' in props.state) {
        onPropChange('value', newVal);
      }
      if (typeof resolved.onChange === 'function') {
        (resolved.onChange as (v: unknown) => void)(newVal);
      }
    },
    // A menu wrapper seeded open (`isMenuOpen`) is controlled, so bridge its
    // open pair too: selecting still closes it and the trigger reopens it.
    ...(typeof resolved.isMenuOpen === 'boolean' && {
      isMenuOpen: isWrapperMenuOpen.value ?? resolved.isMenuOpen,
      onOpenChange: (open: boolean) => {
        isWrapperMenuOpen.value = open;
      },
    }),
  };
});

// ── overlay state ───────────────────────────────────────────────────────────
const overlayControl = computed(() => getOverlayPreviewControl(props.playground));
const overlayClosed = computed(() =>
  isOverlayPreviewClosed(props.playground, props.state),
);

// ── simulated mobile AppShell context (playground.appShellMobile) ───────────
const isMobileNavOpen = ref(false);
if (props.playground?.appShellMobile === true) {
  provide(AppShellMobileContext, {
    isMobile: true,
    isMobileNavEnabled: true,
    get isMobileNavOpen() {
      return isMobileNavOpen.value;
    },
    toggleMobileNav: () => {
      isMobileNavOpen.value = !isMobileNavOpen.value;
    },
    openMobileNav: () => {
      isMobileNavOpen.value = true;
    },
    closeMobileNav: () => {
      isMobileNavOpen.value = false;
    },
    hasAutoToggle: true,
  });
}

// ── error boundary (upstream PreviewErrorBoundary resets when keys change) ──
const renderError = ref<Error | null>(null);
onErrorCaptured(error => {
  // Keep the FIRST error: the v-if that swaps in the error text renders on
  // the same flush, but the broken child instance is not unmounted before
  // Vue finishes the failed render pass — its template may throw a secondary
  // error (e.g. reading bindings of an aborted setup), which must never
  // overwrite the real failure that upstream's boundary would surface.
  if (!renderError.value) renderError.value = error as Error;
  return false;
});
watch(
  () => [props.name, props.state],
  () => {
    if (renderError.value) renderError.value = null;
  },
  {deep: true},
);
watch(
  () => props.name,
  () => {
    showCode.value = false;
    wrapperValue.value = undefined;
    isWrapperMenuOpen.value = undefined;
  },
);

const code = computed(() => generateCode(props.name, props.state));

function renderPreview(rendered: VNodeChild): VNodeChild {
  if (wrapper.value && WrapperComponent.value) {
    const slotProp = (wrapper.value as {slotProp?: string}).slotProp;
    if (slotProp) {
      return h(WrapperComponent.value, {
        ...wrapperProps.value,
        [slotProp]: rendered,
      });
    }
    return h(WrapperComponent.value, wrapperProps.value, () => rendered);
  }
  return rendered;
}

function renderStage(): VNodeChild {
  if (!Component.value) return null;
  // Destructure children out of props: vnode children belong to h()'s
  // children argument so they land in the default slot.
  const {children, ...rest} = runtimeState.value;
  const rendered = h(
    Component.value,
    rest,
    children === undefined ? undefined : () => children,
  );
  return renderPreview(rendered);
}

// A functional component so the stage re-renders with reactive state; a bare
// render function cannot be passed to <component :is>.
// Guarding inside the renderer itself covers the same-flush render pass in
// which the error was captured: the template's v-if has not re-evaluated yet.
const StageRenderer = () => (renderError.value ? null : renderStage());
</script>

<template>
  <ComponentPreviewTheme>
    <Card variant="muted" :padding="0" class="cd-ip-card" :class="{'cd-ip-flat': embedded}">
      <template v-if="missingRequiredProps && missingRequiredProps.length > 0">
        <Center :min-height="200" class="cd-ip-center">
          <VStack :gap="1" class="cd-ip-message">
            <Text type="supporting" color="secondary">
              Interactive preview needs required props that cannot be generated automatically.
            </Text>
            <Text type="supporting" color="secondary">
              Missing: {{ missingRequiredProps.join(', ') }}
            </Text>
          </VStack>
        </Center>
      </template>

      <template v-else-if="!Component">
        <Center :min-height="200" class="cd-ip-center">
          <VStack :gap="1" class="cd-ip-message">
            <Text type="supporting" color="secondary">
              Interactive preview not available for {{ name }}.
            </Text>
            <Text type="supporting" color="secondary">
              This component is not part of @astryxdesign/core.
            </Text>
          </VStack>
        </Center>
      </template>

      <template v-else>
        <div class="cd-ip-show-code">
          <Button
            label="Show code"
            tooltip="Show code"
            is-icon-only
            :variant="showCode ? 'secondary' : 'ghost'"
            size="sm"
            @click="showCode = !showCode">
            <template #icon>
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m16 18 6-6-6-6"/><path d="m8 6-6 6 6 6"/></svg>
            </template>
          </Button>
        </div>

        <div v-if="showCode" class="cd-ip-code">
          <CodeExampleBlock
            :code="code"
            language="tsx"
            has-copy-button
            container="section"
            width="100%" />
        </div>

        <Center v-else :min-height="200" class="cd-ip-center">
          <template v-if="renderError">
            <Text type="supporting" color="secondary">
              Render error: {{ renderError.message }}
            </Text>
          </template>
          <template v-else>
            <VStack
              v-if="playground?.appShellMobile === true"
              :gap="2"
              class="cd-ip-mobile-note">
              <StageRenderer />
              <Text type="supporting" color="secondary">
                Simulated mobile AppShell — in an app this renders only below the mobile breakpoint.
              </Text>
            </VStack>
            <StageRenderer v-else />
            <VStack
              v-if="overlayClosed"
              :gap="2"
              class="cd-ip-overlay-note">
              <Text type="supporting" color="secondary">
                Opens as a full-screen overlay — nothing renders while it is closed.
              </Text>
              <Button
                v-if="overlayControl != null &&
                  (overlayControl.stateProp !== 'isOpen' || canControlOpenState)"
                label="Open preview"
                variant="secondary"
                size="sm"
                @click="onPropChange(overlayControl.stateProp, overlayControl.openValue)" />
            </VStack>
          </template>
        </Center>
      </template>
    </Card>
  </ComponentPreviewTheme>
</template>

<style scoped>
.cd-ip-card {
  width: 100%;
  position: relative;
  overflow: clip;
}
.cd-ip-flat {
  border-radius: 0;
}
.cd-ip-show-code {
  position: absolute;
  top: var(--spacing-2);
  right: var(--spacing-2);
  z-index: 2;
}
.cd-ip-code {
  min-height: 200px;
  overflow: auto;
  padding-right: var(--spacing-8);
}
.cd-ip-center {
  width: 100%;
  padding: var(--spacing-4);
}
.cd-ip-message {
  padding-block: 24px;
  padding-inline: 16px;
  text-align: center;
}
.cd-ip-mobile-note {
  align-items: center;
  text-align: center;
}
.cd-ip-overlay-note {
  align-items: center;
  padding-block: 24px;
  padding-inline: 16px;
  text-align: center;
}
</style>
