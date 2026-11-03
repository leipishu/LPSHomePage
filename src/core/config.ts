import { reactive } from 'vue'
import type { AppConfig } from '@/types/config'

const state = reactive<{ data: AppConfig | null }>({ data: null })

/** config.json 放在 public/ 下，构建后仍可直接改，不需要重新编译 */
export async function loadConfig(url = `${import.meta.env.BASE_URL}config.json`): Promise<AppConfig> {
  const res = await fetch(url, { cache: 'no-cache' })
  if (!res.ok) throw new Error(`HTTP ${res.status} ${res.statusText}`)
  const data = (await res.json()) as AppConfig
  state.data = data
  return data
}

export function cfg(): AppConfig {
  if (!state.data) throw new Error('config.json has not been loaded')
  return state.data
}

export function configReady(): boolean {
  return state.data !== null
}

export { state as configState }
