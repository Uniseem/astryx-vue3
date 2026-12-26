<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->
<script setup lang="ts" generic="T">
import {computed, defineComponent, h, provide, ref, useAttrs, useId, watch, type PropType, type VNodeChild} from 'vue';
import {provideSize} from '../SizeContext';
import {Button} from '../Button';
import {EmptyState} from '../EmptyState';
import {Field, useFieldInputStyling} from '../Field';
import {FieldStatus} from '../FieldStatus';
import {useAnnounce, useContainerReveal} from '../../composables';
import {IconButton} from '../IconButton';
import {Icon} from '../Icon';
import {ListReorderScope, useListReorderScope, optionsForReorderable} from '../../internal/reorder';
import {useTranslator} from '../../i18n';
import {useListLayoutMotion} from '../../internal/list-layout';
import {FormLayoutContext, useFormLayoutContext} from '../FormLayout';
import {isFocusDetached, themeProps, toStyle} from '../../utils';
import type {ListInputColumn, ListInputProps} from './ListInput.types';

defineOptions({inheritAttrs: false});
const props = defineProps<ListInputProps<T>>();
const root = ref<HTMLDivElement | null>(null);
defineExpose({el: root});
const list = ref<HTMLOListElement | null>(null);
provideSize('md');
const announce = useAnnounce();
const t = useTranslator();
const itemName = computed(() => props.itemName ?? t('@astryx.listInput.defaultItemName'));
const outerLayout = useFormLayoutContext();
const cellLayout = computed(() => outerLayout.value.direction === 'vertical'
  ? outerLayout.value : {...outerLayout.value, direction: 'vertical' as const});
const reveal = useContainerReveal();
const revealControls = reveal.getContentRevealProps({isLayoutPreserved: true});
type ItemKey = ReturnType<ListInputProps<T>['getItemKey']>;
const records = computed(() => props.value.map((item, index) => {
  const key = props.getItemKey(item);
  const renderKey = typeof key === 'bigint' ? String(key) : key;
  return {item, index, key, renderKey, status: props.getItemStatus?.(item, index)};
}));
const attrs = useAttrs();
const {container} = useFieldInputStyling('ListInput', attrs, props);
function groupAttrs() {
  const {xstyle, className, style, id, ...rest} = attrs;
  return {...rest, ...groupTheme.value};
}
const id = 'list-input-' + useId();
const groupId = () => typeof attrs.id === 'string' ? attrs.id : id;
const labelId = id + '-label';
const descriptionId = computed(() => props.description ? id + '-description' : undefined);
const statusId = computed(() => props.status?.message ? id + '-status' : undefined);
function ariaBoolean(value: unknown): boolean | 'true' | 'false' | undefined {
  return typeof value === 'boolean' || value === 'true' || value === 'false' ? value : undefined;
}
const joinIds = (...ids: unknown[]) => ids.filter(Boolean).join(' ') || undefined;
const describedBy = computed(() => joinIds(descriptionId.value, statusId.value));
const locked = computed(() => props.isDisabled || props.isLoading);
const groupTheme = computed(() => themeProps('list-input', {
  state: props.isLoading ? 'loading' : props.isDisabled ? 'disabled' : undefined,
}));
const reorderOptions = computed(() => optionsForReorderable(props.reorderable));
const endHandle = computed(() => props.reorderable != null && reorderOptions.value?.handle?.placement !== 'start');
const startHandle = computed(() => props.reorderable != null && !endHandle.value);
const always = computed(() => reorderOptions.value?.handle?.revealBehavior === 'always');
const reorder = useListReorderScope(() => props.reorderable, () => list.value, id + '-reorder-instructions');
const Handle = computed(() => reorder.value?.session.Handle);
useListLayoutMotion(list, () => props.animatedLayout, () => reorder.ownsCommit());
function movable(key: string | number) {
  return !!Handle.value && (reorderOptions.value?.isReorderable?.(key) ?? true);
}
const maxReached = computed(() => props.maxItems !== undefined && props.value.length >= props.maxItems);
const tracks = computed(() => props.columns.map(({width}) => width?.type === 'pixel'
  ? width.value + 'px' : `minmax(${width?.minWidth ?? 140}px, ${width?.value ?? 1}fr)`).join(' '));
const removeIcon = () => h(Icon, {icon: 'close', size: 'sm'});

const RenderCell = defineComponent({
  props: {render: {type: Function as PropType<() => VNodeChild>, required: true}},
  setup(props) {
    provide(FormLayoutContext, cellLayout);
    return () => props.render();
  },
});
function renderCell(item: T, index: number, column: ListInputColumn<T>) {
  return column.renderInput({
    item, index, label: index === 0 ? column.header : t('@astryx.listInput.fieldLabelWithPosition', {
      header: column.header, itemName: itemName.value, position: index + 1, total: props.value.length,
    }),
    isLabelHidden: true, isDisabled: Boolean(locked.value), isLoading: props.isLoading ?? false,
    status: props.getFieldStatus?.(item, column.key, index), statusVariant: 'tooltip',
    updateItem(nextItem, columnKey = column.key) {
      if (locked.value) return;
      const currentIndex = props.value.findIndex(record => props.getItemKey(record) === props.getItemKey(item));
      if (currentIndex < 0) return;
      const next = [...props.value];
      const previousItem = next[currentIndex]!;
      next[currentIndex] = nextItem;
      props.onChange(next, {type: 'update', item: nextItem, previousItem, index: currentIndex, columnKey});
    },
  });
}
function record(key: ItemKey) {
  return Array.from(root.value?.querySelectorAll<HTMLElement>('[data-astryx-item-key]') ?? [])
    .find(element => element.dataset.astryxItemKey === String(key));
}
function addElement() { return root.value?.querySelector<HTMLElement>('.astryx-list-input__action button'); }


/** Keep the Add control near its pointer location while outer scrollports have room. */
function preserveAddPosition(button: HTMLElement, previousTop: number) {
  const doc = button.ownerDocument;
  const view = doc.defaultView;
  if (!view) return;
  for (let parent = button.parentElement; parent; parent = parent.parentElement) {
    const remaining = button.getBoundingClientRect().top - previousTop;
    if (Math.abs(remaining) < 1) return;
    if (parent !== doc.scrollingElement && /^(auto|scroll|overlay)$/.test(view.getComputedStyle(parent).overflowY)) {
      parent.scrollBy({top: remaining, behavior: 'instant'});
    }
  }
  view.scrollBy({top: button.getBoundingClientRect().top - previousTop, behavior: 'instant'});
}

// A controlled owner can apply a request later or commit several together.
// Wait for that row's own key to appear/disappear before moving focus.
interface PendingChange {
  type: 'add' | 'remove';
  index: number;
  neighbor?: string;
  focusedBefore: Element | null;
  previousTop?: number;
}
const pending = new Map<string, PendingChange>();
function requestChange(key: string, change: PendingChange) {
  pending.delete(key);
  pending.set(key, change);
  // The pointer anchor is only valid during a synchronous update.
  if (change.previousTop != null) setTimeout(() => { change.previousTop = undefined; }, 0);
}

watch(records, current => {
  if (!pending.size || !root.value) return;
  const keys = current.map(record => String(record.key));
  let applied: {key: string; change: PendingChange} | undefined;
  for (const [key, change] of pending) {
    const adding = change.type === 'add';
    if (keys.includes(key) !== adding) continue;
    pending.delete(key);
    announce(t(adding ? '@astryx.listInput.announceAdded' : '@astryx.listInput.announceRemoved', {
      itemName: itemName.value, position: (adding ? keys.indexOf(key) : change.index) + 1,
    }));
    applied = {key, change};
  }
  if (!applied) return;
  const {key, change} = applied;
  const doc = root.value.ownerDocument;
  if (doc.activeElement !== change.focusedBefore && !isFocusDetached(doc)) return;
  const button = addElement();
  let target: HTMLElement | undefined;
  if (change.type === 'add') {
    if (button && change.previousTop != null) preserveAddPosition(button, change.previousTop);
    const controls = record(key)?.querySelectorAll<HTMLElement>(
      '.astryx-list-input__cell :is(input, select, textarea, button, [tabindex]:not([tabindex="-1"]))',
    );
    target = Array.from(controls ?? []).find(control => !control.matches('[data-astryx-list-reorder]'));
  } else if (change.neighbor != null) {
    const fallback = keys[Math.min(change.index, keys.length - 1)];
    const row = record(change.neighbor) ?? (fallback == null ? undefined : record(fallback));
    target = row?.querySelector<HTMLElement>('.astryx-list-input__remove') ?? undefined;
  }
  (target ?? button)?.focus({preventScroll: change.previousTop != null});
}, {flush: 'post'});

function add(event: MouseEvent) {
  if (locked.value || maxReached.value) return;
  const item = props.createItem();
  const index = props.value.length;
  requestChange(String(props.getItemKey(item)), {
    type: 'add', index, focusedBefore: root.value?.ownerDocument.activeElement ?? null,
    previousTop: event.detail > 0 ? addElement()?.getBoundingClientRect().top : undefined,
  });
  props.onChange([...props.value, item], {type: 'add', item, index});
}
function remove(key: ItemKey) {
  if (locked.value) return;
  const index = props.value.findIndex(item => String(props.getItemKey(item)) === String(key));
  if (index < 0) return;
  const item = props.value[index]!;
  const next = props.value.filter((_, i) => index !== i);
  const neighbor = next[Math.min(index, next.length - 1)];
  requestChange(String(key), {
    type: 'remove', index, focusedBefore: root.value?.ownerDocument.activeElement ?? null,
    neighbor: neighbor == null ? undefined : String(props.getItemKey(neighbor)),
  });
  props.onChange(next, {type: 'remove', item, index});
}
</script>

<template>
  <Field v-bind="container" :label="label" :description="description"
    :input-i-d="groupId()" :label-i-d="labelId" :description-i-d="descriptionId"
    is-group-label :is-label-hidden="isLabelHidden" :is-optional="isOptional" :is-required="isRequired"
    :is-disabled="isDisabled" :status="status && {...status, messageID: statusId}" status-variant="detached">
    <div v-bind="groupAttrs()" :id="groupId()" ref="root"
      :class="[controlClassName, endHandle && 'astryx-list-input--end-handle', startHandle && (always ? 'astryx-list-input--shown' : 'astryx-list-input--hanging')]"
      :style="[toStyle(controlXstyle), controlStyle]" role="group" :aria-labelledby="joinIds(labelId, attrs['aria-labelledby'])"
      :aria-describedby="joinIds(attrs['aria-describedby'], describedBy)" :aria-disabled="isDisabled || ariaBoolean(attrs['aria-disabled'])" :aria-busy="isLoading || ariaBoolean(attrs['aria-busy'])">
      <ListReorderScope :reorder="reorder">
        <ol ref="list" role="list" :aria-labelledby="labelId" :aria-describedby="describedBy" class="astryx-list-input__list" v-bind="reorder?.session.listStyle">
          <li v-if="!value.length" class="astryx-list-input__empty">
            <EmptyState :title="t('@astryx.listInput.emptyTitle', {itemName})" :description="t('@astryx.listInput.emptyDescription', {itemName})" is-compact />
          </li>
          <li v-for="{item, index, key, renderKey, status: itemStatus} in records" :key="renderKey" :data-astryx-item-key="key"
            :aria-posinset="index + 1" :aria-setsize="value.length" class="astryx-list-input__item"
            :aria-describedby="itemStatus?.message ? id + '-item-' + index + '-status' : undefined" :aria-invalid="itemStatus?.type === 'error' || undefined">
            <div v-bind="reveal.getContainerProps()" class="astryx-list-input__row">
              <div class="astryx-list-input__fields" :style="{'--astryx-list-input-fields': tracks}">
                <div v-for="(column, columnIndex) in columns" :key="column.key" class="astryx-list-input__cell">
                  <span aria-hidden="true" :class="['astryx-list-input__label', index && 'astryx-list-input__label--repeat']">{{ column.header }}</span>
                  <div :class="['astryx-list-input__content', columnIndex === 0 && startHandle && !movable(renderKey) && 'astryx-list-input__content--fixed']">
                    <component :is="Handle" v-if="columnIndex === 0 && startHandle && movable(renderKey)" :item-key="renderKey" :is-disabled="locked"
                      placement="start" :is-always-visible="always" :label="t('@astryx.listInput.itemName', {itemName, position: index + 1})" />
                    <RenderCell :render="() => renderCell(item, index, column)" />
                  </div>
                </div>
              </div>
              <div class="astryx-list-input__controls" v-bind="endHandle && always ? {} : revealControls">
                <IconButton class="astryx-list-input__remove" :label="t('@astryx.listInput.removeItem', {itemName, position: index + 1})"
                  :tooltip="locked ? t('@astryx.listInput.removeUnavailable', {itemName}) : t('@astryx.listInput.removeItem', {itemName, position: index + 1})"
                  :icon="removeIcon()" variant="ghost" size="md" :is-disabled="locked" @click="remove(key)" />
                <component :is="Handle" v-if="endHandle && movable(renderKey)" :item-key="renderKey" :is-disabled="locked"
                  :label="t('@astryx.listInput.itemName', {itemName, position: index + 1})" />
              </div>
              <FieldStatus v-if="itemStatus?.message" :id="id + '-item-' + index + '-status'" class="astryx-list-input__status"
                :type="itemStatus.type" :message="itemStatus.message" variant="detached" />
            </div>
          </li>
        </ol>
      </ListReorderScope>
      <div class="astryx-list-input__action">
        <Button :label="t('@astryx.listInput.addItem', {itemName})" variant="secondary" size="md" width="100%" :is-disabled="isDisabled || maxReached" :is-loading="isLoading" @click="add" />
      </div>
    </div>
  </Field>
</template>

<style>
@layer astryx-base {
  .astryx-list-input {
    display: flex;
    flex-direction: column;
    min-width: 0;
    overflow-anchor: none;
    width: 100%;
    container-type: inline-size;
    container-name: list-input;
  }
  .astryx-list-input--hanging {
    margin-inline-start: calc(-1 * min(calc(1rem + 2 * max(4px, (24px - 1rem) / 2)), var(--container-padding-inline-start, 0px)));
    padding-inline-start: calc(1rem + 2 * max(4px, (24px - 1rem) / 2));
    width: calc(100% + min(calc(1rem + 2 * max(4px, (24px - 1rem) / 2)), var(--container-padding-inline-start, 0px)));
  }
  .astryx-list-input__list {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-2);
    list-style-type: none;
    margin: 0;
    padding: 0;
  }
  .astryx-list-input__item {
    display: flex;
    flex-direction: column;
    min-width: 0;
    position: relative;
  }
  .astryx-list-input__row {
    display: grid;
    align-items: end;
    column-gap: var(--spacing-1);
    row-gap: 0;
    min-width: 0;
    --_item-inset-inline: 0px;
  }
  .astryx-list-input__row, .astryx-list-input__action {
    grid-template-columns: minmax(0, 1fr) var(--size-element-md);
  }
  .astryx-list-input--end-handle .astryx-list-input__row, .astryx-list-input--end-handle .astryx-list-input__action {
    grid-template-columns: minmax(0, 1fr) calc(var(--size-element-md) + var(--spacing-1) + calc(1rem + max(4px, (24px - 1rem) / 2)));
  }
  .astryx-list-input--hanging .astryx-list-input__cell:first-child .astryx-list-input__content {
    display: grid;
    grid-template-columns: 0px minmax(0, 1fr);
    align-items: center;
    column-gap: 0;
  }
  .astryx-list-input--shown .astryx-list-input__cell:first-child .astryx-list-input__content {
    display: grid;
    grid-template-columns: calc(1rem + max(4px, (24px - 1rem) / 2)) minmax(0, 1fr);
    align-items: center;
    column-gap: var(--spacing-1);
  }
  .astryx-list-input--hanging .astryx-list-input__cell:first-child .astryx-list-input__label {
    padding-inline-start: 0;
  }
  .astryx-list-input--shown .astryx-list-input__cell:first-child .astryx-list-input__label {
    padding-inline-start: calc(calc(1rem + max(4px, (24px - 1rem) / 2)) + var(--spacing-1));
  }
  .astryx-list-input--hanging .astryx-list-input__status {
    margin-inline-start: 0;
  }
  .astryx-list-input--shown .astryx-list-input__status {
    margin-inline-start: calc(calc(1rem + max(4px, (24px - 1rem) / 2)) + var(--spacing-1));
  }
  .astryx-list-input--hanging .astryx-list-input__cell:not(:first-child) {
    padding-inline-start: 0;
  }
  .astryx-list-input--shown .astryx-list-input__cell:not(:first-child) {
    padding-inline-start: 0;
  }
  .astryx-list-input__fields {
    display: grid;
    align-items: end;
    gap: var(--spacing-1);
    min-width: 0;
  }
  .astryx-list-input__cell {
    grid-column: auto;
  }
  .astryx-list-input__status, .astryx-list-input__action > .astryx-button {
    grid-column: 1 / -2;
  }
  .astryx-list-input__status {
    grid-row: 2;
    margin-top: var(--spacing-1);
    min-width: 0;
  }
  .astryx-list-input__action {
    display: grid;
    align-items: center;
    column-gap: var(--spacing-1);
    margin-top: var(--spacing-2);
  }
  .astryx-list-input__action > .astryx-button {
    min-width: 0;
  }
  .astryx-list-input__label {
    display: block;
    margin-bottom: var(--spacing-0-5);
    color: var(--color-text-primary);
    font-size: var(--text-label-size);
    line-height: var(--text-label-leading);
    font-weight: var(--font-weight-medium);
  }
  .astryx-list-input__label--repeat {
    display: none;
  }
  .astryx-list-input__cell, .astryx-list-input__content {
    min-width: 0;
  }
  .astryx-list-input__controls {
    display: flex;
    align-items: center;
    align-self: end;
    justify-content: flex-start;
    column-gap: var(--spacing-1);
    min-height: var(--size-element-md);
  }
  .astryx-list-input__controls {
    grid-column: auto;
    grid-row: auto;
  }
  .astryx-list-input__empty {
    width: 100%;
  }
  .astryx-list-input__fields { grid-template-columns: var(--astryx-list-input-fields); }
  .astryx-list-input__content--fixed::before {
    content: "";
  }
  @media (pointer: coarse) {
    .astryx-list-input--hanging {
      margin-inline-start: calc(-1 * min(calc(calc((44px - 1rem) / 2) / 2), var(--container-padding-inline-start, 0px)));
      padding-inline-start: calc(calc((44px - 1rem) / 2) / 2);
      width: calc(100% + min(calc(calc((44px - 1rem) / 2) / 2), var(--container-padding-inline-start, 0px)));
    }
  }
  @media (pointer: coarse) {
    .astryx-list-input--shown {
      margin-inline-start: calc(-1 * min(calc(calc((44px - 1rem) / 2) / 2), var(--container-padding-inline-start, 0px)));
      padding-inline-start: calc(calc((44px - 1rem) / 2) / 2);
      width: calc(100% + min(calc(calc((44px - 1rem) / 2) / 2), var(--container-padding-inline-start, 0px)));
    }
  }
  @container list-input (max-width: 640px) {
    .astryx-list-input__list {
      gap: var(--spacing-8);
    }
  }
  @container list-input (max-width: 640px) {
    .astryx-list-input__row {
      row-gap: var(--spacing-2);
    }
  }
  @media (pointer: coarse) {
    .astryx-list-input--end-handle .astryx-list-input__row, .astryx-list-input--end-handle .astryx-list-input__action {
      grid-template-columns: minmax(0, 1fr) calc(var(--size-element-md) + var(--spacing-1) + calc(1rem + calc((44px - 1rem) / 2)));
    }
  }
  @media (pointer: coarse) {
    .astryx-list-input--hanging .astryx-list-input__cell:first-child .astryx-list-input__content {
      grid-template-columns: max(calc(1rem + calc((44px - 1rem) / 2)), calc(calc(1rem + calc((44px - 1rem) / 2)) + calc(calc((44px - 1rem) / 2) / 2) - var(--spacing-1))) minmax(0, 1fr);
      column-gap: var(--spacing-1);
      --_item-inset-inline: calc(calc((44px - 1rem) / 2) / 2);
    }
  }
  @media (pointer: coarse) {
    .astryx-list-input--shown .astryx-list-input__cell:first-child .astryx-list-input__content {
      grid-template-columns: max(calc(1rem + calc((44px - 1rem) / 2)), calc(calc(1rem + calc((44px - 1rem) / 2)) + calc(calc((44px - 1rem) / 2) / 2) - var(--spacing-1))) minmax(0, 1fr);
      --_item-inset-inline: calc(calc((44px - 1rem) / 2) / 2);
    }
  }
  @media (pointer: coarse) {
    .astryx-list-input--hanging .astryx-list-input__cell:first-child .astryx-list-input__label {
      padding-inline-start: calc(max(calc(1rem + calc((44px - 1rem) / 2)), calc(calc(1rem + calc((44px - 1rem) / 2)) + calc(calc((44px - 1rem) / 2) / 2) - var(--spacing-1))) + var(--spacing-1));
    }
  }
  @media (pointer: coarse) {
    .astryx-list-input--shown .astryx-list-input__cell:first-child .astryx-list-input__label {
      padding-inline-start: calc(max(calc(1rem + calc((44px - 1rem) / 2)), calc(calc(1rem + calc((44px - 1rem) / 2)) + calc(calc((44px - 1rem) / 2) / 2) - var(--spacing-1))) + var(--spacing-1));
    }
  }
  @media (pointer: coarse) {
    .astryx-list-input--hanging .astryx-list-input__status {
      margin-inline-start: calc(max(calc(1rem + calc((44px - 1rem) / 2)), calc(calc(1rem + calc((44px - 1rem) / 2)) + calc(calc((44px - 1rem) / 2) / 2) - var(--spacing-1))) + var(--spacing-1));
    }
  }
  @media (pointer: coarse) {
    .astryx-list-input--shown .astryx-list-input__status {
      margin-inline-start: calc(max(calc(1rem + calc((44px - 1rem) / 2)), calc(calc(1rem + calc((44px - 1rem) / 2)) + calc(calc((44px - 1rem) / 2) / 2) - var(--spacing-1))) + var(--spacing-1));
    }
  }
  @container list-input (max-width: 640px) {
    .astryx-list-input--hanging .astryx-list-input__cell:not(:first-child) {
      padding-inline-start: 0;
    }
  }
  @container list-input (max-width: 640px) {
    @media (pointer: coarse) {
      .astryx-list-input--hanging .astryx-list-input__cell:not(:first-child) {
        padding-inline-start: calc(max(calc(1rem + calc((44px - 1rem) / 2)), calc(calc(1rem + calc((44px - 1rem) / 2)) + calc(calc((44px - 1rem) / 2) / 2) - var(--spacing-1))) + var(--spacing-1));
      }
    }
  }
  @container list-input (max-width: 640px) {
    .astryx-list-input--shown .astryx-list-input__cell:not(:first-child) {
      padding-inline-start: calc(calc(1rem + max(4px, (24px - 1rem) / 2)) + var(--spacing-1));
    }
  }
  @container list-input (max-width: 640px) {
    @media (pointer: coarse) {
      .astryx-list-input--shown .astryx-list-input__cell:not(:first-child) {
        padding-inline-start: calc(max(calc(1rem + calc((44px - 1rem) / 2)), calc(calc(1rem + calc((44px - 1rem) / 2)) + calc(calc((44px - 1rem) / 2) / 2) - var(--spacing-1))) + var(--spacing-1));
      }
    }
  }
  @container list-input (max-width: 640px) {
    .astryx-list-input__fields {
      display: contents;
      gap: var(--spacing-2);
    }
  }
  @container list-input (max-width: 640px) {
    .astryx-list-input__cell {
      grid-column: 1;
    }
  }
  @container list-input (max-width: 640px) {
    .astryx-list-input__status {
      grid-row: auto;
      margin-top: 0;
    }
  }
  @container list-input (max-width: 640px) {
    .astryx-list-input__label {
      margin-bottom: var(--spacing-1);
    }
  }
  @container list-input (max-width: 640px) {
    .astryx-list-input__label--repeat {
      display: block;
    }
  }
  @container list-input (max-width: 640px) {
    .astryx-list-input__controls {
      grid-column: 2;
      grid-row: 1;
    }
  }
  @container list-input (max-width: 640px) {
    .astryx-list-input__fields { grid-template-columns: minmax(0, 1fr); }
  }
}
</style>
