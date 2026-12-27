<!-- Port of CodeDiffShowcase, Copyright (c) Meta Platforms, Inc. and affiliates. -->
<script setup lang="ts">
import {ref,h} from 'vue'
import {CodeDiff,type CodeDiffLineRef} from '@syntrofic/core/CodeDiff'
import {Button} from '@syntrofic/core/Button'
import {HStack,StackItem,VStack} from '@syntrofic/core/Stack'
import {Text} from '@syntrofic/core/Text'
// SOURCE
const mode=ref<'unified'|'split'>('unified')
const selected=ref<CodeDiffLineRef>()
function annotation(line:CodeDiffLineRef) {
  if (line.side===selected.value?.side && line.lineNumber===selected.value?.lineNumber)
    return h(Text,{},()=> 'Comment on '+line.side+' line '+line.lineNumber)
  return null
}
</script>
<template>
  <VStack :gap="3">
    <HStack :gap="2" vAlign="center">
      <StackItem size="fill"><Text type="supporting" color="secondary">{{selected ? 'Selected '+selected.side+' line '+selected.lineNumber : 'Click a line number to select a line.'}}</Text></StackItem>
      <Button :label="mode==='unified'?'Split view':'Unified view'" variant="secondary" @click="mode=mode==='unified'?'split':'unified'" />
    </HStack>
    <CodeDiff :source="{before:BEFORE,after:AFTER,path:PATH}" :view-mode="mode" :on-line-number-click="line=>selected=line" :render-line-annotation="annotation" />
  </VStack>
</template>
