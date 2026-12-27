import fs from 'node:fs'
import { chromium } from 'playwright'
const host = process.env.SITE || 'http://127.0.0.1:4287'
const paths = [
  ...fs.readFileSync('publish/upstream.xml', 'utf8').matchAll(/<loc>[^<]+\/templates\/([^<]+)/g),
].map((m) => m[1])
const browser = await chromium.launch()
const p = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
const failures = []
let current = ''
p.on('pageerror', (e) => failures.push([current, e.message.slice(0, 130)]))
p.on('response', (r) => {
  if (r.url().startsWith(host) && r.status() >= 400)
    failures.push([current, r.status(), r.url().slice(0, 150)])
})
for (const [i, id] of paths.entries()) {
  current = id
  try {
    if (i === 0) await p.goto(host + '/templates/' + id, { waitUntil: 'domcontentloaded' })
    else
      await p.evaluate((id) => {
        location.hash = '/templates/' + id
      }, id)
    await p.waitForFunction(
      (id) => {
        const body = document.querySelector('.tpl-dialog-body')
        return (
          location.search === '?preview=' + id &&
          document.querySelector('.tpl-dialog-command-code')?.innerText.trim().endsWith(' template ' + id) &&
          !body?.querySelector('.tpl-dialog-skeleton-overlay') &&
          body?.innerText.length > 10
        )
      },
      id,
      { timeout: 8000 }
    )
    console.log(i, id, (await p.locator('.tpl-dialog-body').innerText()).length)
  } catch (e) {
    failures.push([id, e.message.slice(0, 120), p.url()])
    console.log('Failed', id, await p.locator('.tpl-dialog-command-code').allTextContents())
  }
}
console.log(JSON.stringify(failures))
await browser.close()
if (failures.length) process.exitCode = 1
