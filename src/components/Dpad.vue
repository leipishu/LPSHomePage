<script setup lang="ts">
import { computed } from 'vue'
import { isTouchDevice } from '@/core/env'
import { pushDir, snakeState } from '@/core/snake'

type Dir = [number, number]

const buttons: { dir: Dir; cls: string; label: string }[] = [
  { dir: [0, -1], cls: 'up', label: '▲' },
  { dir: [-1, 0], cls: 'left', label: '◀' },
  { dir: [1, 0], cls: 'right', label: '▶' },
  { dir: [0, 1], cls: 'down', label: '▼' },
]

const visible = computed(() => isTouchDevice() && snakeState.mode === 'player')

function press(dir: Dir, e: Event): void {
  e.preventDefault()
  e.stopPropagation()
  if (snakeState.mode !== 'player') return
  pushDir(dir)
}
</script>

<template>
  <div v-if="visible" class="dpad active" aria-hidden="true">
    <button
      v-for="button in buttons"
      :key="button.cls"
      class="dpad-btn"
      :class="`dpad-${button.cls}`"
      type="button"
      :aria-label="button.cls"
      @touchstart="press(button.dir, $event)"
      @mousedown="press(button.dir, $event)"
    >
      {{ button.label }}
    </button>
  </div>
</template>
