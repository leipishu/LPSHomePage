<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import { stopMatrix } from '@/core/matrix'

const canvasEl = ref<HTMLCanvasElement | null>(null)

let raf = 0
let timer = 0
let frame = 0

const CHARS = 'アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホ0123456789'
const MAX_FRAMES = 300

onMounted(() => {
  const canvas = canvasEl.value
  const host = canvas?.parentElement
  if (!canvas || !host) return

  const rect = host.getBoundingClientRect()
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  canvas.width = Math.floor(rect.width * dpr)
  canvas.height = Math.floor(rect.height * dpr)
  canvas.style.width = `${rect.width}px`
  canvas.style.height = `${rect.height}px`

  const ctx = canvas.getContext('2d')
  if (!ctx) return
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

  const fontSize = 14
  const cols = Math.max(1, Math.floor(rect.width / fontSize))
  const drops = new Array<number>(cols).fill(1)

  const draw = () => {
    if (!canvas.isConnected) return

    ctx.fillStyle = 'rgba(0, 0, 0, 0.07)'
    ctx.fillRect(0, 0, rect.width, rect.height)

    ctx.fillStyle = '#00ff6a'
    ctx.font = `bold ${fontSize}px ui-monospace, "SF Mono", monospace`
    ctx.textBaseline = 'top'

    for (let i = 0; i < drops.length; i++) {
      const char = CHARS[Math.floor(Math.random() * CHARS.length)]
      ctx.fillText(char, i * fontSize, drops[i] * fontSize)
      if (drops[i] * fontSize > rect.height && Math.random() > 0.975) drops[i] = 0
      drops[i]++
    }

    frame++
    if (frame < MAX_FRAMES) {
      raf = requestAnimationFrame(draw)
      return
    }

    canvas.style.transition = 'opacity 0.6s ease'
    canvas.style.opacity = '0'
    timer = window.setTimeout(stopMatrix, 620)
  }

  raf = requestAnimationFrame(draw)
})

onUnmounted(() => {
  cancelAnimationFrame(raf)
  window.clearTimeout(timer)
})
</script>

<template>
  <canvas ref="canvasEl" class="matrix-overlay" aria-hidden="true" />
</template>
