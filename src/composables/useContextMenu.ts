import { reactive } from 'vue'

export interface MenuEntry {
  kind: 'item' | 'sep' | 'header'
  icon?: string
  label?: string
  shortcut?: string
  disabled?: boolean
  text?: string
  action?: () => void
}

interface MenuState {
  visible: boolean
  x: number
  y: number
  entries: MenuEntry[]
  active: number
}

const state = reactive<MenuState>({
  visible: false,
  x: 0,
  y: 0,
  entries: [],
  active: -1,
})

export function openMenu(x: number, y: number, entries: MenuEntry[]): void {
  if (!entries.length) return
  state.entries = entries
  state.x = x
  state.y = y
  state.active = -1
  state.visible = true
}

export function closeMenu(): void {
  state.visible = false
  state.active = -1
}

export function setActive(index: number): void {
  state.active = index
}

export function moveActive(delta: number): void {
  const items = state.entries
  if (!items.length) return
  let index = state.active
  for (let tries = 0; tries < items.length * 2; tries++) {
    index = (index + delta + items.length) % items.length
    const entry = items[index]
    if (entry.kind === 'item' && !entry.disabled) {
      state.active = index
      return
    }
  }
}

export function activateCurrent(): void {
  const entry = state.entries[state.active]
  if (entry?.kind !== 'item' || entry.disabled) return
  const action = entry.action
  closeMenu()
  action?.()
}

export function useMenuState(): MenuState {
  return state
}
