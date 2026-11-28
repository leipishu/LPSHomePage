/**
 * frontmatter 解析与正文统计。
 *
 * 这里刻意不依赖 Vite：构建脚本（vite.config.ts 里的 RSS / sitemap 插件）
 * 也要读同一份逻辑，所以只留纯函数。
 */

export type Frontmatter = Record<string, string | string[]>

export function splitFrontmatter(raw: string): { data: Frontmatter; body: string } {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(raw)
  if (!match) return { data: {}, body: raw }

  const data: Frontmatter = {}
  for (const line of match[1].split(/\r?\n/)) {
    const idx = line.indexOf(':')
    if (idx <= 0) continue
    const key = line.slice(0, idx).trim()
    const value = line.slice(idx + 1).trim()
    if (!key) continue

    if (value.startsWith('[') && value.endsWith(']')) {
      data[key] = value
        .slice(1, -1)
        .split(',')
        .map((item) => item.trim().replace(/^["']|["']$/g, ''))
        .filter(Boolean)
    } else {
      data[key] = value.replace(/^["']|["']$/g, '')
    }
  }

  return { data, body: raw.slice(match[0].length) }
}

export function toPlain(body: string): string {
  return body
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`[^`]*`/g, ' ')
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[#>*_~\-|]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/** 字数：中日韩按字算，西文按词算 */
export function wordCount(body: string): number {
  const text = toPlain(body)
  const cjk = (text.match(/[\u4e00-\u9fa5]/g) ?? []).length
  const words = (text.match(/[A-Za-z0-9_]+/g) ?? []).length
  return cjk + words
}

export function readingMinutes(body: string): number {
  const text = toPlain(body)
  const cjk = (text.match(/[\u4e00-\u9fa5]/g) ?? []).length
  const words = (text.match(/[A-Za-z0-9_]+/g) ?? []).length
  return Math.max(1, Math.round(cjk / 340 + words / 210))
}

/** 标题转 id：保留中英文和数字，其余去掉；空了就退回序号 */
export function slugifyHeading(text: string, index: number): string {
  const slug = text
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^\p{L}\p{N}-]/gu, '')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
  return slug || `section-${index}`
}
