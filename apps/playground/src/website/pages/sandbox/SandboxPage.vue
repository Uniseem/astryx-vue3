<script setup lang="ts">
// Adapted from Astryx v0.7.17 Sandbox catalog, © Meta Platforms, Inc. and affiliates (MIT).
import {computed, defineAsyncComponent, type Component} from 'vue';
import {LayerProvider} from '@syntrofic/core/Layer';
import {Theme} from '@syntrofic/core/theme';
import {ToastViewport} from '@syntrofic/core/Toast';
import {getPortedTemplate} from '../../data/portedTemplates';
import {isUnframedSandboxScene, sandboxTemplatePreviewId, usesSandboxPreviewShell} from '../../router';
import {motionLabLocalPage} from './motionLab/motionLabNavigation';
import {previewThemes, type PreviewMode, type PreviewThemeName} from './previewShellData';
import {sandboxMode, sandboxThemeName} from './sandboxPreferences';
import {getSandboxBlock} from './sandboxBlocks';
import SandboxBlockPreview from './SandboxBlockPreview.vue';
import {motionLabComponent, perfScenesComponent, sandboxLabs, scrollEdgeTapsComponent} from './sandboxLabs';

const props = defineProps<{docSlug?: string}>();
const previewShell = defineAsyncComponent(() => import('./SandboxPreviewShell.vue'));
const previewEmbed = defineAsyncComponent(() => import('./SandboxPreviewEmbed.vue'));
const catalogShell = defineAsyncComponent(() => import('./SandboxCatalogShell.vue'));
const directory = defineAsyncComponent(() => import('./SandboxDirectory.vue'));
const templateAudits = defineAsyncComponent(() => import('./SandboxTemplateAudits.vue'));
const labs = sandboxLabs;
const route = computed(() => props.docSlug?.split('?', 1)[0]?.replace(/\/$/, '') ?? '');
const params = computed(() => new URLSearchParams(props.docSlug?.split('?', 2)[1]));
const caseId = computed(() => params.value.get('case') ?? undefined);
const rawPerf = computed(() => route.value === 'pages/perf-scenes');
const rawScrollEdge = computed(() => route.value === 'pages/scroll-edge-taps');
const unframed = computed(() => isUnframedSandboxScene(route.value));
const templateId = computed(() => sandboxTemplatePreviewId(route.value));
const template = computed(() => getPortedTemplate(templateId.value));
const block = computed(() => getSandboxBlock(templateId.value));
const usesPreview = computed(() => usesSandboxPreviewShell(route.value) || Boolean(template.value ?? block.value));
const isEmbedded = computed(() => params.value.get('embed') === '1');
const isMotionLab = computed(() => motionLabLocalPage(route.value) != null);
const perfSceneId = computed(() => params.value.get('scene') ?? undefined);
const labProps = computed(() => {
  if (isMotionLab.value) return {docSlug: route.value};
  const palette = /^pages\/(butter|gothic|neutral|stone|y2k)-palette$/.exec(route.value)?.[1];
  if (palette) return {themeName: palette};
  if (route.value === 'pages/mega-menu') return {variant: 'mega-menu'};
  if (route.value === 'pages/topnav-menu') return {variant: 'topnav-menu'};
  if (route.value === 'pages/shell-lab' || route.value === 'pages/mobile-prototypes') {
    return {query: props.docSlug?.split('?', 2)[1]};
  }
  if (route.value === 'pages/motion-handoff') return {params: params.value};
  return caseId.value ? {caseId: caseId.value} : {};
});
const lab = computed(() => isMotionLab.value ? motionLabComponent : labs[route.value]);
const previewView = computed(() => template.value?.component ?? block.value?.view ?? lab.value);
const theme = computed(() => previewThemes.find(entry => entry.name === sandboxThemeName.value)!.theme);

function setTheme(name: PreviewThemeName) { sandboxThemeName.value = name; }
function setMode(mode: PreviewMode) { sandboxMode.value = mode; }
</script>

<template>
  <component :is="previewShell" v-if="usesPreview && docSlug && !isEmbedded" :doc-slug="docSlug" :inline="!!block">
    <SandboxBlockPreview v-if="block" :key="route" :is-showcase="block.isShowcase" :aspect-ratio="block.aspectRatio" :scale="block.scale">
      <component :is="block.view" />
    </SandboxBlockPreview>
  </component>
  <component :is="previewEmbed" v-else-if="usesPreview && isEmbedded && previewView" :settings="params">
    <SandboxBlockPreview v-if="block" :key="route" :is-showcase="block.isShowcase" :aspect-ratio="block.aspectRatio" :scale="block.scale">
      <component :is="previewView" />
    </SandboxBlockPreview>
    <component :is="previewView" v-else :key="route" v-bind="templateId ? {} : labProps" />
  </component>
  <Theme v-else :theme="theme" :mode="sandboxMode">
    <LayerProvider>
      <ToastViewport>
        <component :is="perfScenesComponent" v-if="rawPerf" :key="docSlug" :scene-id="perfSceneId" />
        <component :is="scrollEdgeTapsComponent" v-else-if="rawScrollEdge" :key="docSlug" :case-id="caseId" />
        <component :is="lab" v-else-if="unframed && lab" :key="route === 'pages/mobile-prototypes' ? route : docSlug" v-bind="labProps" />
        <component :is="catalogShell" v-else :route="route" :theme-name="sandboxThemeName" :mode="sandboxMode"
          @theme-change="setTheme" @mode-change="setMode">
          <component :is="lab" v-if="lab" :key="isMotionLab ? 'pages/motion-lab' : docSlug" v-bind="labProps" />
          <component :is="templateAudits" v-else-if="route === 'templates'" />
          <component :is="directory" v-else :route="route" />
        </component>
      </ToastViewport>
    </LayerProvider>
  </Theme>
</template>
