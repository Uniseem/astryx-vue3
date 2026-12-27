<script setup lang="ts">
import {computed} from 'vue';
import snapshot from '../../data/blog.generated.json';
import {blogPublicPath} from '../../data/blog';
import {useTheme} from '@syntrofic/core/theme';

const props = defineProps<{src: string; alt?: string}>();
const theme = useTheme();
const mode = computed<'light'|'dark'>(() => theme.mode);
function asset(path: string, preferred: 'light'|'dark') {
  const assets = snapshot.assets as Record<string,string>;
  const darkAssets = snapshot.darkAssets as Record<string,string>;
  if (!path.startsWith('/blog/')) return path;
  const chosen = preferred === 'dark' ? (darkAssets[path] ?? assets[path]) : assets[path];
  // Upstream-faithful URL form: assets are served at the same root path
  // upstream uses (/blog/<slug>/<file>), not under a /website prefix.
  if (chosen) return blogPublicPath(`blog/${chosen}`);
  return `https://astryx.atmeta.com${path}`;
}
const lightSrc = computed(() => asset(props.src, 'light'));
const darkSrc = computed(() => asset(props.src, 'dark'));
const size = computed(() => (snapshot.imageSizes as Record<string,{width:number;height:number}>)[props.src] ?? null);
const failed = computed(() => false);
</script>

<template>
  <span class="blog-themed-image">
    <picture v-if="!failed">
      <source v-if="darkSrc !== lightSrc" :srcset="darkSrc" media="(prefers-color-scheme: dark)" />
      <img :src="lightSrc" :alt="alt ?? ''" loading="lazy" :width="size?.width" :height="size?.height" :style="size && src.includes('@2x') ? {width: `${size.width / 2}px`, maxWidth: '100%', height: 'auto'} : undefined" />
    </picture>
  </span>
</template>

<style scoped>
.blog-themed-image { display: block; margin-block: 0; max-width: 100%; overflow: hidden; border-radius: var(--radius-md, 8px); outline: 1px solid var(--color-border); outline-offset: -1px; }
img { display: block; width: 100%; height: auto; }
</style>
