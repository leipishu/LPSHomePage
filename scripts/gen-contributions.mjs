import { mkdir, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'

/**
 * 构建前抓一份 GitHub 贡献数据，落到 public/contributions.json。
 *
 * 这只是**兜底快照**：页面在浏览器里会直接向接口要最新数据，
 * 并把结果缓存到 localStorage。只有接口挂了或离线时才会读这份文件，
 * 所以平时不用为了刷新贡献图重新构建。
 *
 * 取不到就写空表，页面会退化成一句提示，不影响构建。
 */

const USER = process.env.GH_USER || 'leipishu'
const OUT = 'public/contributions.json'
const ENDPOINT = `https://github-contributions-api.jogruber.de/v4/${USER}?y=last`

const empty = { user: USER, total: 0, days: [] }

async function main() {
  let data = empty

  try {
    const res = await fetch(ENDPOINT, { signal: AbortSignal.timeout(15000) })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const json = await res.json()
    const days = (json.contributions ?? []).map((d) => ({
      date: d.date,
      count: d.count,
      level: d.level,
    }))
    if (!days.length) throw new Error('empty payload')
    data = { user: USER, total: json.total?.lastYear ?? 0, days }
    console.log(`[contrib] ${USER}: ${days.length} 天 / ${data.total} 次`)
  } catch (err) {
    console.warn(`[contrib] 没取到数据，写空表（${err.message}）`)
  }

  await mkdir(dirname(OUT), { recursive: true })
  await writeFile(OUT, `${JSON.stringify(data, null, 2)}\n`, 'utf8')
}

main()
