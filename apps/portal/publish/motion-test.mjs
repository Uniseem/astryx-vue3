import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const site = process.env.SITE || 'http://127.0.0.1:4287'
const browser = await chromium.launch()
const errors = []
const waitForTheme = (p, label) => p.locator('.s-hero[data-hero-theme="' + label + '"]').waitFor()
async function openPage(mobile = false, reduced = false) {
  const p = await browser.newPage({
    locale: mobile ? 'zh-CN' : 'en-US',
    viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 },
    hasTouch: mobile,
    reducedMotion: reduced ? 'reduce' : 'no-preference',
  })
  p.on('pageerror', (e) => errors.push(e.message.slice(0, 150)))
  p.setDefaultTimeout(25000)
  await p.addInitScript(() => {
    window.motionEvents = []
    document.addEventListener('transitionrun', (e) => {
      let el = e.target
      if (
        el.matches(
          '.reel-product,.reel-fill,.s-hero__wordmark,.reel-glow,.astryx-progress-bar__fill,.s-discover__collage img'
        )
      )
        window.motionEvents.push([el.className || el.tagName, e.propertyName])
    })
  })
  return p
}
const go = async (p, path) => {
  await p.goto(site + path, { waitUntil: 'domcontentloaded' })
  await p.locator('html[data-site-locale] #app[data-v-app]').waitFor({ state: 'attached' })
}
const changeLang = async (p, lang) => {
  await p.locator('.ax-language:visible').first().click()
  await p.locator('html[data-site-locale="' + lang + '"]').waitFor({ state: 'attached' })
}
async function desktop() {
  const p = await openPage()
  await go(p, '/')
  await waitForTheme(p, 'Astryx')
  await p.waitForFunction(
    () => window.motionEvents.some(([el, prop]) => el.includes('reel-product') && prop === 'transform'),
    null,
    { timeout: 4000 }
  )
  await p.waitForFunction(() => document.querySelector('.reel-product').getBoundingClientRect().width > 265)
  const heading = () =>
    p
      .locator('.s-hero__title')
      .evaluate((el) => [
        el.getBoundingClientRect().top,
        el.getBoundingClientRect().height,
        getComputedStyle(el).fontFamily,
      ])
  const initial = await heading()
  await waitForTheme(p, 'Matcha')
  await p.mouse.move(720, 290)
  await p.waitForTimeout(4700)
  assert.equal(await p.locator('.s-hero').getAttribute('data-hero-theme'), 'Matcha')
  const dots = p.locator('.s-hero__dots .astryx-pagination-dot')
  for (const [index, theme] of ['Astryx', 'Matcha', 'Butter', 'Gothic', 'Y2K'].entries()) {
    await dots.nth(index).click()
    await waitForTheme(p, theme)
    await p.waitForTimeout(850)
    assert.deepEqual(await heading(), initial, theme + ' headline changed')
    assert.equal(
      await p.evaluate(
        () =>
          getComputedStyle(document.querySelector('.reel-fill')).backgroundColor ===
          getComputedStyle(document.querySelector('.astryx-app-shell-header')).backgroundColor
      ),
      true,
      theme + ' navigation tint'
    )
    assert.equal(
      await p
        .locator('.s-hero__floating-cards img')
        .evaluateAll((els) => els.every((el) => el.complete && el.naturalWidth > 0)),
      true,
      theme + ' product images'
    )
  }
  const transitions = await p.evaluate(() => window.motionEvents)
  for (const prop of ['opacity', 'transform', 'background-color', 'color', '--hero-slide-left'])
    assert(
      transitions.some(([, key]) => key === prop),
      prop + ' transition missing'
    )
  await p.evaluate(() => scrollTo(0, 340))
  assert.deepEqual(await heading(), initial)
  await p.evaluate(() => scrollTo(0, 830))
  await p.locator('body[data-nav-mode=surface]').waitFor()
  assert(await p.evaluate(() => !!document.elementFromPoint(700, 20).closest('.astryx-app-shell-header')))
  await p.waitForFunction(() => document.querySelectorAll('.landing-tile .tpl-preview-still').length === 7)
  await p.locator('.s-discover-stage').evaluate((el) => el.scrollIntoView({ block: 'center' }))
  await p.locator('.s-discover--spread').waitFor()
  await p.waitForFunction(
    () => window.motionEvents.filter(([el, prop]) => el === 'IMG' && prop === 'transform').length === 4
  )
  await p.waitForTimeout(1450)
  assert(
    await p.locator('.s-discover-stage').evaluate((stage) => {
      const r = stage.getBoundingClientRect()
      return [...stage.querySelectorAll('.s-discover__collage img')].every((img, i) => {
        const b = img.getBoundingClientRect()
        return (
          img.naturalWidth > 0 &&
          (i % 2 ? b.right > r.right : b.left < r.left) &&
          (i > 1 ? b.bottom > r.bottom : b.top < r.top)
        )
      })
    })
  )
  await p.locator('.site-chrome-nav a[href="/themes"]').click()
  await p.locator('.themes-list').waitFor()
  assert(
    await p.evaluate(
      () =>
        !document.body.hasAttribute('data-nav-mode') &&
        !document.body.hasAttribute('data-hero-dark') &&
        !document.body.style.getPropertyValue('--landing-nav')
    )
  )
  console.log('OK entry, autoplay, hover, 5 slides, pinned nav, 7 templates, 4 moving cards and cleanup')
  await picker(p)
  await p.close()
}
async function picker(p) {
  const cards = p.locator('.themes-picker-card:visible')
  await cards.first().waitFor()
  assert.equal(await cards.count(), 6)
  for (let i = 0; i < 6; i++) {
    const card = cards.nth(i)
    await card.click()
    await p.waitForFunction(
      (i) =>
        [...document.querySelectorAll('.themes-picker-card')].filter((el) => el.offsetWidth)[i]?.dataset
          .selected === 'true',
      i,
      { timeout: 4500 }
    )
    assert.equal(await p.locator('.themes-picker-card[data-selected=true]:visible').count(), 1)
    const [gap, indicator, ring, selected] = await card.evaluate((el) => [
      el.offsetWidth - el.querySelector('.themes-picker-surface').offsetWidth,
      getComputedStyle(el.querySelector('.astryx-selectable-card__indicator')).position,
      getComputedStyle(el, '::before').boxShadow,
      el.querySelector('input').checked,
    ])
    assert(
      gap <= 2 && indicator === 'absolute' && ring.includes('inset') && selected,
      JSON.stringify([i, gap, indicator, ring, selected])
    )
  }
  console.log('OK six theme selections and full-width surfaces at', p.viewportSize().width)
}
async function narrow() {
  const p = await openPage(true)
  await go(p, '/')
  await waitForTheme(p, 'Astryx')
  await p.waitForTimeout(4700)
  assert.equal(await p.locator('.s-hero').getAttribute('data-hero-theme'), 'Astryx')
  assert.equal(await p.locator('.s-hero').evaluate((el) => getComputedStyle(el).position), 'relative')
  assert.equal(await p.locator('.s-hero__dots button:visible').count(), 5)
  const session = await p.context().newCDPSession(p)
  const swipe = async (x, y, dx, dy) => {
    for (let i = 0; i <= 5; i++)
      await session.send('Input.dispatchTouchEvent', {
        type: i ? 'touchMove' : 'touchStart',
        touchPoints: [{ x: x + (dx * i) / 5, y: y + (dy * i) / 5 }],
      })
    await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  }
  await swipe(298, 226, -178, 5)
  await waitForTheme(p, 'Matcha')
  await swipe(104, 225, 195, 2)
  await waitForTheme(p, 'Astryx')
  await swipe(201, 480, 4, -117)
  await p.waitForTimeout(520)
  assert.equal(await p.locator('.s-hero').getAttribute('data-hero-theme'), 'Astryx')
  assert(await p.evaluate(() => scrollY > 0 && document.body.scrollWidth <= innerWidth))
  await go(p, '/themes')
  await picker(p)
  await p.close()
  console.log('OK mobile manual playback, horizontal swipes and vertical scrolling')
}
async function preferences() {
  const p = await openPage(false, true)
  await go(p, '/?lang=zh')
  await waitForTheme(p, 'Astryx')
  await p.waitForTimeout(4800)
  assert.equal(await p.locator('.s-hero').getAttribute('data-hero-theme'), 'Astryx')
  await p.locator('.s-hero__dots .astryx-pagination-dot').nth(3).click()
  await waitForTheme(p, 'Gothic')
  await p.waitForTimeout(340)
  assert.equal(await p.locator('.reel-product:visible').evaluate((el) => getComputedStyle(el).opacity), '1')
  assert.deepEqual(await p.evaluate(() => window.motionEvents), [])
  await p.emulateMedia({ reducedMotion: 'no-preference' })
  await go(p, '/docs/motion?lang=zh')
  await p.getByText('缓动曲线', { exact: true }).first().waitFor({ state: 'attached' })
  const main = p.locator('main.site-main')
  const original = await main.locator('pre').allTextContents()
  const cn = await main.innerText()
  for (const s of ['持续时间', '缓动曲线', '适合使用动效的场景', '调整主题动效', '面板展开时', '手势阈值'])
    assert(cn.includes(s), s)
  assert(!/会期|放松，冷静|运动帮助|Tune动议|抛光感/.test(cn))
  const readDot = () =>
    p
      .locator('.docs-easing-dot')
      .first()
      .evaluate((el) => el.style.left)
  const a = await readDot()
  await p.waitForTimeout(995)
  assert.notEqual(await readDot(), a)
  await p.waitForFunction(() => document.querySelector('.docs-duration-fill')?.style.width === '100%')
  await changeLang(p, 'en')
  await main.getByText(/Motion serves two purposes/).waitFor()
  assert.deepEqual(await main.locator('pre').allTextContents(), original)
  await changeLang(p, 'zh-CN')
  await main.getByText(/面板展开时/).waitFor()
  assert.deepEqual(await main.locator('pre').allTextContents(), original)
  await p.emulateMedia({ reducedMotion: 'reduce' })
  await p.waitForFunction(() => document.querySelector('.docs-easing-dot')?.style.left === '100%')
  await p.waitForTimeout(1020)
  assert.equal(await readDot(), '100%')
  console.log('OK reduced motion, duration and easing animation, Chinese guide and English round trip')
  await p.close()
}
try {
  const results = await Promise.allSettled([desktop(), narrow(), preferences()])
  for (const r of results) if (r.status === 'rejected') errors.push(r.reason.stack)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
