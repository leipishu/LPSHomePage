import { asset } from './env'
import { renderMarkdown } from './markdown'
import thumbManifest from '../content/thumbs.json'

/**
 * 图片集。
 *
 * 每个相册一份 `src/content/gallery/<slug>.json`：
 *   - 照片写在 `photos` 里，可以指向本地文件（`file`）或外链（`url`）；
 *   - 不写 `photos` 就自动收集 `src/assets/gallery/<slug>/` 下的图片，
 *     文件名 `01-说明.jpg` 的破折号后面当标题。
 *
 * 之所以用 JSON 而不是 frontmatter：每张图要带说明、时间这些字段，
 * 摊平成 `key: value` 会很难读。
 */

export interface Photo {
  /** 原图地址，只用于「下载原图」 */
  src: string
  /** 网格用的缩略图（本地 WebP，约 25KB） */
  thumb: string
  /** 看图器用的预览图（本地 WebP，约 90KB） */
  view: string
  /** 原图像素尺寸，清单里带的，不用等图加载 */
  width: number
  height: number
  /** 一句话标题，显示在看图器顶部 */
  caption: string
  /** 长说明，显示在右侧信息栏 */
  description: string
  /** 拍摄 / 生成时间，`YYYY-MM-DD HH:mm` */
  taken: string
  /** 原始文件名，信息栏里显示 */
  name: string
  /** 外链图不能强制下载，按钮文案要区分 */
  remote: boolean
}

export interface Album {
  slug: string
  title: string
  date: string
  summary: string
  html: string
  photos: Photo[]
}

interface PhotoMeta {
  file?: string
  url?: string
  caption?: string
  description?: string
  taken?: string
}

interface AlbumMeta {
  title?: string
  date?: string
  summary?: string
  body?: string
  photos?: PhotoMeta[]
}

const metas = import.meta.glob('../content/gallery/*.json', {
  import: 'default',
  eager: true,
}) as Record<string, AlbumMeta>

const files = import.meta.glob(
  '../assets/gallery/**/*.{jpg,jpeg,png,webp,avif}',
  { query: '?url', import: 'default', eager: true },
) as Record<string, string>

/** `01-街灯刚亮.jpg` → `街灯刚亮`；没有前缀就整段当标题 */
function captionOf(name: string): string {
  const stem = name.replace(/\.[^.]+$/, '')
  const m = /^\d+[-_\s]+(.+)$/.exec(stem)
  return (m ? m[1] : stem).replace(/[-_]+/g, ' ').trim()
}

function nameOf(path: string): string {
  return (path.split('/').pop() ?? '').split('?')[0]
}

/**
 * 缩略图清单，由 `scripts/gen-thumbs.py` 生成。
 *
 * 键是原图地址，值里两档 WebP 都是站内静态文件。查不到就退回原图——
 * 新加的照片在跑过 `pnpm gen:thumbs` 之前会走这条路，功能不受影响，只是慢。
 */
interface Media {
  thumb: string
  view: string
  w?: number
  h?: number
}

const media = thumbManifest as Record<string, Media>

function mediaOf(
  src: string,
  /** 清单里的键：外链是原图地址，本地文件是 `local:<相册>/<文件名>` */
  key = src,
): Pick<Photo, 'thumb' | 'view' | 'width' | 'height'> {
  const hit = media[key] ?? media[src]
  if (!hit) {
    if (import.meta.env.DEV) {
      console.warn(`[gallery] 缺少缩略图：${key}，先跑 pnpm gen:thumbs`)
    }
    return { thumb: src, view: src, width: 0, height: 0 }
  }
  return {
    thumb: asset(hit.thumb),
    view: asset(hit.view),
    width: hit.w ?? 0,
    height: hit.h ?? 0,
  }
}

function albumPhotos(slug: string, meta: AlbumMeta): Photo[] {
  const local = Object.entries(files)
    .filter(([path]) => path.startsWith(`../assets/gallery/${slug}/`))
    .sort(([a], [b]) => a.localeCompare(b, undefined, { numeric: true }))

  // 没有显式清单：整目录按文件名顺序收进来
  if (!meta.photos?.length) {
    return local.map(([path, src]) => ({
      src,
      ...mediaOf(src, `local:${slug}/${nameOf(path)}`),
      caption: captionOf(nameOf(path)),
      description: '',
      taken: '',
      name: nameOf(path),
      remote: false,
    }))
  }

  const byName = new Map(local.map(([path, src]) => [nameOf(path), src]))

  return meta.photos
    .map((item): Photo | null => {
      const name = item.file ?? (item.url ? nameOf(item.url) : '')
      const src = item.url ?? byName.get(item.file ?? '')
      if (!src) return null
      return {
        src,
        ...mediaOf(src, item.url ? src : `local:${slug}/${item.file}`),
        caption: item.caption ?? (item.file ? captionOf(item.file) : ''),
        description: item.description ?? '',
        taken: item.taken ?? '',
        name,
        remote: Boolean(item.url),
      }
    })
    .filter((photo): photo is Photo => photo !== null)
}

const albums: Album[] = Object.entries(metas)
  .map(([path, meta]) => {
    const slug = (path.split('/').pop() ?? '').replace(/\.json$/, '')
    return {
      slug,
      title: meta.title ?? slug,
      date: meta.date ?? '1970-01-01',
      summary: meta.summary ?? '',
      html: meta.body ? renderMarkdown(meta.body) : '',
      photos: albumPhotos(slug, meta),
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
