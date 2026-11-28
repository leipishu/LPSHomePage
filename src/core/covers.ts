import { reactive } from 'vue'

/**
 * 封面缓存。
 *
 * 进站就把所有封面取下来转成 blob URL，存在内存里，离开页面（刷新或关闭）
 * 之前不释放。这样列表和文章页拿到的都是同一个地址，不会重复请求，
 * 也不会因为浏览器磁盘缓存被挤掉而重新下载。
 *
 * 封面在构建前就压过（1280px 宽、quality 78），七张加起来不到 300KB。
 */

const resolved = reactive(new Map<string, string>())
const pending = new Map<string, Promise<string>>()

/** 取已缓存的地址；还没下来就先用原地址，图会自己加载 */
export function coverUrl(src: string): string {
  if (!src) return ''
  return resolved.get(src) ?? src
}

async function load(src: string): Promise<string> {
  const hit = resolved.get(src)
  if (hit) return hit

  const running = pending.get(src)
  if (running) return running

  const task = (async () => {
    try {
      // 封面排在头像和其它关键资源之后，别抢带宽
      const res = await fetch(src, { cache: 'force-cache', priority: 'low' })
      if (!res.ok) throw new Error(String(res.status))
      const url = URL.createObjectURL(await res.blob())
      resolved.set(src, url)
      return url
    } catch {
      // 取不到就退回原地址，交给浏览器
      resolved.set(src, src)
      return src
    } finally {
      pending.delete(src)
    }
  })()

  pending.set(src, task)
  return task
}

/** 进站先全力拉封面 */
export function warmCovers(sources: string[]): void {
  for (const src of sources) {
    if (src) void load(src)
  }
}

/** 没封面的文章：用 slug 生成一个稳定的深色渐变 */
export function gradientFor(seed: string): string {
  let hash = 0
  for (let i = 0; i < seed.length; i += 1) hash = (hash * 31 + seed.charCodeAt(i)) % 360
  const warm = (hash + 48) % 360
  return [
    `radial-gradient(120% 120% at 18% 8%, hsl(${hash} 46% 40%), transparent 62%)`,
    `linear-gradient(135deg, hsl(${hash} 42% 27%), hsl(${warm} 50% 12%))`,
  ].join(', ')
}
