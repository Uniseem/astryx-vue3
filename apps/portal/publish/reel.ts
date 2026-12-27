import { HOME_THEMES } from '../data/homeThemes'
const fonts: Record<string, Record<string, number[]>> = {
  Matcha: { 'DM Sans': [400, 500, 600], 'Playwrite US Trad': [600] },
  Butter: { Outfit: [400, 500, 600, 700] },
  Gothic: { Fustat: [400, 500, 600, 700] },
  Y2K: { Poppins: [400, 500, 600] },
}
const warmed = new Set<string>()
export function warmSlide(index: number) {
  const slide = HOME_THEMES[(index + HOME_THEMES.length) % HOME_THEMES.length]!
  if (warmed.has(slide.label)) return
  warmed.add(slide.label)
  for (const [family, weights] of Object.entries(fonts[slide.label] || {})) {
    for (const weight of weights) void document.fonts.load(`${weight} 1rem "${family}"`).catch(() => {})
  }
  for (const { image } of [slide.main, slide.feature, slide.mini]) {
    if (!image) continue
    const photo = new Image()
    photo.decoding = 'async'
    photo.src = image
    void photo.decode().catch(() => {})
  }
}
export function prewarmHeroPhotos() {
  const warm = () => HOME_THEMES.forEach((_, i) => warmSlide(i))
  if (window.requestIdleCallback) {
    const id = window.requestIdleCallback(warm, { timeout: 2200 })
    return () => window.cancelIdleCallback(id)
  }
  const id = window.setTimeout(warm, 200)
  return () => window.clearTimeout(id)
}
