// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file useSlotChecker.ts
 * @output useSlotChecker — 响应式插槽存在性检查
 * @position Vue 无官方对应（React 组件每次 render 都重读 props.children，不存在
 *   此问题）。Vue 的 `useSlots()` 返回的对象不是响应式的：`<template v-if="cond" #end>`
 *   这类条件插槽在 cond 翻转后，`computed` 里的 `slots.x` 会永远读到缓存初值，
 *   依赖它的 class/provide/门控元素全部停滞。这里用 slotVersion 记拍：插槽增删
 *   必然触发组件更新，`onBeforeUpdate` 在重渲染前 +1，使所有引用检查器的 computed
 *   重算；同时每次从 `instance.slots` 现读，不缓存 setup 期的 slots 快照。
 *   已在 Layout.vue 与独立 repro 实测验证（条件插槽翻转后 presence computed 更新）。
 */

import {getCurrentInstance, onBeforeUpdate, ref, type Slot} from 'vue';

export interface SlotChecker {
  /** 插槽是否存在（在 computed/渲染中调用以建立 slotVersion 依赖）。 */
  has: (name: string) => boolean;
  /** 现读插槽函数本体（同样建立依赖，供 render 内调用）。 */
  get: (name: string) => Slot | undefined;
}

export function useSlotChecker(): SlotChecker {
  const instance = getCurrentInstance();
  const slotVersion = ref(0);
  onBeforeUpdate(() => {
    slotVersion.value += 1;
  });
  const get = (name: string): Slot | undefined => {
    void slotVersion.value;
    return instance?.slots[name];
  };
  const has = (name: string): boolean => get(name) != null;
  return {has, get};
}
