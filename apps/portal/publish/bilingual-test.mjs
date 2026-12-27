import { chromium } from 'playwright'
import assert from 'node:assert/strict'

const host = process.env.SITE || 'http://127.0.0.1:4287'
const browser = await chromium.launch()
const p = await browser.newPage({
  locale: 'en-US',
  viewport: { width: 1440, height: 900 },
  reducedMotion: 'reduce',
})
const errors = []
p.on('pageerror', (e) => errors.push(e.message.slice(0, 150)))
p.setDefaultTimeout(host.startsWith('https:') ? 35000 : 10000)
const ready = (lang) =>
  p.locator('html[data-site-locale="' + lang + '"] #app[data-v-app]').waitFor({ state: 'attached' })
const go = async (path, lang = 'zh-CN') => {
  await p.goto(host + path, { waitUntil: 'domcontentloaded' })
  await ready(lang)
}
const change = async (lang) => {
  const url = p.url()
  await p.locator('.ax-language:visible').last().click()
  await ready(lang)
  assert.equal(p.url(), url)
}
try {
  await go('/', 'en')
  await p.locator('.s-hero__actions').getByText('Get started').waitFor()
  assert.equal(await p.locator('a[href^="/zh/"],a[href^="/guide/"],a[href^="/compare/"]').count(), 0)
  await change('zh-CN')
  await p.locator('.s-hero__actions').getByText('快速开始').waitFor()
  await p.reload({ waitUntil: 'domcontentloaded' })
  await ready('zh-CN')
  await p.locator('.s-hero__actions').getByText('快速开始').click()
  await p.locator('.docs-article h1').filter({ hasText: '快速开始' }).waitFor()
  console.log('OK home, same-site navigation and persistence')
  await go('/docs/getting-started#install')
  const article = p.locator('.docs-article')
  await article.locator('h1').filter({ hasText: '快速开始' }).waitFor()
  const code = await article.locator('pre').allTextContents()
  assert.ok(code.some((c) => c.includes('node vendor/astryx-vue3/link.mjs')))
  await change('en')
  await article.locator('h1').filter({ hasText: 'Getting Started' }).waitFor()
  assert.deepEqual(await article.locator('pre').allTextContents(), code)
  await change('zh-CN')
  await article.locator('h1').filter({ hasText: '快速开始' }).waitFor()
  assert.equal(new URL(p.url()).hash, '#install')
  console.log('OK docs, anchors and source preservation')
  await go('/components/Button?tab=properties')
  const preview = p.locator('.cd-preview-stage')
  await preview.getByText('Click me').first().waitFor()
  const field = p.locator('main input[value="Click me"]').first()
  await field.fill('Try now')
  await preview.getByText('Try now').waitFor()
  await change('en')
  await preview.getByText('Try now').waitFor()
  await change('zh-CN')
  await preview.getByText('Try now').waitFor()
  await p.locator('.cd-sidenav-search input').fill('按钮')
  await p.locator('a[href="/components/Button"]:visible').first().waitFor()
  await p.locator('.cd-sidenav-search input').blur()
  await p.keyboard.press('Control+k')
  const search = p.locator('input.astryx-command-palette-input__input:visible').first()
  await search.fill('按钮')
  await p
    .locator('.site-search-row')
    .filter({ hasText: /按钮|Button/ })
    .first()
    .waitFor()
  await p.keyboard.press('Escape')
  console.log('OK property state and both Chinese search fields')
  await go('/components/Button')
  await p.locator('.cd-example-card').first().waitFor()
  await change('en')
  const cards = p.locator('.cd-example-card')
  await cards.first().getByText('Code', { exact: true }).first().click()
  await cards.first().locator('pre').first().waitFor()
  const links = await cards
    .locator('a[href^="/playground?example="]')
    .evaluateAll((a) => a.map((l) => l.getAttribute('href')))
  assert.equal(links.length, 5)
  for (const [suffix, label] of [
    ['end-slot', 'Messages'],
    ['variants', 'Primary'],
  ]) {
    const link = links.find((s) => s.includes(suffix + '#code='))
    assert.ok(link)
    await go(link, 'en')
    const view = p.frameLocator('iframe').getByText(label, { exact: true }).first()
    await view.waitFor()
    assert.equal(await p.locator('.pg-error-text').count(), 0)
    await p.locator('.monaco-editor').first().waitFor()
    await p.locator('.monaco-editor .view-lines').first().click()
    await p.keyboard.press('Control+Home')
    await p.keyboard.press('Home')
    await p.keyboard.insertText('<!-- bilingual -->')
    await p.locator('.monaco-editor .view-lines').filter({ hasText: 'bilingual' }).first().waitFor()
    await change('zh-CN')
    await view.waitFor()
    await p.locator('.monaco-editor .view-lines').filter({ hasText: 'bilingual' }).first().waitFor()
    await change('en')
    await view.waitFor()
    console.log('OK Playground', suffix)
  }
  await go('/playground?template=login', 'en')
  await p.frameLocator('iframe').locator('input').first().waitFor()
  await change('zh-CN')
  assert.equal(await p.locator('.pg-error-text').count(), 0)
  await go('/templates/login')
  await p.locator('.tpl-dialog-body .tpl-preview-viewport').waitFor()
  await change('en')
  await p.locator('.tpl-dialog-body .tpl-preview-viewport').waitFor()
  console.log('OK template editor and template dialog')
  await p.setViewportSize({ width: 375, height: 812 })
  for (const path of [
    '/',
    '/docs/getting-started',
    '/components/Button',
    '/templates',
    '/themes',
    '/playground',
  ]) {
    await go(path, 'en')
    await p.locator('.ax-language:visible').first().waitFor()
    await change('zh-CN')
    await p.waitForTimeout(250)
    assert.ok(await p.evaluate(() => document.body.scrollWidth <= innerWidth), path)
    await change('en')
  }
  console.log('OK mobile switch and widths')
  if (!process.env.NO_REDIRECTS) {
    for (const [old, target] of [
      ['/zh/', '/?lang=zh'],
      ['/guide/', '/docs/getting-started'],
      ['/compare/button/', '/components/Button?tab=compare'],
    ]) {
      await p.goto(host + old, { waitUntil: 'domcontentloaded' })
      await p.waitForURL(host + target)
      await ready('zh-CN')
    }
    console.log('OK legacy bookmarks')
  }
  assert.deepEqual(errors, [])
} catch (e) {
  console.log(p.url().slice(0, 120), errors, await p.locator('.pg-error-text').allTextContents())
  throw e
} finally {
  await browser.close()
}
