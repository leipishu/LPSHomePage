/**
 * 拉取官方多色品牌图标（devicon 的 *-original 版本），
 * 生成 src/components/brand-icons.ts。
 *
 * 和 fetch-icons.mjs 的区别：那边是 Font Awesome 的单色路径（用 currentColor），
 * 这里是带各自 fill / 渐变的多色 SVG，直接内联渲染。
 */
import { writeFile } from 'node:fs/promises'

const CDN = 'https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons'

/** 图标名 → devicon 路径；值里的 fill 用于没有写 fill 的单色图（Rust 就是纯黑） */
const SOURCES = {
  java: { path: 'java/java-original' },
  python: { path: 'python/python-original' },
  typescript: { path: 'typescript/typescript-original' },
  vuedotjs: { path: 'vuejs/vuejs-original' },
  vite: { path: 'vitejs/vitejs-original' },
  rust: { path: 'rust/rust-original', fill: '#dea584' },
}

const entries = []

for (const [name, { path, fill }] of Object.entries(SOURCES)) {
  const res = await fetch(`${CDN}/${path}.svg`)
  if (!res.ok) throw new Error(`${name}: HTTP ${res.status}`)
  const svg = await res.text()

  const viewBox = /viewBox="([^"]+)"/.exec(svg)?.[1]
  if (!viewBox) throw new Error(`${name}: 没有 viewBox`)

  let body = svg
    .replace(/^[\s\S]*?<svg[^>]*>/, '')
    .replace(/<\/svg>\s*$/, '')
    .trim()

  // 没写 fill 的单色图补一个品牌色，否则在深色底上是一片黑
  if (fill && !/fill=/.test(body)) {
    body = body.replace(/<path /g, `<path fill="${fill}" `)
  }

  entries.push({ name, viewBox, body })
  console.log(`${name.padEnd(12)} ${viewBox}  ${(body.length / 1024).toFixed(1)} KB`)
}

const file = `// 由 scripts/fetch-brand-icons.mjs 生成，请勿手改。
// 来源：devicon（MIT），图形本身是各家商标，仅用于技能列表展示。

export interface BrandIcon {
  viewBox: string
  /** 内联 SVG 内容，含各自 fill / gradient */
  body: string
}

export const BRAND_ICONS: Record<string, BrandIcon> = {
${entries
  .map((e) => `  ${e.name}: {\n    viewBox: '${e.viewBox}',\n    body: '${e.body.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}',\n  },`)
  .join('\n')}
}
`

await writeFile('src/components/brand-icons.ts', file)
console.log(`写入 src/components/brand-icons.ts：${entries.length} 个图标`)
