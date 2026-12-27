import { chromium, webkit } from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
fs.mkdirSync('../playground/.tools/test', { recursive: true })
const host = process.env.SITE || 'http://127.0.0.1:4287'
const engine = process.env.ENGINE === 'webkit' ? webkit : chromium
const b = await engine.launch(),
  ctx = await b.newContext({
    viewport: { width: 1440, height: 900 },
    reducedMotion: 'reduce',
    ...(engine === chromium ? { permissions: ['clipboard-read', 'clipboard-write'] } : {}),
  })
const errors = [],
  checks = []
const check = async (name, fn) => {
  const p = await ctx.newPage()
  p.setDefaultTimeout(host.includes('https:') ? 35000 : 11500)
  p.on('pageerror', (err) => errors.push([name, err.message.slice(0, 200)]))
  const pending = []
  p.on('response', (r) => {
    if (!r.url().startsWith(host) || r.status() < 400) return
    // Cloudflare can decline speculative fetches. Record the response and
    // require a successful GET for the same URL before continuing.
    pending.push(
      (async () => {
        const headers = await r
          .request()
          .allHeaders()
          .catch(() => ({}))
        const purpose = headers['sec-purpose'] || headers.purpose
        if (purpose?.includes('prefetch') && r.status() === 503 && !r.request().isNavigationRequest()) {
          const direct = await ctx.request.get(r.url())
          console.log('Speculative request', purpose, r.status(), r.url(), 'direct GET', direct.status())
          if (direct.status() === 200) return
        }
        errors.push([name, r.status(), r.url().slice(0, 100)])
      })()
    )
  })
  const go = async (path) => {
    const r = await p.goto(host + path, { waitUntil: 'domcontentloaded' })
    assert.equal(r.status(), 200)
    await p.locator('#app[data-v-app]').waitFor({ state: 'attached' })
  }
  try {
    await fn(p, go)
    console.log('OK', name)
    checks.push(name)
  } catch (e) {
    console.log('FAIL', name, p.url().slice(0, 115), e.message.slice(0, 345))
    errors.push([name, e.message.slice(0, 140)])
    await p
      .screenshot({ path: '../playground/.tools/test/error-' + name + '.png', timeout: 5000 })
      .catch(() => {})
  } finally {
    await Promise.all(pending)
    await p.close()
  }
}
await check('routes', async (p, go) => {
  await go('/')
  await p.locator('.s-hero__actions').getByText('Get started').click()
  await p.waitForURL(host + '/docs/getting-started')
  await p.locator('.docs-article').waitFor()
  await p.locator('.docs-sidenav a[href="/docs/color"]').first().click()
  await p.waitForURL(host + '/docs/color')
  await p.locator('.docs-article h1').filter({ hasText: 'Color' }).waitFor()
  await p.goBack()
  await p.locator('.docs-article h1').filter({ hasText: 'Getting Started' }).waitFor()
  await p.goForward()
  await p.locator('.docs-article h1').filter({ hasText: 'Color' }).waitFor()
  await p.locator('[aria-label="Switch to dark mode"]').first().click()
  await p.locator('[aria-label="Switch to light mode"]').first().waitFor()
  await go('/docs/color')
  await p.locator('.docs-article h1').filter({ hasText: 'Color' }).waitFor()
  await go('/docs/getting-started#install')
  await p.locator('#install').waitFor()
  await p.waitForTimeout(950)
  assert.ok(Math.abs((await p.locator('#install').boundingBox()).y) < 280)
  if (engine === chromium) {
    await p.locator('#install').hover()
    await p.locator('#install button').first().click()
    await p.waitForTimeout(200)
    assert.equal(
      await p.evaluate(() => navigator.clipboard.readText()),
      host + '/docs/getting-started#install'
    )
  }
  await go('/docs/author-a-theme')
  await p.waitForURL(host + '/docs/theme#custom-themes')
  await p.locator('#custom-themes').waitFor()
})
await check('button', async (p, go) => {
  await go('/components/Button')
  const main = p.locator('main.site-main')
  await main.locator('.cd-showcase-stage').getByText('Primary', { exact: true }).first().click()
  await p.getByText('Selected primary', { exact: true }).first().waitFor()
  await main.getByText('Properties', { exact: true }).first().click()
  await p.waitForURL('**/components/Button?tab=properties')
  await main.locator('.cd-preview-stage').getByText('Click me').waitFor()
  const field = main.locator('input[value="Click me"]').first()
  if (await field.count()) {
    await field.fill('Try now')
    await main.locator('.cd-preview-stage').getByText('Try now').waitFor()
  }
  await p.reload({ waitUntil: 'domcontentloaded' })
  await main.locator('.cd-preview-stage').waitFor()
  await main.getByText('Accessibility', { exact: true }).first().click()
  await p.waitForURL('**/components/Button?tab=accessibility')
  await main
    .getByText(/Keyboard|WCAG/)
    .first()
    .waitFor()
  await main.getByText('Overview', { exact: true }).first().click()
  await main.locator('.cd-example-card').first().getByText('Code', { exact: true }).first().click()
  await main.locator('.cd-example-card pre').first().waitFor()
})
await check('search', async (p, go) => {
  await go('/')
  await p.locator('[aria-label="Search"]').first().click()
  const box = p.locator('input[aria-label="Search commands"]')
  await box.fill('CodeDiff')
  await p.locator('.site-search-row').first().waitFor()
  await box.press('ArrowDown')
  await box.press('Enter')
  await p.waitForURL('**/components/CodeDiff')
  await p.getByText('Split view', { exact: true }).first().click()
  await p.getByText('Unified view', { exact: true }).first().waitFor()
})
await check('templates', async (p, go) => {
  await go('/templates/ai-chat')
  await p.locator('.tpl-dialog-body .tpl-preview-viewport').waitFor()
  await p.locator('[aria-label="View source"]').click()
  await p.locator('.tpl-source-frame pre').waitFor()
  await p.locator('[aria-label="View live preview"]').click()
  await p.locator('.tpl-preview-viewport').first().waitFor()
  await p.keyboard.press('Escape')
  await p.waitForURL(host + '/templates')
})
await check('editor', async (p, go) => {
  await go('/playground')
  await p.frameLocator('iframe').getByText('Welcome', { exact: true }).waitFor()
  await p.locator('.monaco-editor').first().waitFor()
  assert.equal(await p.locator('iframe').first().getAttribute('sandbox'), 'allow-scripts')
  await go('/playground?template=login')
  await p.frameLocator('iframe').locator('input').first().waitFor()
  assert.equal(await p.locator('.pg-error-text').count(), 0)
})
await check('mobile', async (p, go) => {
  await p.setViewportSize({ width: 375, height: 812 })
  for (const path of [
    '/',
    '/components/Button',
    '/docs/getting-started',
    '/themes',
    '/blog/astryx-in-6-months',
    '/changelog/core/17',
  ]) {
    await go(path)
    await p.waitForFunction(() => document.querySelector('.site-main')?.innerText.length > 90)
    assert.equal(await p.evaluate(() => document.body.scrollWidth > innerWidth), false)
  }
})
console.log({ checks, errors })
await b.close()
if (errors.length) process.exitCode = 1
