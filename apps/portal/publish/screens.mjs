import { chromium } from 'playwright'
import fs from 'node:fs'
const host = process.env.SITE || 'http://127.0.0.1:4287'
const dir = '../playground/.tools/test/'
fs.mkdirSync(dir, { recursive: true })
const b = await chromium.launch()
const routes = [
  '/',
  '/components/Button',
  '/docs/getting-started',
  '/templates',
  '/components',
  '/themes',
  '/blog',
  '/playground',
  '/changelog',
  '/components/CodeDiff',
  '/templates/ai-chat',
  '/blog/astryx-in-6-months',
  '/community',
  '/components/Button?tab=properties',
  '/docs/color',
  '/changelog/cli/17',
  '/components/RichTextEditorTablePlugin',
  '/?lang=zh',
  '/components/Slider?tab=compare',
  '/storybook/',
  '/sandbox/',
]
let indices = process.argv.slice(2).map(Number)
if (!indices.length) indices = routes.map((_, i) => i)
const ctx = await b.newContext({ viewport: { width: Number(process.env.W || 1440), height: 900 } })
async function capture(i) {
  const p = await ctx.newPage()
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message.slice(0, 100)))
  p.on('response', (r) => {
    if (r.status() >= 400 && r.url().startsWith(host)) errors.push(r.status() + ' ' + r.url().slice(0, 140))
  })
  try {
    await p.goto(host + routes[i], { waitUntil: 'domcontentloaded', timeout: 40000 })
    await p
      .waitForFunction(() => document.body.innerText.length > 80, undefined, { timeout: 12000 })
      .catch(() => {})
    await p.waitForTimeout(i === 7 || i === 10 ? 3900 : 1350)
    if(i===8)await p.waitForFunction(()=>document.querySelector('main')?.innerText.length>3000)
    if(i===7)await p.frameLocator('iframe').getByText('Welcome',{exact:true}).waitFor()
    if(i===3)await p.locator('.tpl-preview-still').nth(5).waitFor()
    await p.evaluate(async()=>{
      await document.fonts.ready
      await Promise.allSettled(Array.from(document.images).filter(image=>{
        const rect=image.getBoundingClientRect()
        return rect.width>0 && rect.height>0 && rect.top<window.innerHeight && rect.bottom>0
      }).map(img=>img.decode()))
    })
    await p.waitForTimeout(500)
    const t = await p.locator('body').innerText({ timeout: 5000 })
    const stem = dir + (process.env.PREFIX || 'a') + i
    fs.writeFileSync(stem + '.txt', t)
    console.log(
      i,
      p.url().slice(0, 80),
      t.length,
      (
        await p.evaluate(
          () =>
            document.querySelector('main.site-main')?.innerText?.slice(0, 86) ??
            document.body.innerText.slice(0, 68)
        )
      ).replaceAll('\n', ' '),
      await p.evaluate(() => [
        document.body.scrollWidth - innerWidth,
        document.querySelectorAll('iframe').length,
      ]),
      errors.slice(0, 5)
    )
    await p.screenshot({ path: stem + '.png', timeout: 12000 })
  } catch (e) {
    console.log(i, e.message.slice(0, 100), errors.slice(0, 3))
  }
  await p.close()
}
await Promise.all(
  Array.from({ length: 3 }, async () => {
    while (indices.length) await capture(indices.shift())
  })
)
await b.close()
