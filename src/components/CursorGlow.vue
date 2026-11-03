<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import { isTouchDevice } from '@/core/env'

const el = ref<HTMLDivElement | null>(null)
const visible = ref(false)

let raf = 0
let mx = window.innerWidth / 2
let my = window.innerHeight / 2

function apply(): void {
  raf = 0
  if (!el.value) return
  el.value.style.setProperty('--mx', `${mx}px`)
  el.value.style.setProperty('--my', `${my}px`)
}

function onMove(e: MouseEvent): void {
  mx = e.clientX
  my = e.clientY
  visible.value = true
  if (!raf) raf = requestAnimationFrame(apply)
}

function onLeave(): void {
  visible.value = false
}

onMounted(() => {
  if (isTouchDevice()) return
  document.addEventListener('mousemove', onMove, { passive: true })
  document.addEventListener('mouseleave', onLeave)
})

onUnmounted(() => {
  document.removeEventListener('mousemove', onMove)
  document.removeEventListener('mouseleave', onLeave)
  if (raf) cancelAnimationFrame(raf)
})
</script>

<template>
  <div ref="el" id="cursor-glow" :class="{ visible }" aria-hidden="true" />
</template>
