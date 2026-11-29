import { existsSync } from 'node:fs'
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
  /** 封面路径，如 /covers/build-notes.jpg */
  cover: string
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
      cover: String(data.cover ?? ''),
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

      /** 社交账号，用于 Person.sameAs */
      const socialLinks: string[] = ((config.social ?? []) as { url?: string }[])
        .map((item) => item.url)
        .filter((item): item is string => Boolean(item))

      const person = {
        '@type': 'Person',
        name: profile.name,
        url: site,
        sameAs: socialLinks,
      }

      /** 站点默认分享图：拿最新一篇的封面 */
      const defaultImage = posts[0]?.cover ? url(posts[0].cover) : url('/apple-touch-icon.png')
      const defaultImageAlt = posts[0] ? `${profile.name}的博客` : profile.name

      /** 面包屑 */
      const crumbs = (items: { name: string; path: string }[]) => ({
        '@type': 'BreadcrumbList',
        itemListElement: items.map((item, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          name: item.name,
          item: url(item.path),
        })),
      })

      const head = (meta: {
        title: string
        description: string
        path: string
        type?: string
        published?: string
        tags?: string[]
        image?: string
        imageAlt?: string
        jsonld?: unknown | unknown[]
      }): string => {
        const canonical = url(meta.path)
        const image = meta.image ?? defaultImage
        const imageAlt = meta.imageAlt ?? defaultImageAlt

        const tags = [
          `<link rel="canonical" href="${esc(canonical)}">`,
          `<meta property="og:type" content="${meta.type ?? 'website'}">`,
          `<meta property="og:site_name" content="${esc(profile.name)}">`,
          `<meta property="og:title" content="${esc(meta.title)}">`,
          `<meta property="og:description" content="${esc(meta.description)}">`,
          `<meta property="og:url" content="${esc(canonical)}">`,
          `<meta property="og:locale" content="zh_CN">`,
          `<meta property="og:image" content="${esc(image)}">`,
          `<meta property="og:image:type" content="image/jpeg">`,
          `<meta property="og:image:width" content="1280">`,
          `<meta property="og:image:height" content="672">`,
          `<meta property="og:image:alt" content="${esc(imageAlt)}">`,
          `<meta name="twitter:card" content="summary_large_image">`,
          `<meta name="twitter:title" content="${esc(meta.title)}">`,
          `<meta name="twitter:description" content="${esc(meta.description)}">`,
          `<meta name="twitter:image" content="${esc(image)}">`,
          `<meta name="twitter:image:alt" content="${esc(imageAlt)}">`,
        ]
        if (meta.published) {
          tags.push(`<meta property="article:published_time" content="${meta.published}">`)
        }
        for (const tag of meta.tags ?? []) {
          tags.push(`<meta property="article:tag" content="${esc(tag)}">`)
        }
        if (meta.jsonld) {
          const graph = Array.isArray(meta.jsonld) ? meta.jsonld : [meta.jsonld]
          const payload = { '@context': 'https://schema.org', '@graph': graph }
          tags.push(
            `<script type="application/ld+json">${JSON.stringify(payload).replace(/</g, '\\u003c')}</script>`,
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

      // 标签按篇数排序，取前几个写进列表页描述
      const tagCounts = [...posts
        .reduce((map, post) => {
          for (const tag of post.tags) map.set(tag, (map.get(tag) ?? 0) + 1)
          return map
        }, new Map<string, number>())]
        .map(([tag, count]) => ({ tag, count }))
        .sort((a, b) => b.count - a.count)
      const tags = tagCounts.map((item) => item.tag).sort()
      const topTags = tagCounts.slice(0, 4).map((item) => item.tag).join('、')
      const photoTotal = albums.reduce((sum, album) => sum + album.count, 0)

      // 首页：WebSite（带站内搜索）+ 作者
      await write(
        '/',
        page({
          title: `${profile.name} — ${profile.handle}`,
          description,
          path: '/',
          jsonld: [
            {
              '@type': 'WebSite',
              name: profile.name,
              url: site,
              inLanguage: 'zh-CN',
              description,
              publisher: person,
              potentialAction: {
                '@type': 'SearchAction',
                target: {
                  '@type': 'EntryPoint',
                  urlTemplate: url('/posts?q={search_term_string}'),
                },
                'query-input': 'required name=search_term_string',
              },
            },
            person,
          ],
        }),
      )

      // 文章列表
      await write(
        '/posts',
        page({
          title: `文章 — ${profile.name}`,
          description: `${profile.name}的全部文章，共 ${posts.length} 篇，涉及 ${topTags} 等主题：Minecraft 模组开发、前端工程与工具实践。`,
          path: '/posts',
          jsonld: [
            {
              '@type': 'CollectionPage',
              name: `文章 — ${profile.name}`,
              url: url('/posts'),
              inLanguage: 'zh-CN',
              isPartOf: { '@type': 'WebSite', url: site },
            },
            crumbs([
              { name: '首页', path: '/' },
              { name: '文章', path: '/posts' },
            ]),
          ],
        }),
      )

      await write(
        '/about',
        page({
          title: `关于 — ${profile.name}`,
          description: profile.shortBio,
          path: '/about',
          jsonld: [
            {
              '@type': 'AboutPage',
              name: `关于 — ${profile.name}`,
              url: url('/about'),
              inLanguage: 'zh-CN',
              mainEntity: person,
            },
            person,
          ],
        }),
      )

      await write(
        '/notes',
        page({
          title: `动态 — ${profile.name}`,
          description: `${profile.name}的短动态：开发进展、折腾记录和随手笔记，共 ${notes.length} 条。`,
          path: '/notes',
          jsonld: [
            {
              '@type': 'CollectionPage',
              name: `动态 — ${profile.name}`,
              url: url('/notes'),
              inLanguage: 'zh-CN',
            },
            crumbs([
              { name: '首页', path: '/' },
              { name: '动态', path: '/notes' },
            ]),
          ],
        }),
      )

      await write(
        '/gallery',
        page({
          title: `图片 — ${profile.name}`,
          description: `${profile.name}的照片集：${albums.length} 个相册，共 ${photoTotal} 张照片。`,
          path: '/gallery',
          jsonld: [
            {
              '@type': 'CollectionPage',
              name: `图片 — ${profile.name}`,
              url: url('/gallery'),
              inLanguage: 'zh-CN',
            },
            crumbs([
              { name: '首页', path: '/' },
              { name: '图片', path: '/gallery' },
            ]),
          ],
        }),
      )

      for (const album of albums) {
        await write(
          `/gallery/${album.slug}`,
          page({
            title: `${album.title} — ${profile.name}`,
            description: album.summary || `《${album.title}》相册，共 ${album.count} 张照片。`,
            path: `/gallery/${album.slug}`,
            type: 'article',
            published: album.date,
            imageAlt: album.title,
            jsonld: [
              {
                '@type': 'CollectionPage',
                name: album.title,
                url: url(`/gallery/${album.slug}`),
                datePublished: album.date,
                inLanguage: 'zh-CN',
              },
              crumbs([
                { name: '首页', path: '/' },
                { name: '图片', path: '/gallery' },
                { name: album.title, path: `/gallery/${album.slug}` },
              ]),
            ],
          }),
        )
      }

      await write(
        '/tags',
        page({
          title: `标签 — ${profile.name}`,
          description: `按标签浏览${profile.name}的文章，共 ${tags.length} 个标签：${tagCounts.slice(0, 6).map((item) => item.tag).join('、')}。`,
          path: '/tags',
          jsonld: [
            {
              '@type': 'CollectionPage',
              name: `标签 — ${profile.name}`,
              url: url('/tags'),
              inLanguage: 'zh-CN',
            },
            crumbs([
              { name: '首页', path: '/' },
              { name: '标签', path: '/tags' },
            ]),
          ],
        }),
      )

      for (const tag of tags) {
        const tagged = posts.filter((post) => post.tags.includes(tag))
        const tagPath = `/tags/${encodeURIComponent(tag)}`
        // 目录名用解码后的标签：托管方会先把 URL 解码再找文件，
        // 写成 %E5%89%8D%E7%AB%AF 这种字面目录，线上请求 /tags/前端 会 404。
        // canonical、sitemap、JSON-LD 里仍然是编码后的地址。
        await write(
          `/tags/${tag}`,
          page({
            title: `${tag} — ${profile.name}`,
            description: `标签「${tag}」下的 ${tagged.length} 篇文章：${tagged
              .slice(0, 2)
              .map((post) => post.title)
              .join('、')}。`,
            path: tagPath,
            jsonld: [
              {
                '@type': 'CollectionPage',
                name: `${tag} — ${profile.name}`,
                url: url(tagPath),
                inLanguage: 'zh-CN',
              },
              crumbs([
                { name: '首页', path: '/' },
                { name: '标签', path: '/tags' },
                { name: tag, path: tagPath },
              ]),
            ],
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
            image: post.cover ? url(post.cover) : undefined,
            imageAlt: post.title,
            jsonld: [
              {
                '@type': 'BlogPosting',
                headline: post.title,
                description: post.summary,
                datePublished: post.date,
                url: url(`/posts/${post.slug}`),
                inLanguage: 'zh-CN',
                image: post.cover
                  ? { '@type': 'ImageObject', url: url(post.cover), width: 1280, height: 672 }
                  : undefined,
                author: person,
                publisher: person,
                mainEntityOfPage: { '@type': 'WebPage', '@id': url(`/posts/${post.slug}`) },
                keywords: post.tags.join(', '),
              },
              crumbs([
                { name: '首页', path: '/' },
                { name: '文章', path: '/posts' },
                { name: post.title, path: `/posts/${post.slug}` },
              ]),
            ],
          }),
        )
      }

      // 404：Vercel 对未知路径返回它，状态码 404，别让搜索引擎把无效地址当有效页
      const notFound = page({
        title: `页面不存在 — ${profile.name}`,
        description: '这个地址没有对应的内容，可能已经改名或删掉了。',
        path: '/404',
      })
        .replace(/<link rel="canonical"[^>]*>\s*/, '')
        .replace('</head>', '    <meta name="robots" content="noindex">\n  </head>')
      await writeFile(join(dist, '404.html'), notFound, 'utf8')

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

      // sitemap：lastmod 用内容自身的日期，而不是构建时间
      const newestPost = posts[0]?.date ?? stamp.slice(0, 10)
      const entries = [
        { path: '/', priority: '1.0', lastmod: newestPost },
        { path: '/posts', priority: '0.9', lastmod: newestPost },
        { path: '/notes', priority: '0.8', lastmod: notes[0]?.date ?? newestPost },
        { path: '/gallery', priority: '0.7', lastmod: albums[0]?.date ?? newestPost },
        { path: '/tags', priority: '0.6', lastmod: newestPost },
        ...albums.map((album) => ({
          path: `/gallery/${album.slug}`,
          priority: '0.6',
          lastmod: album.date,
        })),
        { path: '/about', priority: '0.7', lastmod: newestPost },
        ...tagCounts.map((item) => ({
          path: `/tags/${encodeURIComponent(item.tag)}`,
          priority: '0.5',
          lastmod: posts.find((post) => post.tags.includes(item.tag))?.date ?? newestPost,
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

/**
 * `vite preview` 也要返回构建期写好的那批静态页。
 *
 * 预览默认按 SPA 处理：任何路径都回退根 index.html，于是本地看到的标题、
 * OG、canonical、JSON-LD 全是首页那一份，和 Vercel 上对不上，也就没法在
 * 本地验证预渲染。这里按 vercel.json 的规则重放一遍：命中 dist 里对应
 * 目录就返回那一份，没命中就返回 404.html 并带上 404 状态码。
 */
function previewRoutes(): Plugin {
  const dist = join(root, 'dist')
  return {
    name: 'blog-preview-routes',
    configurePreviewServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const [rawPath] = (req.url ?? '/').split('?')
        // 带扩展名的是静态资源，交给后面的中间件
        if (/\.[^/]+$/.test(rawPath)) return next()

        let file: string
        try {
          // 结尾斜杠与线上一致：/posts/x/ 当 /posts/x 处理
          const path = rawPath.length > 1 ? rawPath.replace(/\/+$/, '') : rawPath
          file = join(dist, decodeURIComponent(path), 'index.html')
        } catch {
          return next()
        }

        const hit = file.startsWith(dist) && existsSync(file)
        const target = hit ? file : join(dist, '404.html')
        if (!existsSync(target)) return next()

        try {
          res.statusCode = hit ? 200 : 404
          res.setHeader('Content-Type', 'text/html; charset=utf-8')
          res.end(await readFile(target, 'utf8'))
        } catch {
          next()
        }
      })
    },
  }
}

export default defineConfig({
  plugins: [vue(), blogMeta(), previewRoutes()],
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
