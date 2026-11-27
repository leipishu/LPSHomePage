/**
 * 从 Font Awesome Free 6 拉取用到的图标，生成 src/components/icons.ts。
 * 内联 SVG，不引 CDN，也不依赖 webfont。
 *
 * 图标版权：Font Awesome Free (CC BY 4.0)，见 https://fontawesome.com/license/free
 *
 * 只在增删图标时手动跑：node scripts/fetch-icons.mjs
 */
import { writeFile } from 'node:fs/promises'

const VERSION = '6.5.2'
const BASE = `https://cdn.jsdelivr.net/npm/@fortawesome/fontawesome-free@${VERSION}/svgs`

const SOLID = [
  'sun',
  'moon',
  'magnifying-glass',
  'tag',
  'clock',
  'arrow-left',
  'arrow-right',
  'arrow-up',
  'arrow-up-right-from-square',
  'copy',
  'check',
  'code',
  'user',
  'house',
  'list-ul',
  'xmark',
]

const BRANDS = ['github']

async function grab(style, name) {
  const res = await fetch(`${BASE}/${style}/${name}.svg`)
  if (!res.ok) throw new Error(`${style}/${name}: HTTP ${res.status}`)
  const svg = await res.text()
  const viewBox = /viewBox="([^"]+)"/.exec(svg)?.[1] ?? '0 0 512 512'
  const d = [...svg.matchAll(/<path[^>]*\sd="([^"]+)"/g)].map((m) => m[1]).join(' ')
  if (!d) throw new Error(`${style}/${name}: 没有解析到路径`)
  return { viewBox, d }
}

const entries = []
for (const name of SOLID) entries.push([name, await grab('solid', name)])
for (const name of BRANDS) entries.push([name, await grab('brands', name)])

const body = entries
  .map(([name, { viewBox, d }]) => `  ${JSON.stringify(name)}: {\n    viewBox: '${viewBox}',\n    d: '${d}',\n  },`)
  .join('\n')

const out = `// 由 scripts/fetch-icons.mjs 生成，请勿手改。
// 图标来自 Font Awesome Free ${VERSION}（CC BY 4.0）https://fontawesome.com/license/free

export interface IconDef {
  viewBox: string
  d: string
}

export const ICONS: Record<string, IconDef> = {
${body}
}

export type IconName = keyof typeof ICONS
`

await writeFile('src/components/icons.ts', out, 'utf8')
console.log(`写入 src/components/icons.ts：${entries.length} 个图标，${(out.length / 1024).toFixed(1)} KB`)
