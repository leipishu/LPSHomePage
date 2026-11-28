/**
 * 图片缓存。
 *
 * 相册的图都在图床上，响应头给了 `max-age` 500 天，但一张几 MB、一个相册上百张，
 * 浏览器的磁盘缓存装不下就会自己清。这里用 Cache Storage 单独存一份：
 *   - 命中直接读本地，不碰网络；
 *   - 总大小超过预算时，按「最久没用」删，不会无限涨。
 *
 * 只缓存看图器里真正看过的图。网格里那几百张交给浏览器缓存和懒加载，
 * 全部塞进 Cache Storage 会把配额吃光。
 */

const CACHE_NAME = 'photos-v1'
/** 上限 150MB：大约 40 张 3.7MB 的截图，够回看一个相册 */
const BUDGET = 150 * 1024 * 1024
const INDEX_KEY = 'leipishu:photo-cache'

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
    return await caches.open(CACHE_NAME)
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
export async function prefetchPhoto(src: string): Promise<void> {
  const cache = await openCache()
  if (!cache) return
  if (await cache.match(src)) return
  await store(cache, src)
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
