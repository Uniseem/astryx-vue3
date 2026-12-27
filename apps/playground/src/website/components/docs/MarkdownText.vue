<script setup lang="ts">
/**
 * 移植上游 apps/docsite/src/components/MarkdownText.tsx：
 * markdown 散文按空行分段；行内 code span 走站点 linkifier（InlineCode），
 * 链接带 prose-link 处理、外部新标签页；链接 label 内的 code span 保持普通 chip
 * （HTML 不允许链接套链接）。
 */
import {computed, defineComponent, h, inject, provide, type VNodeChild} from 'vue';
import {Link} from '@syntrofic/core/Link';
import {Markdown} from '@syntrofic/core/Markdown';
import {Text} from '@syntrofic/core/Text';
import {Code} from '@syntrofic/core/CodeBlock';
import InlineCode from './InlineCode.vue';
import {toSiteHref} from './linkify';

const props = withDefaults(defineProps<{
  children?: string;
  type?: 'body' | 'large' | 'supporting' | 'code';
  color?: string;
  weight?: string;
}>(), {
  children: '',
  type: 'body',
  color: undefined,
  weight: undefined,
});

// 上游 MarkdownLink 用 core Link（type="inherit" + hasUnderline）渲染，外部链接
// 新标签页打开；LinkLabelContext 用 provide/inject 镜像 —— HTML 不允许链接套链接，
// label 内的 code span 保持普通 chip。
const MarkdownLink = defineComponent(
  (linkProps: {href?: string}, {slots}) => {
    provide('markdownLinkLabel', true);
    return () => {
      const href = linkProps.href ?? '';
      const isExternal = /^https?:\/\//.test(href);
      return h(
        Link,
        {
          type: 'inherit',
          hasUnderline: true,
          href: isExternal ? href : toSiteHref(href),
          target: isExternal ? '_blank' : undefined,
          rel: isExternal ? 'noreferrer' : undefined,
        },
        () => (slots as {default?: () => VNodeChild}).default?.(),
      );
    };
  },
  {props: ['href']},
);

const MarkdownInlineCode = defineComponent(
  (_props: object, {slots}) => {
    const isInLinkLabel = inject('markdownLinkLabel', false);
    return () => {
      const content = (slots as {default?: () => VNodeChild}).default?.();
      const text = (Array.isArray(content) ? content : [content])
        ?.map(node => (typeof node?.children === 'string' ? node.children : ''))
        .join('') ?? '';
      if (!text) return h(Code, null, () => content);
      return isInLinkLabel ? h(Code, null, () => text) : h(InlineCode, {children: text});
    };
  },
);

const markdownComponents = {link: MarkdownLink, inlineCode: MarkdownInlineCode};

const paragraphs = computed(() =>
  props.children.split(/\n\s*\n/g).map(part => part.trim()).filter(Boolean),
);
</script>

<template>
  <Text
    v-if="paragraphs.length === 1"
    as="p"
    :type="type"
    :color="color"
    :weight="weight"
    display="block"
    class="docs-mdtext">
    <Markdown :children="paragraphs[0]" display="inline" :components="markdownComponents" />
  </Text>
  <div v-else-if="paragraphs.length > 1" class="docs-mdtext-stack">
    <Text
      v-for="(paragraph, index) in paragraphs"
      :key="index"
      as="p"
      :type="type"
      :color="color"
      :weight="weight"
      display="block"
      class="docs-mdtext">
      <Markdown :children="paragraph" display="inline" :components="markdownComponents" />
    </Text>
  </div>
</template>

<style scoped>
.docs-mdtext {
  margin-block: 0;
}
.docs-mdtext-stack {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-3);
}
</style>
