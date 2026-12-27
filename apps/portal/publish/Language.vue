<script setup lang="ts">
import { lang, toggleLanguage } from './locale'
</script>
<template>
  <button
    type="button"
    class="ax-language"
    translate="no"
    :lang="lang === 'en' ? 'zh-CN' : 'en'"
    :aria-label="lang === 'en' ? '切换到中文' : 'Switch to English'"
    @click="toggleLanguage"
  >
    <svg
      viewBox="0 0 24 24"
      width="16"
      height="16"
      fill="none"
      stroke="currentColor"
      stroke-width="1.8"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <path d="M2 5h12M8 2v3M5 8c2 4 4 6 7 7M12 5c-1.5 6-5 10-10 13M12 22l5-12 5 12m-8-4h6" />
    </svg>
    <span v-if="lang === 'en'">中文</span
    ><template v-else><span class="full">English</span><span class="short">EN</span></template>
  </button>
</template>
<style>
.ax-language {
  display: inline-flex;
  justify-content: center;
  align-items: center;
  gap: 5px;
  white-space: nowrap;
  color: inherit;
  border: 0;
  background: none;
  min-height: 32px;
  padding-inline: 7px;
  cursor: pointer;
  font: 600 14px/1.4 var(--font-family-body);
  border-radius: var(--radius-element);
}
.ax-language:hover {
  background-color: var(--color-background-muted);
}
.ax-language:focus-visible {
  outline: 2px solid var(--color-accent);
}
.ax-language .short {
  display: none;
}
@media (max-width: 1160px) {
  .ax-language .short {
    display: inline;
  }
  .ax-language .full,
  .ax-language svg {
    display: none;
  }
  .ax-language {
    padding-inline: 4px;
  }
}
</style>
