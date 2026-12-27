<!-- Port of CodeDiffViewedFiles, Copyright (c) Meta Platforms, Inc. and affiliates. -->
<script setup lang="ts">
import {reactive} from 'vue'
import {CodeDiff} from '@syntrofic/core/CodeDiff'
import {CheckboxInput} from '@syntrofic/core/CheckboxInput'
import {VStack} from '@syntrofic/core/Stack'
// SOURCE
const files=reactive(FILES.map(file=>({file,open:true,viewed:false})))
</script>
<template>
  <VStack :gap="3">
    <CodeDiff v-for="row in files" :key="row.file.path" :source="row.file" :collapsible="{isOpen:row.open,onOpenChange:(open:boolean)=>row.open=open}">
      <template #end-content><CheckboxInput label="Viewed" :value="row.viewed" @change="checked=>{row.viewed=checked;row.open=!checked}" /></template>
    </CodeDiff>
  </VStack>
</template>
