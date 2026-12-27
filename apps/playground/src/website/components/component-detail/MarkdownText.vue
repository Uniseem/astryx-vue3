<script setup lang="ts">
import {computed, defineComponent, h, inject, provide, type VNodeChild} from 'vue';
import {Link} from '@syntrofic/core/Link';
import {Code} from '@syntrofic/core/CodeBlock';
import {Markdown} from '@syntrofic/core/Markdown';
import {Text} from '@syntrofic/core/Text';
import InlineCode from '../docs/InlineCode.vue';
import {toSiteHref} from '../docs/linkify';
import '../docs/docs.css';

const props = withDefaults(defineProps<{
  children?: string;
  type?: 'body' | 'large' | 'supporting' | 'code';
  weight?: string;
  color?: string;
}>(), {
  children: '',
  type: 'body',
});
// Upstream docsite renders prose links with the Astryx Link component
// (external ones in a new tab), not Markdown's bare anchor.
// The LinkLabel provide mirrors upstream MarkdownText.tsx's LinkLabelContext:
// HTML allows no link inside a link, so a code span in a link label stays a
// plain chip and the label's own link is the destination.
const MarkdownLink = defineComponent(
  (linkProps: {href?: string}, {slots}) => {
    provide('markdownLinkLabel', true);
    return () => {
      const href = linkProps.href ?? '';
      const isExternal = /^https?:\/\//.test(href);
      return h(
        Link,
        {type: 'inherit', hasUnderline: true, class: 'docs-prose-link', ...(isExternal ? {href, target: '_blank', rel: 'noreferrer noopener'} : {href: toSiteHref(href)})},
        () => (slots as {default?: () => VNodeChild}).default?.(),
      );
    };
  },
  {props: ['href']},
);

// Upstream routes inline code spans through the site linkifiers
// (InlineCode.tsx): a span naming a documented component, hook or docs topic
// becomes a linked chip to its page.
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

const paragraphs = computed(() => props.children.split(/\n\s*\n/g).map(part => part.trim()).filter(Boolean));
</script>

<template>
  <div class="cd-markdown-text">
    <Text
      v-for="(paragraph, index) in paragraphs"
      :key="index"
      :as="type === 'code' ? 'span' : 'p'"
      :type="type"
      :weight="weight"
      :color="color"
      display="block">
      <!-- Official Best practices leave bare URLs as plain text (no GFM
           autolink). Autolinking them through Link (inline-flex) inserted
           a break after '(' and added a 28px mobile cascade. Explicit
           markdown links still render through MarkdownLink. -->
      <Markdown :children="paragraph" display="inline" :components="markdownComponents" />
    </Text>
  </div>
</template>

<style scoped>
.cd-markdown-text {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-2);
  max-width: 100%;
  min-width: 0;
}
.cd-markdown-text :deep(p) {
  margin: 0;
}
.cd-markdown-text :deep(code) {
  font-family: var(--font-family-code);
}
</style>
