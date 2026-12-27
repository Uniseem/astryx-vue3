// Exercise each sitemap page in a Chinese browser, including the actual
// template dialogs. Keep this sweep local so it can run on every build.
import fs from 'node:fs'
import { waitForExamples } from './wait-for-examples.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const host = process.env.SITE || 'http://127.0.0.1:4287'
assert.equal(new URL(host).hostname, '127.0.0.1')
const routes = Array.from(
  fs.readFileSync('publish/upstream.xml', 'utf8').matchAll(/<loc>([^<]+)/g),
  (x) => new URL(x[1]).pathname
).filter((path) => path !== '/llms.txt')
const browser = await chromium.launch({ args: ['--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'] })
const ctx = await browser.newContext({
  locale: 'zh-CN',
  viewport: { width: 1440, height: 900 },
  reducedMotion: 'reduce',
})
const report = [],
  errors = []
async function visit(path) {
  const p = await ctx.newPage()
  p.setDefaultTimeout(20000)
  p.on('pageerror', (e) => errors.push([path, e.message.slice(0, 180)]))
  p.on('response', (r) => {
    if (r.url().startsWith(host) && r.status() >= 400) errors.push([path, r.status(), r.url().slice(0, 110)])
  })
  try {
    const res = await p.goto(host + path, { waitUntil: 'domcontentloaded' })
    assert.equal(res.status(), 200)
    await p.locator('html[data-site-locale="zh-CN"] .ax-language:visible').first().waitFor()
    if (path.startsWith('/templates/')) await p.locator('.tpl-dialog-body .tpl-preview-viewport').waitFor()
    else if (path === '/playground')
      await p.frameLocator('iframe').getByText('Welcome', { exact: true }).waitFor()
    else await p.waitForFunction(() => document.querySelector('main.site-main')?.innerText.trim().length > 20)
    if (path.startsWith('/components/')) await p.locator('.cd-overview-prose').first().waitFor()
    await waitForExamples(p, path)
    await p.waitForTimeout(150)
    const stat = await p.evaluate(() => {
      const root =
        document.querySelector('.tpl-dialog-body') ||
        document.querySelector('main.site-main') ||
        document.querySelector('#app')
      const text = root.innerText
      return {
        title: document.title,
        width: document.body.scrollWidth,
        chars: text.length,
        han: (text.match(/[一-龥]/g) || []).length,
        examples: root.querySelectorAll('.cd-example-card').length,
        missing: !!document.querySelector('.site-main--not-found,.cd-not-found'),
        locale: document.documentElement.lang,
      }
    })
    assert.ok(
      !stat.missing && stat.locale === 'zh-CN' && stat.width <= 1440 && stat.chars > 0,
      JSON.stringify(stat)
    )
    if (!path.startsWith('/templates/')) assert.ok(stat.han > 0, stat.title)
    report.push({ path, ...stat })
    if (report.length % 50 === 0) console.log(report.length, 'checked')
  } catch (e) {
    console.log(path, e.message.slice(0, 155))
    errors.push([path, e.message.slice(0, 155)])
  } finally {
    await p.close()
  }
}
await Promise.all(
  Array.from({ length: 4 }, async () => {
    while (routes.length) await visit(routes.shift())
  })
)
await browser.close()
fs.writeFileSync('../.tools/locale-inspection.json', JSON.stringify({ report, errors }, null, 2))
console.log(
  'Chinese browser',
  report.length,
  'pages',
  report.reduce((n, r) => n + r.examples, 0),
  'examples',
  errors.length,
  'errors',
  errors.slice(0, 8)
)
if (errors.length || report.length !== 478) process.exitCode = 1
