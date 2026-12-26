// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Field/InputClearButton.tsx（192 行）

/**
 * @file InputClearButton.vue
 * @input label（调用方上下文可访问名）/ onClick / xstyle / iconClassName
 * @output 输入框的清除 affordance：ghost/sm 图标按钮，稳定主题 target
 *   `.astryx-input-clear-button`（宿主）与 `.astryx-input-clear-icon`（图标）；
 *   可见 tooltip 固定为本地化的 "Clear"，可访问名仍是调用方的上下文 label。
 * @position 共享输入清除按钮，支持位于浮层触发器旁的变体。
 *
 * 官方语义：
 * - Coarse pointers share Button's touch band, limited beside adjacent field parts.
 * - Button owns tooltip interaction and accessible name deduplication.
 * - `onPointerDown`：非触摸指针 preventDefault（WebKit 触摸丢弃被取消指针的
 *   click，故触摸交给 mousedown 的 preventDefault 保持输入框焦点）；
 *   浮层变体在按压开始时记录原生 invoker，并在点击捕获阶段清除关联。
 * - `pickDataAttributes(rest)`：调用方 `data-*` 透传到按钮。
 */

<template>
  <Button
    v-bind="dataAttrs"
    variant="ghost"
    size="sm"
    :label="label"
    :class="[buttonTargetClass, touchHitAreaStyles.besideParts, $attrs.class]"
    :xstyle="props.xstyle"
    :style="props.style"
    :tooltip="tooltip"
    is-icon-only
    :onClickCapture="internalClickCapture"
    @pointerdown="handlePointerDown"
    @mousedown.prevent
    @click="handleClick">
    <template #icon>
      <span class="astryx-input-clear-button__glyph">
        <Icon icon="close" size="sm" color="secondary" :class="iconClass" />
      </span>
    </template>
  </Button>
</template>

<script setup lang="ts">
import {computed, provide, useAttrs} from 'vue';
import {cx} from '../../utils';
import {themeProps} from '../../utils';
import {buttonTooltipInName} from '../Button/buttonTooltipInName';
import {Button} from '../Button';
import {Icon} from '../Icon';
import {useFieldTranslator} from './i18n';
import {touchHitAreaStyles} from '../../internal/touchHitArea.stylex';
import type {InputClearButtonProps} from './InputClearButton.types';

provide(buttonTooltipInName, true);

defineOptions({name: 'AstryxInputClearButton', inheritAttrs: false});

const props = withDefaults(defineProps<InputClearButtonProps>(), {
  xstyle: undefined,
  iconClassName: undefined,
});

const attrs = useAttrs();
const t = useFieldTranslator();
// 官方 InternalInputClearButton 的内部钩子不是公共 props。Vue 侧经 attrs
// 接收同一对象键，既不暴露进 `InputClearButtonProps`，也不把它们透传到 DOM。
const internalClickCapture = computed(() =>
  attrs.onClickCapture as ((event: MouseEvent) => void) | undefined,
);
const internalPointerDown = computed(() =>
  (attrs.onPointerDown ?? attrs.onPointerdown) as ((event: PointerEvent) => void) | undefined,
);

/** 官方 `themeProps('input-clear-button')` / `themeProps('input-clear-icon')`。 */
const buttonTargetClass = themeProps('input-clear-button').class;
const iconTargetClass = themeProps('input-clear-icon').class;

const iconClass = computed(() =>
  props.iconClassName != null
    ? cx(iconTargetClass, props.iconClassName)
    : iconTargetClass,
);

/** 可见 tooltip 恒为本地化 "Clear"（官方 `@astryx.inputClearButton.tooltip`）。 */
const tooltip = computed(() => t('@astryx.inputClearButton.tooltip'));

/** 官方 `pickDataAttributes(rest)`：只把 `data-*` 透传进按钮。 */
const dataAttrs = computed<Record<string, unknown>>(() => {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(attrs)) {
    if (key.startsWith('data-')) out[key] = value;
  }
  return out;
});

function handlePointerDown(event: PointerEvent): void {
  // 官方：WebKit 会丢弃 pointerdown 被取消的触摸的 click；触摸交给
  // mousedown 的 preventDefault 保持输入框焦点，鼠标/笔在 pointerdown 取消。
  if (event.pointerType !== 'touch') {
    event.preventDefault();
  }
  internalPointerDown.value?.(event);
}

function handleClick(event: MouseEvent): void {
  props.onClick(event);
}
</script>

<style>
@layer astryx-base {
  .astryx-input-clear-button__glyph { display: contents; pointer-events: auto; }
  /* 官方 `styles.button`（InputClearButton.tsx stylex.create）：
     清除按钮在输入盒里固定 20px 高并禁止收缩。
     官方该 xstyle 在 Button 之后应用（同属性后者胜出）；Vue 侧 Button.vue 的
     `.astryx-button--icon-only[data-size='sm'] { height: var(--size-element-sm) }`(0,2,0)
     会反压单类规则 → 用复合选择器（0,3,0）显式表达覆盖方向。 */
  .astryx-button.astryx-input-clear-button[data-size] {
    height: 20px;
    flex-shrink: 0;
    --_input-clear-target-hole: polygon(evenodd, 0 0, 100% 0, 100% 100%, 0 100%, 0 0, 0 calc((24px - 20px) / 2), calc(100% - calc(24px - 20px)) calc((24px - 20px) / 2), calc(100% - calc(24px - 20px)) calc(100% - calc((24px - 20px) / 2)), 0 calc(100% - calc((24px - 20px) / 2)), 0 calc((24px - 20px) / 2));
  }
  .astryx-button.astryx-input-clear-button:dir(rtl) {
    --_input-clear-target-hole: polygon(evenodd, 0 0, 100% 0, 100% 100%, 0 100%, 0 0, calc(24px - 20px) calc((24px - 20px) / 2), 100% calc((24px - 20px) / 2), 100% calc(100% - calc((24px - 20px) / 2)), calc(24px - 20px) calc(100% - calc((24px - 20px) / 2)), calc(24px - 20px) calc((24px - 20px) / 2));
  }
  @media (pointer: fine) {
    .astryx-button.astryx-input-clear-button {
      --_input-clear-target: "";
    }
  }
  .astryx-button.astryx-input-clear-button::after {
    content: var(--_input-clear-target);
    position: absolute;
    inset-block: calc(calc((24px - 20px) / 2) * -1);
    inset-inline-start: 0;
    inset-inline-end: calc(calc(24px - 20px) * -1);
    clip-path: var(--_input-clear-target-hole);
  }
}
</style>
