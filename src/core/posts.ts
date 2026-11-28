import {
  readingMinutes,
  wordCount,
  slugifyHeading,
  splitFrontmatter,
  toPlain,
} from './frontmatter'
import { asset } from './env'
import { renderMarkdown } from './markdown'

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
  /** 封面地址；没写就用渐变占位 */
  cover: string
  html: string
  toc: TocItem[]
  plain: string
  minutes: number
  /** 字数：中日韩按字算，其余按词算 */
  words: number
}

/** 给 h2 / h3 加锚点，同时收集成目录 */
function withAnchors(html: string): { html: string; toc: TocItem[] } {
  const toc: TocItem[] = []
  const used = new Map<string, number>()
  let i = 0

  const out = html.replace(/<h([23])>(.*?)<\/h\1>/g, (_m, level: string, inner: string) => {
    i += 1
    const text = inner.replace(/<[^>]+>/g, '').trim()
    const base = slugifyHeading(text, i)
    const seen = used.get(base) ?? 0
    used.set(base, seen + 1)
    const id = seen ? `${base}-${seen + 1}` : base
    toc.push({ id, text, level: Number(level) })
    const anchor = `<a class="heading-anchor" href="#${id}" aria-label="${text}">#</a>`
    return `<h${level} id="${id}">${anchor}${inner}</h${level}>`
  })

  return { html: out, toc }
}

const modules = import.meta.glob('../content/posts/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>

const posts: Post[] = Object.entries(modules)
  .map(([path, raw]) => {
    const slug = path.split('/').pop()?.replace(/\.md$/, '') ?? ''
    const { data, body } = splitFrontmatter(raw)
    // 草稿只在开发时可见
    if (data.draft === 'true' && import.meta.env.PROD) return null
    const { html, toc } = withAnchors(renderMarkdown(body))
    return {
      slug,
      title: String(data.title ?? slug),
      date: String(data.date ?? '1970-01-01'),
      tags: Array.isArray(data.tags) ? data.tags : [],
      summary: String(data.summary ?? ''),
      cover: data.cover ? asset(String(data.cover)) : '',
      html,
      toc,
      plain: toPlain(body),
      minutes: readingMinutes(body),
      words: wordCount(body),
    }
  })
  .filter((post): post is Post => post !== null)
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

/** 多标签是并集：命中任意一个就算，不是要求同时包含 */
export function filterPosts(query: string, tags: string[] = []): Post[] {
  const q = query.trim().toLowerCase()
  return posts.filter((post) => {
    if (tags.length && !tags.some((tag) => post.tags.includes(tag))) return false
    if (!q) return true
    const haystack = `${post.title} ${post.summary} ${post.tags.join(' ')} ${post.plain}`.toLowerCase()
    return haystack.includes(q)
  })
}

/** 相关文章：标签重叠越多越靠前，同分按时间 */
export function relatedPosts(slug: string, limit = 3): Post[] {
  const current = findPost(slug)
  if (!current) return []
  return posts
    .filter((post) => post.slug !== slug)
    .map((post) => ({
      post,
      score: post.tags.filter((tag) => current.tags.includes(tag)).length,
    }))
    .filter((item) => item.score > 0)
    .sort((a, b) => (b.score !== a.score ? b.score - a.score : a.post.date < b.post.date ? 1 : -1))
    .slice(0, limit)
    .map((item) => item.post)
}

export function postsByTag(tag: string): Post[] {
  return posts.filter((post) => post.tags.includes(tag))
}

export function shortDate(iso: string): string {
  return iso.replace(/-/g, '.')
}

export function formatDate(iso: string): string {
  const d = new Date(`${iso}T00:00:00`)
  if (Number.isNaN(d.getTime())) return iso
  return `${d.getFullYear()} 年 ${d.getMonth() + 1} 月 ${d.getDate()} 日`
}
