# ListInput

`ListInput` 在一个表单字段内编辑有序记录。自 [Astryx 0.7.36](https://github.com/meta/astryx/tree/v0.7.36/packages/core/src/ListInput) 起可从 Core 入口使用。原来的 `@syntrofic/lab` 入口仍指向同一实现。

```vue
<script setup lang="ts">
import {h, ref} from 'vue';
import {ListInput, type ListInputColumn} from '@syntrofic/core/ListInput';

type Guest = {id: number; name: string};
const guests = ref<Guest[]>([{id: 1, name: 'Ada'}]);
let nextId = 2;
const columns: ListInputColumn<Guest>[] = [{
  key: 'name', header: 'Name',
  renderInput: ({item, label, isDisabled, updateItem}) => h('input', {
    'aria-label': label, value: item.name, disabled: isDisabled,
    onInput: (event: Event) => updateItem({
      ...item, name: (event.target as HTMLInputElement).value,
    }),
  }),
}];
</script>

<template>
  <ListInput label="Guests" :value="guests" :columns="columns"
    :create-item="() => ({id: nextId++, name: ''})" :get-item-key="guest => guest.id"
    @change="next => guests = next" />
</template>
```

`value` 由父组件维护。`onChange(next, detail)` 在新增、移除或编辑后返回完整数组与变更明细。为每行提供稳定且唯一的 `getItemKey`。拖动与键盘排序由 `reorderable` 的回调处理。详见[一致性报告](../../../../../docs/parity/ListInput.md)。
