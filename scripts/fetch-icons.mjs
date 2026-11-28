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
  'terminal',
  'paintbrush',
  'gamepad',
  'code',
  'user',
  'house',
  'list-ul',
  'xmark',
  'book',
  'cube',
  'circle-info',
  'lightbulb',
  'circle-exclamation',
  'triangle-exclamation',
  'fire',
  'images',
  'chevron-left',
  'chevron-right',
  'expand',
  'pen-nib',
  'table-cells-large',
]

const BRANDS = ['github', 'java', 'bilibili']

/** Simple Icons 上的技术标志（CC0），Font Awesome 没有这几个 */
const SIMPLE = ['rust', 'python', 'typescript', 'vite', 'vuedotjs', 'modrinth', 'curseforge']

async function grab(style, name) {
  const res = await fetch(`${BASE}/${style}/${name}.svg`)
  if (!res.ok) throw new Error(`${style}/${name}: HTTP ${res.status}`)
  const svg = await res.text()
  const viewBox = /viewBox="([^"]+)"/.exec(svg)?.[1] ?? '0 0 512 512'
  const d = [...svg.matchAll(/<path[^>]*\sd="([^"]+)"/g)].map((m) => m[1]).join(' ')
  if (!d) throw new Error(`${style}/${name}: 没有解析到路径`)
  return { viewBox, d }
}

async function grabSimple(slug) {
  const res = await fetch(`https://cdn.simpleicons.org/${slug}`)
  if (!res.ok) throw new Error(`simple/${slug}: HTTP ${res.status}`)
  const svg = await res.text()
  const viewBox = /viewBox="([^"]+)"/.exec(svg)?.[1] ?? '0 0 24 24'
  const d = [...svg.matchAll(/<path[^>]*\sd="([^"]+)"/g)].map((m) => m[1]).join(' ')
  if (!d) throw new Error(`simple/${slug}: 没有解析到路径`)
  return { viewBox, d }
}

/** 手绘：苦力怕的脸，8×8 像素格，四周留一格边距 */
const CUSTOM = {
  minecraft: {
    viewBox: '1.5 1.5 7 7',
    d: 'M2 2h2v1h-2zM6 2h2v1h-2zM2 3h2v1h-2zM6 3h2v1h-2zM4 4h2v1h-2zM3 5h4v1h-4zM3 6h1v1h-1zM6 6h1v1h-1zM3 7h1v1h-1zM6 7h1v1h-1z',
  },
}

const entries = []
for (const name of SOLID) entries.push([name, await grab('solid', name)])
for (const name of BRANDS) entries.push([name, await grab('brands', name)])
for (const name of SIMPLE) entries.push([name, await grabSimple(name)])
for (const [name, def] of Object.entries(CUSTOM)) entries.push([name, def])

const body = entries
  .map(([name, { viewBox, d }]) => `  ${JSON.stringify(name)}: {\n    viewBox: '${viewBox}',\n    d: '${d}',\n  },`)
  .join('\n')

const out = `// 由 scripts/fetch-icons.mjs 生成，请勿手改。
// 图标来自 Font Awesome Free ${VERSION}（CC BY 4.0）https://fontawesome.com/license/free
// 技术标志来自 Simple Icons（CC0）https://simpleicons.org；minecraft 为手绘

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
