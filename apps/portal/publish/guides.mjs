/** Keep anchor IDs, token tables, examples and headings keyed by the original title.
 * Translate whole paragraphs before Markdown parsing so inline code can move with the sentence. */
export function prepareGuides({ load, overlay, write, patch }) {
  const guides = load('guides')
  const localized = JSON.parse(overlay('motion.zh.json'))
  const motion = guides.find((doc) => doc.slug === 'motion')
  for (const section of motion.sections) {
    const text = localized[section.anchor]
    for (const [index, block] of section.content.entries()) {
      if (
        (block.type === 'prose' && typeof text?.[index] !== 'string') ||
        (block.type === 'list' && text?.[index]?.length !== block.items.length)
      )
        throw Error('Update motion guide translation at ' + section.anchor)
    }
  }
  write('src/website/pages/motion.zh.json', JSON.stringify(localized))
  // Observe the same OS setting as the components being documented. Use a
  // static sample instead of a zero-width bar when motion is disabled.
  patch(
    'components/docs/tokens/MotionTokenTable.ts',
    [
      'const [, x1, y1, x2, y2] = match.map(Number);',
      'const x1 = Number(match[1]), y1 = Number(match[2]), x2 = Number(match[3]), y2 = Number(match[4]);',
    ],
    [
      'const DurationBar =',
      `function onMotionEnabled(start: () => void, stop: () => void) {
  let query: MediaQueryList;
  const sync = () => {
    stop();
    if (!query.matches && !document.hidden) start();
  };
  onMounted(() => {
    query = window.matchMedia('(prefers-reduced-motion: reduce)');
    query.addEventListener('change', sync);
    document.addEventListener('visibilitychange', sync);
    sync();
  });
  onBeforeUnmount(() => {
    query?.removeEventListener('change', sync);
    document.removeEventListener('visibilitychange', sync);
    stop();
  });
}
const DurationBar =`,
    ],
    [
      /onMounted\(\(\) => \{\s*interval = setInterval[\s\S]*?clearInterval\(interval\)\);/,
      `onMotionEnabled(() => {
      animate.value = false;
      interval = setInterval(() => { animate.value = !animate.value; },2000);
    }, () => {
      clearInterval(interval);
      animate.value = true;
    });`,
    ],
    ['onMounted(() => {\n      if (!match)', 'onMotionEnabled(() => {\n      if (!match)'],
    [
      '});\n    onBeforeUnmount(() => {\n      running = false;',
      '}, () => {\n      progress.value = 1;\n      running = false;',
    ]
  )
  patch(
    'pages/DocsPage.vue',
    [
      "import {computed, watch} from 'vue';",
      `import {computed, watch} from 'vue';
import {lang} from '../locale';
import motionText from './motion.zh.json';
const paragraphs:Record<string,Array<string|string[]|null>> = motionText;`,
    ],
    [
      /return doc.value.sections.map\(section => \(\{[\s\S]*?\}\)\);/,
      `const slug=doc.value.slug;
  const translate=slug === 'motion' && lang.value === 'zh-CN';
  return doc.value.sections.map(section => ({
    ...section,
    content: section.content.map((block,index) => {
      const copy=translate ? paragraphs[section.anchor || '']?.[index] : null;
      if(block.type==='list' && Array.isArray(copy))return {...block,items:copy};
      if(block.type==='prose' && typeof block.text==='string')return {...block,text:formatDocProse(typeof copy==='string'?copy:block.text,slug)};
      return block;
    }),
  }));`,
    ]
  )
}
