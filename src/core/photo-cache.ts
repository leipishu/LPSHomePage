/**
 * 原图缓存。
 *
 * 页面上看到的始终是站内缩略图（720px WebP，网格里已经下过一份），原图只在
 * 用户主动点「加载原图」时才去图床取。取回来的存进 Cache Storage，再看同一张
 * 就直接本地读，不碰网络；总大小超预算按「最久没用」删。
 *
 * 预算是按原图算的（一张三兆上下），80MB 够放二十多张，不会把配额吃光。
 */

const CACHE_NAME = 'photos-v2'
/** v1 存的是旧展示链路留下的东西，整份作废 */
const LEGACY_CACHE = 'photos-v1'
const BUDGET = 80 * 1024 * 1024
const INDEX_KEY = 'leipishu:photo-cache'

interface Entry {
  size: number
  used: number
}

type Index = Record<string, Entry>

/** 同一张图正在下载时复用同一个 Promise，别重复开两条 */
const inflight = new Map<string, Promise<Blob | null>>()
let legacyCleared = false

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

/** 只查缓存，不触发下载；命中顺手刷新使用时间 */
export async function peekOriginal(src: string): Promise<Blob | null> {
  const cache = await openCache()
  if (!cache) return null
  const hit = await cache.match(src)
  if (!hit) return null
  const blob = await hit.blob()
  touch(src, blob.size)
  return blob
}

/**
 * 取原图：先看缓存，没有就下载。
 *
 * 边下边报进度（图床单张三兆，慢的时候得让用户看见在动），下完写进缓存。
 * 失败返回 null，调用方按原样提示即可。
 */
export function loadOriginal(
  src: string,
  onProgress?: (ratio: number) => void,
): Promise<Blob | null> {
  const running = inflight.get(src)
  if (running) return running

  const task = (async (): Promise<Blob | null> => {
    const cache = await openCache()
    const hit = cache ? await cache.match(src) : null
    if (hit) {
      const blob = await hit.blob()
      touch(src, blob.size)
      onProgress?.(1)
      return blob
    }

    try {
      const res = await fetch(src, { mode: 'cors' })
      if (!res.ok) return null

      const total = Number(res.headers.get('content-length')) || 0
      let blob: Blob
      if (!res.body || !total) {
        blob = await res.blob()
      } else {
        const reader = res.body.getReader()
        const chunks: BlobPart[] = []
        let received = 0
        for (;;) {
          const { done, value } = await reader.read()
          if (done) break
          if (value) {
            chunks.push(value as BlobPart)
            received += value.length
            onProgress?.(Math.min(1, received / total))
          }
        }
        blob = new Blob(chunks, { type: res.headers.get('content-type') ?? 'image/*' })
      }

      if (cache) {
        await cache.put(src, new Response(blob)).catch(() => undefined)
        const index = readIndex()
        index[src] = { size: blob.size, used: Date.now() }
        writeIndex(index)
        await trim(cache, index)
      }
      onProgress?.(1)
      return blob
    } catch {
      return null
    }
  })()

  inflight.set(src, task)
  void task.finally(() => inflight.delete(src))
  return task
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
