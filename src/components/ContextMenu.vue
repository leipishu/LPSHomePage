<script setup lang="ts">
import { nextTick, onMounted, onUnmounted, ref } from 'vue'
import Icon from '@/components/Icon.vue'
import type { IconName } from './icons'
import { navigate } from '@/core/router'
import { site } from '@/core/site'
import { currentTheme, toggleTheme } from '@/core/theme'

interface MenuItem {
  id: string
  label: string
  icon?: IconName
  run?: () => void
  sep?: boolean
}

const profile = site().profile
const text = site().copy

const open = ref(false)
const left = ref(0)
const top = ref(0)
const items = ref<MenuItem[]>([])
const root = ref<HTMLElement | null>(null)

let anchorUrl = ''

async function copyText(value: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(value)
  } catch {
    /* 没有剪贴板权限就安静失败 */
  }
}

function close(): void {
  open.value = false
}

function build(url: string | null): MenuItem[] {
  const list: MenuItem[] = []

  if (url) {
    list.push({
      id: 'open',
      label: text.menu.open,
      icon: 'arrow-up-right-from-square',
      run: () => window.open(url, '_blank', 'noopener'),
    })
    list.push({
      id: 'copy-link',
      label: text.menu.copyLink,
      icon: 'copy',
      run: () => void copyText(url),
    })
  }

  list.push({
    id: 'copy-page',
    label: text.menu.copyPage,
    icon: 'copy',
    run: () => void copyText(location.href),
  })
  list.push({
    id: 'top',
    label: text.menu.top,
    icon: 'arrow-up',
    run: () => window.scrollTo({ top: 0, behavior: 'smooth' }),
  })

  list.push({ id: 'sep-1', label: '', sep: true })

  list.push({
    id: 'theme',
    label: currentTheme.value === 'dark' ? text.actions.themeLight : text.actions.themeDark,
    icon: currentTheme.value === 'dark' ? 'sun' : 'moon',
    run: () => toggleTheme(),
  })
  list.push({ id: 'about', label: text.menu.about, icon: 'user', run: () => navigate('/about') })

  list.push({ id: 'sep-2', label: '', sep: true })

  list.push({
    id: 'repo',
    label: text.menu.repo,
    icon: 'code',
    run: () => window.open(profile.repo, '_blank', 'noopener'),
  })

  return list
}

async function onContextMenu(e: MouseEvent): Promise<void> {
  const target = e.target as HTMLElement | null
  if (!target) return

  // 输入框、可编辑区域、按住 Shift 时保留浏览器原生菜单
  if (e.shiftKey) return
  if (target.closest('input, textarea, [contenteditable="true"]')) return

  e.preventDefault()

  const link = target.closest('a[href]') as HTMLAnchorElement | null
  anchorUrl = link?.href ?? ''
  items.value = build(link && !link.href.startsWith('javascript:') ? anchorUrl : null)

  left.value = e.clientX
  top.value = e.clientY
  open.value = true

  await nextTick()

  const rect = root.value?.getBoundingClientRect()
  if (!rect) return
  const pad = 8
  if (rect.right > window.innerWidth - pad) {
    left.value = Math.max(pad, window.innerWidth - rect.width - pad)
  }
  if (rect.bottom > window.innerHeight - pad) {
    top.value = Math.max(pad, window.innerHeight - rect.height - pad)
  }
}

function onGlobalPointer(e: PointerEvent): void {
  if (!open.value) return
  if (e.target instanceof Node && root.value?.contains(e.target)) return
  close()
}

function onKey(e: KeyboardEvent): void {
  if (e.key === 'Escape') close()
}

function run(item: MenuItem): void {
  close()
  item.run?.()
}

onMounted(() => {
  document.addEventListener('contextmenu', onContextMenu)
  document.addEventListener('pointerdown', onGlobalPointer, true)
  document.addEventListener('keydown', onKey)
  window.addEventListener('scroll', close, { passive: true })
  window.addEventListener('resize', close)
})

onUnmounted(() => {
  document.removeEventListener('contextmenu', onContextMenu)
  document.removeEventListener('pointerdown', onGlobalPointer, true)
  document.removeEventListener('keydown', onKey)
  window.removeEventListener('scroll', close)
  window.removeEventListener('resize', close)
})
</script>

<template>
  <Teleport to="body">
    <div
      v-if="open"
      ref="root"
      class="ctx"
      role="menu"
      :style="{ left: `${left}px`, top: `${top}px` }"
      @contextmenu.prevent
    >
      <template v-for="item in items" :key="item.id">
        <div v-if="item.sep" class="ctx-sep" role="separator" />
        <button
          v-else
          class="ctx-item"
          type="button"
          role="menuitem"
          @click="run(item)"
        >
          <Icon v-if="item.icon" :name="item.icon" :size="13" />
          <span>{{ item.label }}</span>
        </button>
      </template>
    </div>
  </Teleport>
</template>
