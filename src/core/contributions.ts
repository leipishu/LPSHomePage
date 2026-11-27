import { ref } from 'vue'
import { site } from './site'

export interface ContributionDay {
  date: string
  count: number
  level: number
}

export interface ContributionData {
  user: string
  total: number
  days: ContributionDay[]
}

const state = ref<ContributionData | null>(null)
const failed = ref(false)

export { state as contributions }

/** 数据来源：社区维护的 GitHub 贡献图接口，免密钥、开了 CORS */
const API = 'https://github-contributions-api.jogruber.de/v4'
const CACHE_KEY = 'leipishu:contributions'
/** 缓存有效期：这段时间内直接用，不打扰接口 */
const FRESH = 10 * 60 * 1000
/** 超过这个时间没取到新数据就当作过期，避免显示几周前的图 */
const MAX_AGE = 6 * 60 * 60 * 1000

interface Cache {
  at: number
  data: ContributionData
}

function readCache(): Cache | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Cache
    if (!parsed?.data?.days?.length || !parsed.at) return null
    if (Date.now() - parsed.at > MAX_AGE) return null
    return parsed
  } catch {
    return null
  }
}

function writeCache(data: ContributionData): void {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), data }))
  } catch {
    /* 隐私模式或配额满了就算了 */
  }
}

function normalize(user: string, payload: unknown): ContributionData {
  const json = payload as {
    total?: { lastYear?: number }
    contributions?: { date: string; count: number; level: number }[]
  }
  const days = (json.contributions ?? []).map((d) => ({
    date: d.date,
    count: d.count,
    level: d.level,
  }))
  if (!days.length) throw new Error('empty payload')
  return { user, total: json.total?.lastYear ?? 0, days }
}

/** 实时拉取 */
async function fetchLive(user: string): Promise<ContributionData> {
  const res = await fetch(`${API}/${encodeURIComponent(user)}?y=last`, {
    signal: AbortSignal.timeout(8000),
  })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return normalize(user, await res.json())
}

/** 构建期快照，接口挂了或离线时兜底 */
async function fetchSnapshot(): Promise<ContributionData> {
  const res = await fetch(`${import.meta.env.BASE_URL}contributions.json`, { cache: 'no-cache' })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  const data = (await res.json()) as ContributionData
  if (!data.days?.length) throw new Error('empty snapshot')
  return data
}

/**
 * 先渲染缓存（有的话），再向接口要最新的。
 * 接口失败就退回构建期快照；两者都没有才显示失败提示。
 */
export async function loadContributions(): Promise<void> {
  const user = site().profile.github
  const cache = readCache()

  if (cache) {
    state.value = cache.data
    if (Date.now() - cache.at < FRESH) return
  }

  try {
    const data = await fetchLive(user)
    state.value = data
    writeCache(data)
    return
  } catch {
    /* 继续往下兜底 */
  }

  if (state.value) return

  try {
    state.value = await fetchSnapshot()
    return
  } catch {
    failed.value = true
  }
}

export function contributionsFailed(): boolean {
  return failed.value
}

export interface Week {
  days: (ContributionDay | null)[]
}

/** 把按日期排序的日数据切成以周日开头的周列 */
export function toWeeks(days: ContributionDay[]): Week[] {
  if (!days.length) return []
  const weeks: Week[] = []
  let week: (ContributionDay | null)[] = []

  const first = new Date(`${days[0].date}T00:00:00`)
  const lead = first.getDay()
  for (let i = 0; i < lead; i += 1) week.push(null)

  for (const day of days) {
    week.push(day)
    if (week.length === 7) {
      weeks.push({ days: week })
      week = []
    }
  }
  if (week.length) {
    while (week.length < 7) week.push(null)
    weeks.push({ days: week })
  }
  return weeks
}

/** 每列第一天的月份，用于顶部月份标签 */
export function monthLabels(weeks: Week[]): { index: number; label: string }[] {
  const labels: { index: number; label: string }[] = []
  let last = -1
  let lastIndex = -99

  weeks.forEach((week, index) => {
    const first = week.days.find(Boolean)
    if (!first) return
    const month = new Date(`${first.date}T00:00:00`).getMonth()
    if (month === last) return
    last = month
    // 标签本身约 3 列宽，挤不下就跳过，避免「11 月12 月」连在一起
    if (index - lastIndex >= 4) {
      labels.push({ index, label: `${month + 1} 月` })
      lastIndex = index
    }
  })

  return labels
}
