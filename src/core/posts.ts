import { marked } from 'marked'

export interface TocItem {
  id: string
  text: string
  level: number
}

export interface Post {
  slug: string
  title: string
  date: string
  tags: string[]
  summary: string
  html: string
  toc: TocItem[]
  plain: string
  minutes: number
}

interface Frontmatter {
  [key: string]: string | string[]
}

function splitFrontmatter(raw: string): { data: Frontmatter; body: string } {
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

function toPlain(body: string): string {
  return body
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`[^`]*`/g, ' ')
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[#>*_~\-|]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function readingMinutes(body: string): number {
  const text = toPlain(body)
  const cjk = (text.match(/[\u4e00-\u9fa5]/g) ?? []).length
  const words = (text.match(/[A-Za-z0-9_]+/g) ?? []).length
  return Math.max(1, Math.round(cjk / 340 + words / 210))
}

/** 给 h2 / h3 加锚点，同时收集成目录 */
function withAnchors(html: string): { html: string; toc: TocItem[] } {
  const toc: TocItem[] = []
  let i = 0

  const out = html.replace(/<h([23])>(.*?)<\/h\1>/g, (_m, level: string, inner: string) => {
    i += 1
    const id = `s${i}`
    const text = inner.replace(/<[^>]+>/g, '').trim()
    toc.push({ id, text, level: Number(level) })
    return `<h${level} id="${id}">${inner}</h${level}>`
  })

  return { html: out, toc }
}

const modules = import.meta.glob('../content/posts/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>

marked.setOptions({ gfm: true, breaks: false })

const posts: Post[] = Object.entries(modules)
  .map(([path, raw]) => {
    const slug = path.split('/').pop()?.replace(/\.md$/, '') ?? ''
    const { data, body } = splitFrontmatter(raw)
    const { html, toc } = withAnchors(marked.parse(body) as string)
    return {
      slug,
      title: String(data.title ?? slug),
      date: String(data.date ?? '1970-01-01'),
      tags: Array.isArray(data.tags) ? data.tags : [],
      summary: String(data.summary ?? ''),
      html,
      toc,
      plain: toPlain(body),
      minutes: readingMinutes(body),
    }
  })
  .sort((a, b) => {
    if (a.date !== b.date) return a.date < b.date ? 1 : -1
    // 同一天发布的按 slug 排，保证顺序稳定
    return a.slug.localeCompare(b.slug)
  })

export function allPosts(): Post[] {
  return posts
}

export function findPost(slug: string): Post | undefined {
  return posts.find((post) => post.slug === slug)
}

export function allTags(): { tag: string; count: number }[] {
  const map = new Map<string, number>()
  for (const post of posts) {
    for (const tag of post.tags) map.set(tag, (map.get(tag) ?? 0) + 1)
  }
  return [...map.entries()]
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count)
}

/** 上一篇 / 下一篇：按时间倒序，prev 更新、next 更旧 */
export function neighbors(slug: string): { prev?: Post; next?: Post } {
  const i = posts.findIndex((p) => p.slug === slug)
  if (i < 0) return {}
  return { prev: posts[i - 1], next: posts[i + 1] }
}

export function filterPosts(query: string, tags: string[] = []): Post[] {
  const q = query.trim().toLowerCase()
  return posts.filter((post) => {
    if (tags.length && !tags.every((tag) => post.tags.includes(tag))) return false
    if (!q) return true
    const haystack = `${post.title} ${post.summary} ${post.tags.join(' ')} ${post.plain}`.toLowerCase()
    return haystack.includes(q)
  })
}

export function shortDate(iso: string): string {
  return iso.replace(/-/g, '.')
}

export function formatDate(iso: string): string {
  const d = new Date(`${iso}T00:00:00`)
  if (Number.isNaN(d.getTime())) return iso
  return `${d.getFullYear()} 年 ${d.getMonth() + 1} 月 ${d.getDate()} 日`
}
