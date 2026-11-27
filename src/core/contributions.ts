import { ref } from 'vue'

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

export async function loadContributions(): Promise<void> {
  try {
    const res = await fetch(`${import.meta.env.BASE_URL}contributions.json`, { cache: 'no-cache' })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const data = (await res.json()) as ContributionData
    if (!data.days?.length) throw new Error('empty')
    state.value = data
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
