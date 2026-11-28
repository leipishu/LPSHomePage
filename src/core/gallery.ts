import { splitFrontmatter } from './frontmatter'
import { renderMarkdown } from './markdown'

/**
 * 图片集。
 *
 * 元数据放 `src/content/gallery/<slug>.md`，照片放 `src/assets/gallery/<slug>/`。
 * 文件名约定 `01-说明.jpg`：数字前缀用来排序，破折号后面那段当说明；
 * 只有 `01.jpg` 这种没有说明也照常显示。
 */

export interface Photo {
  src: string
  caption: string
}

export interface Album {
  slug: string
  title: string
  date: string
  summary: string
  html: string
  photos: Photo[]
}

const metas = import.meta.glob('../content/gallery/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>

const files = import.meta.glob(
  '../assets/gallery/**/*.{jpg,jpeg,png,webp,avif}',
  { query: '?url', import: 'default', eager: true },
) as Record<string, string>

/** `01-街灯刚亮.jpg` → `街灯刚亮`；没有前缀就整段当说明 */
function captionOf(path: string): string {
  const name = path.split('/').pop() ?? ''
  const stem = name.replace(/\.[^.]+$/, '')
  const m = /^\d+[-_\s]+(.+)$/.exec(stem)
  return (m ? m[1] : stem).replace(/[-_]+/g, ' ').trim()
}

function photosOf(slug: string): Photo[] {
  return Object.entries(files)
    .filter(([path]) => path.startsWith(`../assets/gallery/${slug}/`))
    .sort(([a], [b]) => a.localeCompare(b, undefined, { numeric: true }))
    .map(([path, src]) => ({ src, caption: captionOf(path) }))
}

const albums: Album[] = Object.entries(metas)
  .map(([path, raw]) => {
    const { data, body } = splitFrontmatter(raw)
    const slug = (path.split('/').pop() ?? '').replace(/\.md$/, '')
    return {
      slug,
      title: String(data.title ?? slug),
      date: String(data.date ?? '1970-01-01'),
      summary: String(data.summary ?? ''),
      html: renderMarkdown(body),
      photos: photosOf(slug),
    }
  })
  .filter((album) => album.photos.length > 0)
  .sort((a, b) => (a.date === b.date ? a.slug.localeCompare(b.slug) : a.date < b.date ? 1 : -1))

export function allAlbums(): Album[] {
  return albums
}

export function findAlbum(slug: string): Album | undefined {
  return albums.find((album) => album.slug === slug)
}

export function totalPhotos(): number {
  return albums.reduce((sum, album) => sum + album.photos.length, 0)
}
