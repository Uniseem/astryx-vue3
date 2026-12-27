// Keep the development site's fixtures independent of the public release.
export function landing({ patch, read, write, overlay }) {
  for (const name of ['HeroCards.vue', 'reel.ts', 'landing.css'])
    write('src/website/pages/' + name, overlay(name))
  const rows = read(
    '../../.tools/upstream-0.7.36/apps/docsite/src/app/(site)/_landing/landingTemplateRows.json'
  ).trim()
  // The brand color belongs to the documentation site, outside the shared core palette.
  patch(
    'theme.ts',
    ['    "--color-brand": "light-dark(#225BFF, #3D87FF)",', ''],
    ['  tokens: {', '  localTokens: {"--color-brand": "light-dark(#225BFF, #3D87FF)"},\n  tokens: {']
  )
  patch(
    'pages/HomePage.vue',
    [
      "import './homeHeroCards.css';",
      `import './homeHeroCards.css';
import './landing.css';
import {watchPostEffect} from 'vue';
import HeroCards from './HeroCards.vue';
import {warmSlide, prewarmHeroPhotos} from './reel';
import TemplateThumbnail from '../TemplateThumbnail.vue';
import {astryxTheme} from '../theme';`,
    ],
    [
      /\/\/ Official Templates collage:[\s\S]*?const coreComponentCount/,
      `const previewRows = ${rows};\nconst coreComponentCount`,
    ],
    [
      /function prewarmHeroPhotos\(\)[\s\S]*?function goTo\(index: number\) \{/,
      `const fill = ref<HTMLElement | null>(null);
watchPostEffect(() => {
  if (!fill.value) return;
  // Resolve the token inside the active theme, then share it with AppShell's sibling nav.
  const mode = heroMode.value;
  const active = slide.value;
  const tint = getComputedStyle(fill.value).color;
  document.body.style.setProperty('--landing-nav', tint);
  document.body.toggleAttribute('data-hero-dark', mode === 'dark' || !!active.dark);
});
function warmNeighbors(event: TouchEvent) {
  const point = event.touches[0];
  if (!touchStart || !point) return;
  const dx = Math.abs(point.clientX-touchStart.x);
  if (dx >= 10 && dx > Math.abs(point.clientY-touchStart.y)) {
    warmSlide(current.value-1);
    warmSlide(current.value+1);
  }
}
function goTo(index: number) {
  warmSlide(index);`,
    ],
    [
      'releaseHeroAssets = prewarmHeroPhotos();',
      'if (!narrow.value && !reduced.value) releaseHeroAssets = prewarmHeroPhotos();',
    ],
    [
      'if (top <= 48)',
      "if (top <= (document.querySelector('.astryx-app-shell-header')?.clientHeight ?? 48))",
    ],
    [
      'if (entries.some(entry => entry.isIntersecting))',
      'if (entries.some(entry => entry.isIntersecting && entry.intersectionRatio >= 0.4))',
    ],
    [
      "document.body.removeAttribute('data-hero-dark');\n  releaseEnvironment",
      `document.body.removeAttribute('data-hero-dark');
  document.body.removeAttribute('data-nav-mode');
  document.body.style.removeProperty('--landing-nav');
  releaseEnvironment`,
    ],
    [/watchEffect\(\(\) => \{\s*if \(!mounted.value\) return;[\s\S]*?<\/script>/, '</script>'],
    ['<Theme :theme="slide.theme" :mode="heroMode">', '<Theme :theme="astryxTheme" :mode="heroMode">'],
    [
      ':data-hero-theme="slide.label" :style="aurora"',
      ':data-hero-theme="slide.label" @touchmove.passive="warmNeighbors"',
    ],
    [
      /<div class="s-hero__backdrop"[\s\S]*?<a\s+class="s-hero__wordmark"/,
      `<Theme :theme="slide.theme" :mode="heroMode">
        <div ref="fill" class="reel-fill" aria-hidden="true" />
        <div class="reel-glow" :style="aurora" aria-hidden="true" />
        <HeroCards :slide="slide" :entering="!cardsShown" />
      </Theme>
      <div class="s-hero__content site-container">
        <Theme :theme="slide.theme" :mode="heroMode">
        <a class="s-hero__wordmark"`,
    ],
    ['v-html="BRAND_WORDMARK" />', 'v-html="BRAND_WORDMARK" />\n        </Theme>'],
    [
      /<div class="s-hero-collage-bleed"[\s\S]*?<div class="s-hero__dots">/,
      `<Theme :theme="slide.theme" :mode="heroMode">
          <div class="s-hero-collage-bleed" aria-hidden="true" inert>
            <HeroCards stack :slide="slide" />
          </div>
        </Theme>
      </div>
      <div class="s-hero__dots">`,
    ],
    [
      /<div class="s-template-collage"[\s\S]*?<\/div>/,
      `<div class="landing-templates" aria-hidden="true" inert translate="no">
                    <div v-for="row in previewRows" :key="row[0]" class="landing-row" :data-columns="row.length">
                      <div v-for="slug in row" :key="slug" :data-preview="slug" class="landing-tile">
                        <TemplateThumbnail :slug="slug" :render-width="1100" aspect-ratio="16/11.5" border-radius="0" />
                      </div>
                    </div>
                  </div>`,
    ]
  )
  patch('pages/ThemesPage.vue', [
    '.themes-picker-card { width: 100%; }',
    `.themes-picker-card { width: 100%; isolation: isolate; }
.themes-picker-card :deep(.astryx-selectable-card__indicator) {
  position: absolute; top: var(--spacing-2); left: var(--spacing-2); z-index: 2; pointer-events: none;
}
.themes-picker-card[data-selected='false'] :deep(.astryx-selectable-card__indicator) { visibility: hidden; }
.themes-picker-card[data-selected='true']::before {
  content: ''; position: absolute; inset: 0; border-radius: inherit; box-shadow: var(--_card-ring); z-index: 1; pointer-events: none;
}`,
  ])
}
