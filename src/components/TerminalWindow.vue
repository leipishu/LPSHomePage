<script setup lang="ts">
import { computed, inject, onMounted, ref } from 'vue'
import { cfg } from '@/core/config'
import { useTerminalGrid } from '@/composables/useTerminalGrid'
import { windowKey } from '@/composables/windowKey'
import StatusBar from './StatusBar.vue'
import TerminalScreen from './TerminalScreen.vue'
import WindowFooter from './WindowFooter.vue'

const win = inject(windowKey)!
const { minimized, dragging, resizing } = win

const terminalEl = ref<HTMLDivElement | null>(null)
const titlebarEl = ref<HTMLDivElement | null>(null)
const screenEl = ref<HTMLElement | null>(null)

const { cols, rows } = useTerminalGrid(() => screenEl.value)

const title = computed(() => {
  const template = cfg().profile.windowTitle
  return template
    .replace('{cols}', cols.value ? String(cols.value) : '?')
    .replace('{rows}', rows.value ? String(rows.value) : '?')
})

const HANDLES = ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'] as const

function onScreenReady(el: HTMLElement): void {
  screenEl.value = el
}

function onTitlebarClick(e: MouseEvent): void {
  if (e.target instanceof Element && e.target.closest('.dots')) return
  if (minimized.value) win.setMinimized(false)
}

onMounted(() => {
  if (terminalEl.value && titlebarEl.value) win.bind(terminalEl.value, titlebarEl.value)
})
</script>

<template>
  <div
    ref="terminalEl"
    class="terminal"
    :class="{ minimized, dragging, resizing }"
  >
    <div ref="titlebarEl" class="titlebar" @click="onTitlebarClick">
      <div class="dots">
        <span class="dot r" title="Close" />
        <span class="dot y" title="Minimize" @click.stop="win.toggleMinimize()" />
        <span class="dot g" title="Zoom" />
      </div>
      <div class="title">{{ title }}</div>
      <div class="title-spacer" />
    </div>

    <TerminalScreen @ready="onScreenReady" />
    <StatusBar />
    <WindowFooter />

    <div
      v-for="dir in HANDLES"
      :key="dir"
      class="terminal-resize-handle"
      :class="`terminal-resize-${dir}`"
      :data-dir="dir"
      aria-hidden="true"
    />
  </div>
</template>
