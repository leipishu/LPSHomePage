import { hasFinePointer } from '@/core/env'

function svgURI(body: string, w: number, h: number): string {
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`
}

/** 用主题色重画整套光标，切换主题时自动刷新 */
export function startThemedCursor(): void {
  if (!hasFinePointer()) return

  const root = document.documentElement

  function refresh(): void {
    const style = getComputedStyle(root)
    const accent = style.getPropertyValue('--accent').trim() || '#7ee787'
    const bg = style.getPropertyValue('--bg').trim() || '#05070a'
    const link = style.getPropertyValue('--link').trim() || '#58a6ff'

    const def = `${svgURI(
      `<path d="M3 1.5 L3 17.5 L7 13.5 L9.8 19.8 L12.3 18.7 L9.4 12.3 L15.5 12.3 Z" fill="${bg}" stroke="${accent}" stroke-width="1.3" stroke-linejoin="round" stroke-linecap="round"/>` +
        `<path d="M5.2 5 L5.2 12.5 L7.4 10.4 L9.4 14.8" fill="none" stroke="${accent}" stroke-width="0.6" opacity="0.55"/>`,
      22,
      22,
    )} 3 1.5, auto`

    const pointer = `${svgURI(
      `<path d="M5 8.5 L5 5 L8.5 5" fill="none" stroke="${accent}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>` +
        `<path d="M13.5 5 L17 5 L17 8.5" fill="none" stroke="${accent}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>` +
        `<path d="M17 13.5 L17 17 L13.5 17" fill="none" stroke="${accent}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>` +
        `<path d="M8.5 17 L5 17 L5 13.5" fill="none" stroke="${accent}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>` +
        `<circle cx="11" cy="11" r="1.8" fill="${accent}"/>`,
      22,
      22,
    )} 11 11, pointer`

    const text = `${svgURI(
      `<path d="M9 3.5 L9 18.5" stroke="${accent}" stroke-width="1.5" stroke-linecap="round"/>` +
        `<path d="M6 3.5 L12 3.5" stroke="${accent}" stroke-width="1.5" stroke-linecap="round"/>` +
        `<path d="M6 18.5 L12 18.5" stroke="${accent}" stroke-width="1.5" stroke-linecap="round"/>` +
        `<circle cx="9" cy="11" r="0.9" fill="${accent}" opacity="0.6"/>`,
      18,
      22,
    )} 9 11, text`

    const grab = `${svgURI(
      `<rect x="9.2" y="9.2" width="3.6" height="3.6" rx="0.8" fill="${accent}"/>` +
        `<circle cx="11" cy="11" r="6.5" fill="none" stroke="${link}" stroke-width="1.1" opacity="0.75"/>`,
      22,
      22,
    )} 11 11, grab`

    const grabbing = `${svgURI(
      `<rect x="9.4" y="9.4" width="3.2" height="3.2" rx="0.6" fill="${accent}"/>` +
        `<circle cx="11" cy="11" r="5.5" fill="none" stroke="${accent}" stroke-width="1.3"/>` +
        `<circle cx="11" cy="11" r="8.5" fill="none" stroke="${accent}" stroke-width="0.9" opacity="0.55" stroke-dasharray="2 3"/>`,
      22,
      22,
    )} 11 11, grabbing`

    const ns = `${svgURI(
      `<path d="M11 3 L11 19" stroke="${accent}" stroke-width="1.6" stroke-linecap="round"/>` +
        `<path d="M7 6 L11 2 L15 6" fill="none" stroke="${accent}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>` +
        `<path d="M7 16 L11 20 L15 16" fill="none" stroke="${accent}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>`,
      22,
      22,
    )} 11 11, ns-resize`

    const ew = `${svgURI(
      `<path d="M3 11 L19 11" stroke="${accent}" stroke-width="1.6" stroke-linecap="round"/>` +
        `<path d="M6 7 L2 11 L6 15" fill="none" stroke="${accent}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>` +
        `<path d="M16 7 L20 11 L16 15" fill="none" stroke="${accent}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>`,
      22,
      22,
    )} 11 11, ew-resize`

    const nwse = `${svgURI(
      `<path d="M4 4 L18 18" stroke="${accent}" stroke-width="1.4" opacity="0.7"/>` +
        `<path d="M4 4 L4 9 M4 4 L9 4" stroke="${accent}" stroke-width="1.6" stroke-linecap="round"/>` +
        `<path d="M18 18 L18 13 M18 18 L13 18" stroke="${accent}" stroke-width="1.6" stroke-linecap="round"/>`,
      22,
      22,
    )} 11 11, nwse-resize`

    const nesw = `${svgURI(
      `<path d="M18 4 L4 18" stroke="${accent}" stroke-width="1.4" opacity="0.7"/>` +
        `<path d="M18 4 L18 9 M18 4 L13 4" stroke="${accent}" stroke-width="1.6" stroke-linecap="round"/>` +
        `<path d="M4 18 L4 13 M4 18 L9 18" stroke="${accent}" stroke-width="1.6" stroke-linecap="round"/>`,
      22,
      22,
    )} 11 11, nesw-resize`

    root.style.setProperty('--cursor-default', def)
    root.style.setProperty('--cursor-pointer', pointer)
    root.style.setProperty('--cursor-text', text)
    root.style.setProperty('--cursor-grab', grab)
    root.style.setProperty('--cursor-grabbing', grabbing)
    root.style.setProperty('--cursor-resize', nwse)
    root.style.setProperty('--cursor-resize-n', ns)
    root.style.setProperty('--cursor-resize-s', ns)
    root.style.setProperty('--cursor-resize-e', ew)
    root.style.setProperty('--cursor-resize-w', ew)
    root.style.setProperty('--cursor-resize-ne', nesw)
    root.style.setProperty('--cursor-resize-nw', nwse)
    root.style.setProperty('--cursor-resize-se', nwse)
    root.style.setProperty('--cursor-resize-sw', nesw)
  }

  refresh()
  new MutationObserver(refresh).observe(root, {
    attributes: true,
    attributeFilter: ['data-theme'],
  })
}
