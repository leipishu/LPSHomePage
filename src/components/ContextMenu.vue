<script setup lang="ts">
import { inject, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { execute } from '@/core/commands'
import { exitPlayer, snakeState, startPlayer } from '@/core/snake'
import { cycleTheme } from '@/composables/useTheme'
import {
  activateCurrent,
  closeMenu,
  moveActive,
  openMenu,
  setActive,
  useMenuState,
  type MenuEntry,
} from '@/composables/useContextMenu'
import { windowKey } from '@/composables/windowKey'

const state = useMenuState()
const win = inject(windowKey)!

const menuEl = ref<HTMLDivElement | null>(null)
const pos = ref({ x: 0, y: 0 })

/* ─────────── 动作 ─────────── */

function copy(text: string): void {
  if (!text) return
  navigator.clipboard?.writeText(text).catch(() => {
    /* 没权限就算了 */
  })
}

async function paste(): Promise<void> {
  try {
    const text = await navigator.clipboard.readText()
    const input = document.querySelector<HTMLInputElement>('.input-line input')
    if (!input || !text) return
    input.value += text
    input.dispatchEvent(new Event('input'))
    input.focus()
  } catch {
    /* 用户拒绝授权 */
  }
}

function selectAll(inTerminal: boolean): void {
  const el = inTerminal ? document.querySelector('.screen') : document.body
  if (!el) return
  const range = document.createRange()
  range.selectNodeContents(el)
  const selection = window.getSelection()
  selection?.removeAllRanges()
  selection?.addRange(range)
}

/* ─────────── 菜单内容 ─────────── */

function buildMenu(target: EventTarget | null): MenuEntry[] {
  if (snakeState.mode !== 'ai') {
    return [{ kind: 'item', icon: '■', label: 'Exit Game', shortcut: 'Esc', action: () => exitPlayer() }]
  }

  const selection = window.getSelection()?.toString() ?? ''
  const element = target instanceof Element ? target : null
  const linkEl = element?.closest('a')
  const inTerminal = Boolean(element?.closest('.screen'))
  const entries: MenuEntry[] = []

  if (linkEl instanceof HTMLAnchorElement) {
    const href = linkEl.href
    entries.push({ kind: 'header', text: href.length > 52 ? `${href.slice(0, 49)}...` : href })
    entries.push({
      kind: 'item',
      icon: '↗',
      label: 'Open Link',
      action: () => window.open(href, '_blank', 'noopener'),
    })
    entries.push({ kind: 'item', icon: '⎘', label: 'Copy Link Address', action: () => copy(href) })
    entries.push({ kind: 'sep' })
  }

  entries.push({
    kind: 'item',
    icon: '⧉',
    label: 'Copy',
    shortcut: 'Ctrl+C',
    disabled: selection.length === 0,
    action: () => copy(selection),
  })
  entries.push({ kind: 'item', icon: '⎘', label: 'Paste', shortcut: 'Ctrl+V', action: paste })
  entries.push({
    kind: 'item',
    icon: '▤',
    label: 'Select All',
    shortcut: 'Ctrl+A',
    action: () => selectAll(inTerminal),
  })
  entries.push({ kind: 'sep' })

  entries.push({ kind: 'item', icon: '◐', label: 'Cycle Theme', action: () => cycleTheme() })
  entries.push({
    kind: 'item',
    icon: '⌄',
    label: win.minimized.value ? 'Restore Terminal' : 'Minimize Terminal',
    action: () => win.toggleMinimize(),
  })

  if (inTerminal) {
    entries.push({ kind: 'sep' })
    entries.push({ kind: 'item', icon: '▶', label: 'Play Snake', action: () => startPlayer() })
    entries.push({ kind: 'item', icon: '✕', label: 'Clear Screen', action: () => void execute('clear') })
  }

  entries.push({ kind: 'sep' })
  entries.push({ kind: 'item', icon: '?', label: 'About', action: () => void execute('about') })
  entries.push({ kind: 'item', icon: '⏻', label: 'Close Menu', shortcut: 'Esc', action: closeMenu })

  return entries
}

function run(entry: MenuEntry, e: MouseEvent): void {
  e.preventDefault()
  e.stopPropagation()
  if (entry.disabled) return
  closeMenu()
  entry.action?.()
}

/* ─────────── 定位 ─────────── */

watch(
  () => state.visible,
  async (visible) => {
    if (!visible) return
    pos.value = { x: state.x, y: state.y }
    await nextTick()

    const menu = menuEl.value
    if (!menu) return

    // offsetWidth/Height 不受 transform 缩放影响
    const width = menu.offsetWidth
    const height = menu.offsetHeight
    const gap = 8

    let x = state.x
    let y = state.y
    if (x + width + gap > window.innerWidth) x = state.x - width
    if (x < gap) x = gap
    if (y + height + gap > window.innerHeight) y = state.y - height
    if (y < gap) y = gap

    pos.value = { x, y }
  },
)

/* ─────────── 事件 ─────────── */

function onContextMenu(e: MouseEvent): void {
  if (e.shiftKey) return
  e.preventDefault()
  openMenu(e.clientX, e.clientY, buildMenu(e.target))
}

function onPointerDown(e: MouseEvent): void {
  if (!state.visible) return
  if (e.target instanceof Node && menuEl.value?.contains(e.target)) return
  closeMenu()
}

function onKeyDown(e: KeyboardEvent): void {
  if (!state.visible) return

  switch (e.key) {
    case 'Escape':
      e.preventDefault()
      e.stopPropagation()
      closeMenu()
      return
    case 'ArrowDown':
      e.preventDefault()
      moveActive(1)
      return
    case 'ArrowUp':
      e.preventDefault()
      moveActive(-1)
      return
    case 'Enter':
      e.preventDefault()
      activateCurrent()
      return
    default:
      return
  }
}

function onDragStart(e: DragEvent): void {
  if (e.target instanceof HTMLImageElement) e.preventDefault()
}

onMounted(() => {
  document.addEventListener('contextmenu', onContextMenu)
  document.addEventListener('mousedown', onPointerDown)
  document.addEventListener('keydown', onKeyDown, true)
  document.addEventListener('dragstart', onDragStart)
  window.addEventListener('resize', closeMenu)
  window.addEventListener('blur', closeMenu)
})

onUnmounted(() => {
  document.removeEventListener('contextmenu', onContextMenu)
  document.removeEventListener('mousedown', onPointerDown)
  document.removeEventListener('keydown', onKeyDown, true)
  document.removeEventListener('dragstart', onDragStart)
  window.removeEventListener('resize', closeMenu)
  window.removeEventListener('blur', closeMenu)
})
</script>

<template>
  <div
    ref="menuEl"
    class="ctx-menu"
    :class="{ open: state.visible }"
    :style="{ left: `${pos.x}px`, top: `${pos.y}px` }"
    role="menu"
    :aria-hidden="!state.visible"
  >
    <template v-for="(entry, i) in state.entries" :key="i">
      <div v-if="entry.kind === 'sep'" class="ctx-sep" />
      <div v-else-if="entry.kind === 'header'" class="ctx-header" :title="entry.text">
        {{ entry.text }}
      </div>
      <button
        v-else
        class="ctx-item"
        :class="{ active: state.active === i, disabled: entry.disabled }"
        type="button"
        role="menuitem"
        tabindex="-1"
        @mouseenter="setActive(i)"
        @click="run(entry, $event)"
      >
        <span class="ctx-icon">{{ entry.icon }}</span>
        <span class="ctx-label">{{ entry.label }}</span>
        <span v-if="entry.shortcut" class="ctx-shortcut">{{ entry.shortcut }}</span>
      </button>
    </template>
  </div>
</template>
