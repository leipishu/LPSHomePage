<script setup lang="ts">
import { computed, inject, onMounted, onUnmounted, ref } from 'vue'
import { cfg } from '@/core/config'
import { exitPlayer, snakeState, startPlayer } from '@/core/snake'
import { currentTheme, setTheme, themeName, themeSwatch } from '@/composables/useTheme'
import { windowKey } from '@/composables/windowKey'

const win = inject(windowKey)!
const { minimized } = win

const root = ref<HTMLElement | null>(null)
const open = ref(false)

const themes = cfg().themes
const dragEnabled = cfg().features.windowDrag !== false
const playing = computed(() => snakeState.mode !== 'ai')

function choose(id: string): void {
  setTheme(id)
  open.value = false
}

function togglePlay(): void {
  if (playing.value) exitPlayer()
  else startPlayer()
}

function onDocumentClick(e: MouseEvent): void {
  if (!open.value) return
  if (e.target instanceof Node && root.value?.contains(e.target)) return
  open.value = false
}

function onKey(e: KeyboardEvent): void {
  if (e.key === 'Escape') open.value = false
}

onMounted(() => {
  document.addEventListener('click', onDocumentClick)
  document.addEventListener('keydown', onKey)
})

onUnmounted(() => {
  document.removeEventListener('click', onDocumentClick)
  document.removeEventListener('keydown', onKey)
})
</script>

<template>
  <div class="theme-bar">
    <div ref="root" class="theme-dropdown" :class="{ open }">
      <button
        class="theme-trigger"
        type="button"
        aria-haspopup="true"
        :aria-expanded="open"
        @click.stop="open = !open"
      >
        <span class="trigger-icon" :style="{ background: themeSwatch(currentTheme), color: themeSwatch(currentTheme) }" />
        <span class="trigger-label">{{ themeName(currentTheme) }}</span>
        <span class="trigger-arrow">▾</span>
      </button>

      <div class="theme-menu" role="menu">
        <button
          v-for="theme in themes"
          :key="theme.id"
          class="theme-item"
          :class="{ active: currentTheme === theme.id }"
          type="button"
          role="menuitem"
          :title="theme.name"
          @click.stop="choose(theme.id)"
        >
          <span class="item-icon" :style="{ background: theme.swatch }" />
          <span class="item-name">{{ theme.name }}</span>
          <span class="item-check">✓</span>
        </button>
      </div>
    </div>

    <div class="action-btns">
      <button
        class="action-btn game-btn"
        :class="{ 'is-playing': playing }"
        type="button"
        :title="playing ? 'Exit game' : 'Play snake'"
        @click="togglePlay"
      >
        <span class="action-dot game-dot" />
        <span class="action-label">{{ playing ? 'Exit' : 'Play' }}</span>
      </button>

      <button
        class="action-btn min-btn"
        :class="{ 'is-minimized': minimized }"
        type="button"
        :title="minimized ? 'Restore terminal' : 'Minimize terminal'"
        @click="win.toggleMinimize()"
      >
        <span class="action-dot min-dot" />
        <span class="action-label">{{ minimized ? 'Restore' : 'Minimize' }}</span>
      </button>

      <button
        v-if="dragEnabled"
        class="action-btn reset-btn"
        type="button"
        title="Reset window position"
        @click="win.reset()"
      >
        <span class="action-dot reset-dot" />
        <span class="action-label">Reset</span>
      </button>
    </div>
  </div>
</template>
