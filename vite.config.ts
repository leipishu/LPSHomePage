import { readFile, readdir, mkdir, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath, URL } from 'node:url'
import { defineConfig, type Plugin } from 'vite'
import vue from '@vitejs/plugin-vue'
import { splitFrontmatter, toPlain } from './src/core/frontmatter'
import { parseNotes } from './src/core/note-parse'

const root = fileURLToPath(new URL('.', import.meta.url))

interface Entry {
  slug: string
  title: string
  date: string
  tags: string[]
  summary: string
  plain: string
  draft: boolean
}

async function readPosts(): Promise<Entry[]> {
  const dir = join(root, 'src/content/posts')
  const files = (await readdir(dir)).filter((f) => f.endsWith('.md'))
  const posts: Entry[] = []

  for (const file of files) {
    const raw = await readFile(join(dir, file), 'utf8')
    const { data, body } = splitFrontmatter(raw)
    posts.push({
      slug: file.replace(/\.md$/, ''),
      title: String(data.title ?? file),
      date: String(data.date ?? '1970-01-01'),
      tags: Array.isArray(data.tags) ? data.tags : [],
      summary: String(data.summary ?? ''),
      plain: toPlain(body),
      draft: data.draft === 'true',
    })
  }

  return posts
    .filter((post) => !post.draft)
    .sort((a, b) => (a.date === b.date ? a.slug.localeCompare(b.slug) : a.date < b.date ? 1 : -1))
}

interface AlbumEntry {
  slug: string
  title: string
  date: string
  summary: string
  count: number
}

/** 相册元数据；照片数量只用来生成描述，不参与其他逻辑 */
async function readAlbums(): Promise<AlbumEntry[]> {
  const metaDir = join(root, 'src/content/gallery')
  const photoDir = join(root, 'src/assets/gallery')
  const files = await readdir(metaDir).catch(() => [] as string[])
  const albums: AlbumEntry[] = []

  for (const file of files.filter((name) => name.endsWith('.json'))) {
    const slug = file.replace(/\.json$/, '')
    const meta = JSON.parse(await readFile(join(metaDir, file), 'utf8'))
    const local = await readdir(join(photoDir, slug)).catch(() => [] as string[])
    const count = Array.isArray(meta.photos) && meta.photos.length
      ? meta.photos.length
      : local.filter((name) => /\.(jpe?g|png|webp|avif)$/i.test(name)).length
    if (!count) continue
    albums.push({
      slug,
      title: String(meta.title ?? slug),
      date: String(meta.date ?? '1970-01-01'),
      summary: String(meta.summary ?? ''),
      count,
    })
  }

  return albums.sort((a, b) => (a.date < b.date ? 1 : -1))
}

const esc = (value: string): string =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')

const rfc822 = (iso: string): string => new Date(`${iso}T09:00:00+08:00`).toUTCString()

/**
 * 构建期产出：
 *   1. feed.xml / sitemap.xml / robots.txt
 *   2. 每条路由一份 index.html，把标题、描述、OG、canonical、JSON-LD 写进静态 HTML
 *
 * 第 2 步是必要的：SPA 运行时改 meta 只有 Google 这类会执行 JS 的爬虫能读到，
 * Twitter、微信、Slack 的预览卡片都只认静态 HTML。
 */
function blogMeta(): Plugin {
  return {
    name: 'blog-meta',
    apply: 'build',
    async closeBundle() {
      const config = JSON.parse(await readFile(join(root, 'public/config.json'), 'utf8'))
      const profile = config.profile
      const site: string = (profile.site ?? '').replace(/\/$/, '')
      if (!site) {
        this.warn('config.json 里没有 profile.site，跳过 RSS / sitemap')
        return
      }

      const posts = await readPosts()
      const notes = parseNotes(await readFile(join(root, 'src/content/notes.md'), 'utf8'))
      const albums = await readAlbums()
      const dist = join(root, 'dist')
      const template = await readFile(join(dist, 'index.html'), 'utf8')
      const stamp = new Date().toISOString()

      const url = (path: string): string => `${site}${path}`

      const head = (meta: {
        title: string
        description: string
        path: string
        type?: string
        published?: string
        tags?: string[]
        jsonld?: unknown
      }): string => {
        const canonical = url(meta.path)
        const tags = [
          `<link rel="canonical" href="${esc(canonical)}">`,
          `<meta property="og:type" content="${meta.type ?? 'website'}">`,
          `<meta property="og:site_name" content="${esc(profile.name)}">`,
          `<meta property="og:title" content="${esc(meta.title)}">`,
          `<meta property="og:description" content="${esc(meta.description)}">`,
          `<meta property="og:url" content="${esc(canonical)}">`,
          `<meta property="og:locale" content="zh_CN">`,
          `<meta name="twitter:card" content="summary">`,
          `<meta name="twitter:title" content="${esc(meta.title)}">`,
          `<meta name="twitter:description" content="${esc(meta.description)}">`,
        ]
        if (meta.published) {
          tags.push(`<meta property="article:published_time" content="${meta.published}">`)
        }
        for (const tag of meta.tags ?? []) {
          tags.push(`<meta property="article:tag" content="${esc(tag)}">`)
        }
        if (meta.jsonld) {
          tags.push(
            `<script type="application/ld+json">${JSON.stringify(meta.jsonld).replace(/</g, '\\u003c')}</script>`,
          )
        }
        return tags.join('\n    ')
      }

      const page = (meta: Parameters<typeof head>[0]): string => {
        let html = template
        html = html.replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(meta.title)}</title>`)
        html = html.replace(
          /<meta name="description" content="[^"]*">/,
          `<meta name="description" content="${esc(meta.description)}">`,
        )
        html = html.replace('</head>', `    ${head(meta)}\n  </head>`)
        return html
      }

      const write = async (path: string, html: string): Promise<void> => {
        const file = path === '/' ? join(dist, 'index.html') : join(dist, path, 'index.html')
        await mkdir(dirname(file), { recursive: true })
        await writeFile(file, html, 'utf8')
      }

      const description = `${profile.name}的个人博客：${profile.statement}`

      // 首页：覆盖根 index.html
      await write(
        '/',
        page({ title: `${profile.name} — ${profile.handle}`, description, path: '/' }),
      )

      await write(
        '/posts',
        page({ title: `文章 — ${profile.name}`, description: `共 ${posts.length} 篇`, path: '/posts' }),
      )

      await write(
        '/about',
        page({ title: `关于 — ${profile.name}`, description: profile.shortBio, path: '/about' }),
      )

      await write(
        '/notes',
        page({
          title: `动态 — ${profile.name}`,
          description: `共 ${notes.length} 条动态`,
          path: '/notes',
        }),
      )

      await write(
        '/gallery',
        page({
          title: `图片 — ${profile.name}`,
          description: `${albums.length} 个相册，共 ${albums.reduce((n, a) => n + a.count, 0)} 张照片`,
          path: '/gallery',
        }),
      )

      for (const album of albums) {
        await write(
          `/gallery/${album.slug}`,
          page({
            title: `${album.title} — ${profile.name}`,
            description: album.summary || `${album.count} 张照片`,
            path: `/gallery/${album.slug}`,
            type: 'article',
            published: album.date,
          }),
        )
      }

      await write(
        '/tags',
        page({ title: `标签 — ${profile.name}`, description: '按标签浏览文章', path: '/tags' }),
      )

      const tags = [...new Set(posts.flatMap((post) => post.tags))].sort()
      for (const tag of tags) {
        const count = posts.filter((post) => post.tags.includes(tag)).length
        await write(
          `/tags/${tag}`,
          page({
            title: `${tag} — ${profile.name}`,
            description: `标签 ${tag} 下共 ${count} 篇文章`,
            path: `/tags/${encodeURIComponent(tag)}`,
          }),
        )
      }

      for (const post of posts) {
        await write(
          `/posts/${post.slug}`,
          page({
            title: `${post.title} — ${profile.name}`,
            description: post.summary || post.plain.slice(0, 120),
            path: `/posts/${post.slug}`,
            type: 'article',
            published: post.date,
            tags: post.tags,
            jsonld: {
              '@context': 'https://schema.org',
              '@type': 'BlogPosting',
              headline: post.title,
              description: post.summary,
              datePublished: post.date,
              url: url(`/posts/${post.slug}`),
              author: { '@type': 'Person', name: profile.name, url: site },
              keywords: post.tags.join(', '),
            },
          }),
        )
      }

      // RSS
      const items = posts
        .map(
          (post) => `    <item>
      <title>${esc(post.title)}</title>
      <link>${esc(url(`/posts/${post.slug}`))}</link>
      <guid isPermaLink="true">${esc(url(`/posts/${post.slug}`))}</guid>
      <pubDate>${rfc822(post.date)}</pubDate>
      <description>${esc(post.summary || post.plain.slice(0, 160))}</description>
${post.tags.map((tag) => `      <category>${esc(tag)}</category>`).join('\n')}
    </item>`,
        )
        .join('\n')

      const feed = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${esc(profile.name)}</title>
    <link>${esc(site)}</link>
    <description>${esc(description)}</description>
    <language>zh-CN</language>
    <lastBuildDate>${new Date(stamp).toUTCString()}</lastBuildDate>
    <atom:link href="${esc(url('/feed.xml'))}" rel="self" type="application/rss+xml"/>
${items}
  </channel>
</rss>
`
      await writeFile(join(dist, 'feed.xml'), feed, 'utf8')

      // 短动态单独一份 feed：更新频繁，混进主 feed 会把文章淹掉
      const noteItems = notes
        .map(
          (note) => `    <item>
      <title>${esc(note.date)} ${esc(note.time)}</title>
      <link>${esc(url(`/notes#${note.id}`))}</link>
      <guid isPermaLink="true">${esc(url(`/notes#${note.id}`))}</guid>
      <pubDate>${rfc822(note.date)}</pubDate>
      <description>${esc(toPlain(note.body).slice(0, 200))}</description>
    </item>`,
        )
        .join('\n')

      const notesFeed = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${esc(profile.name)} · 动态</title>
    <link>${esc(url('/notes'))}</link>
    <description>${esc(profile.name)}的短动态</description>
    <language>zh-CN</language>
    <lastBuildDate>${new Date(stamp).toUTCString()}</lastBuildDate>
    <atom:link href="${esc(url('/notes.xml'))}" rel="self" type="application/rss+xml"/>
${noteItems}
  </channel>
</rss>
`
      await writeFile(join(dist, 'notes.xml'), notesFeed, 'utf8')

      // sitemap
      const entries = [
        { path: '/', priority: '1.0', lastmod: stamp.slice(0, 10) },
        { path: '/posts', priority: '0.9', lastmod: stamp.slice(0, 10) },
        { path: '/notes', priority: '0.8', lastmod: notes[0]?.date ?? stamp.slice(0, 10) },
        { path: '/gallery', priority: '0.7', lastmod: albums[0]?.date ?? stamp.slice(0, 10) },
        { path: '/tags', priority: '0.6', lastmod: stamp.slice(0, 10) },
        ...albums.map((album) => ({
          path: `/gallery/${album.slug}`,
          priority: '0.6',
          lastmod: album.date,
        })),
        { path: '/about', priority: '0.7', lastmod: stamp.slice(0, 10) },
        ...tags.map((tag) => ({
          path: `/tags/${encodeURIComponent(tag)}`,
          priority: '0.5',
          lastmod: stamp.slice(0, 10),
        })),
        ...posts.map((post) => ({ path: `/posts/${post.slug}`, priority: '0.8', lastmod: post.date })),
      ]

      const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries
  .map(
    (entry) => `  <url>
    <loc>${esc(url(entry.path))}</loc>
    <lastmod>${entry.lastmod}</lastmod>
    <priority>${entry.priority}</priority>
  </url>`,
  )
  .join('\n')}
</urlset>
`
      await writeFile(join(dist, 'sitemap.xml'), sitemap, 'utf8')

      await writeFile(
        join(dist, 'robots.txt'),
        `User-agent: *\nAllow: /\n\nSitemap: ${url('/sitemap.xml')}\n`,
        'utf8',
      )

      console.log(
        `\n[blog-meta] ${posts.length} 篇文章 / ${notes.length} 条动态 / ${albums.length} 个相册 / ${tags.length} 个标签，已生成 RSS、sitemap 与 ${entries.length} 份静态页面`,
      )
    },
  }
}

export default defineConfig({
  plugins: [vue(), blogMeta()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  build: {
    target: 'es2022',
    cssTarget: 'chrome100',
  },
})
