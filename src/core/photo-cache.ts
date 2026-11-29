/**
 * 图片缓存。
 *
 * 看图器里显示的是本地预览图（`/img/view/*.webp`，约 90KB），不是图床原图。
 * 浏览器 HTTP 缓存已经够快，这里再单独存一份 Cache Storage，好处是：
 *   - 命中直接读本地，连 304 往返都省了，翻回看过的图是零延迟；
 *   - 总大小超过预算时，按「最久没用」删，不会无限涨。
 *
 * 只缓存真正看过的图。网格里的缩略图是同源静态文件、带长缓存头，
 * 交给浏览器就行，没必要再占一份配额。
 */

const CACHE_NAME = 'photos-v2'
/** v1 存的是几 MB 的原图，换了预览图之后整份作废 */
const LEGACY_CACHE = 'photos-v1'
/** 上限 120MB：按 90KB 一张算，够存一千三百多张 */
const BUDGET = 120 * 1024 * 1024
const INDEX_KEY = 'leipishu:photo-cache'

/** 同一张图正在下载时复用同一个 Promise，避免预取和正片重复请求 */
const inflight = new Map<string, Promise<Blob | null>>()
let legacyCleared = false

interface Entry {
  size: number
  used: number
}

type Index = Record<string, Entry>

function readIndex(): Index {
  try {
    return JSON.parse(localStorage.getItem(INDEX_KEY) ?? '{}') as Index
  } catch {
    return {}
  }
}

function writeIndex(index: Index): void {
  try {
    localStorage.setItem(INDEX_KEY, JSON.stringify(index))
  } catch {
    // 配额满了就放弃记录，缓存本身照常能用
  }
}

async function openCache(): Promise<Cache | null> {
  if (typeof caches === 'undefined') return null
  try {
    const cache = await caches.open(CACHE_NAME)
    if (!legacyCleared) {
      legacyCleared = true
      // 老版本缓存的是原图，一份能占上百 MB，直接丢掉
      void caches.delete(LEGACY_CACHE).catch(() => false)
      try {
        localStorage.removeItem(INDEX_KEY)
      } catch {
        // ignore
      }
    }
    return cache
  } catch {
    return null
  }
}

/** 超出预算就从最久没用的开始删 */
async function trim(cache: Cache, index: Index): Promise<void> {
  let total = Object.values(index).reduce((sum, item) => sum + item.size, 0)
  if (total <= BUDGET) return

  const victims = Object.entries(index).sort((a, b) => a[1].used - b[1].used)
  for (const [url, item] of victims) {
    if (total <= BUDGET) break
    await cache.delete(url).catch(() => false)
    delete index[url]
    total -= item.size
  }
  writeIndex(index)
}

function touch(src: string, size: number): void {
  const index = readIndex()
  index[src] = { size: index[src]?.size ?? size, used: Date.now() }
  writeIndex(index)
}

/** 下载并写进缓存，失败返回 null（不影响正常显示） */
async function store(cache: Cache, src: string): Promise<Blob | null> {
  try {
    const res = await fetch(src, { mode: 'cors' })
    if (!res.ok) return null
    const blob = await res.blob()
    await cache.put(src, new Response(blob))
    const index = readIndex()
    index[src] = { size: blob.size, used: Date.now() }
    writeIndex(index)
    await trim(cache, index)
    return blob
  } catch {
    return null
  }
}

/** 取图：先看缓存，没有再下载 */
export async function loadPhotoBlob(src: string): Promise<Blob | null> {
  const cache = await openCache()
  if (!cache) return null

  const hit = await cache.match(src)
  if (hit) {
    const blob = await hit.blob()
    touch(src, blob.size)
    return blob
  }

  return store(cache, src)
}

/** 只查缓存，不触发下载 */
export async function peekPhotoBlob(src: string): Promise<Blob | null> {
  const cache = await openCache()
  if (!cache) return null
  const hit = await cache.match(src)
  if (!hit) return null
  const blob = await hit.blob()
  touch(src, blob.size)
  return blob
}

/**
 * 给 `<img>` 用的地址：命中缓存就是 blob URL，没有就先用原地址。
 *
 * 故意不在这里下载——大图几 MB，等整包落盘再显示不如让浏览器边下边画。
 * 落盘交给图片 load 之后的 `prefetchPhoto`，那时 HTTP 缓存里已经有了，
 * 搬进 Cache Storage 不会产生第二次网络请求。
 */
export async function photoSrc(src: string): Promise<string> {
  const blob = await peekPhotoBlob(src)
  return blob ? URL.createObjectURL(blob) : src
}

/** 预取：翻页前先把下一张拉下来，命中缓存就什么都不做 */
export function prefetchPhoto(src: string): Promise<void> {
  const running = inflight.get(src)
  if (running) return running.then(() => undefined)

  const task = (async () => {
    const cache = await openCache()
    if (!cache) return null
    if (await cache.match(src)) return null
    return store(cache, src)
  })()

  inflight.set(src, task)
  return task
    .then(() => undefined)
    .finally(() => {
      inflight.delete(src)
    })
}

/** 清空缓存，留给以后可能加的设置项 */
export async function clearPhotoCache(): Promise<void> {
  if (typeof caches === 'undefined') return
  await caches.delete(CACHE_NAME).catch(() => false)
  try {
    localStorage.removeItem(INDEX_KEY)
  } catch {
    // ignore
  }
}
