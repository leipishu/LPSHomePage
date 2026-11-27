<script setup lang="ts">
import { onMounted, onUnmounted, ref, useId } from 'vue'
import { prefersReducedMotion } from '@/core/env'
import { site } from '@/core/site'
import { LOGO_DOT, LOGO_DOTS, LOGO_INK, LOGO_PITCH, LOGO_VIEWBOX, LOGO_WARM } from './logo-paths'

/**
 * 首屏标识。
 *
 * 墨色层是实心整体（细高光条已并进墨色，成块的镂空保留），下面是暖色层。
 * 三段动画轮流播放：
 *
 *   1. 点阵生成 —— 按对角波次逐点亮起，拼成形状后实体浮现，暖色层最后压上
 *   2. 描边书写 —— 轮廓像一笔写成，随后填充，暖色层跟上
 *   3. 印章落版 —— 暖色层先落，墨色层带着缩放和模糊砸下来
 */

const uid = useId()
const name = site().profile.name
const warmId = `mark-warm-${uid}`

const warm = ref<SVGPathElement | null>(null)
const ink = ref<SVGPathElement | null>(null)
const stroke = ref<SVGPathElement | null>(null)
const dotsEl = ref<SVGGElement | null>(null)

const dotSize = LOGO_DOT

interface Dot {
  x: number
  y: number
  delay: number
}

/** LOGO_DOTS 是扁平的 [x0, y0, x1, y1, ...]；按 x + y 排成对角波次 */
const dots: Dot[] = []
for (let i = 0; i < LOGO_DOTS.length; i += 2) {
  const x = LOGO_DOTS[i]
  const y = LOGO_DOTS[i + 1]
  dots.push({ x, y, delay: Math.round((x + y) / LOGO_PITCH) * 9 })
}
const lastDelay = dots.reduce((max, d) => Math.max(max, d.delay), 0)

const EASE = 'cubic-bezier(0.16, 1, 0.3, 1)'
const SNAP = 'cubic-bezier(0.34, 1.56, 0.64, 1)'

let alive = true
let timers: number[] = []
let anims: Animation[] = []

const wait = (ms: number) =>
  new Promise<void>((resolve) => {
    const id = window.setTimeout(resolve, ms)
    timers.push(id)
  })

function track(anim: Animation | undefined): void {
  if (anim) anims.push(anim)
}

function clear(): void {
  anims.forEach((a) => {
    try {
      a.cancel()
    } catch {
      /* 已经结束 */
    }
  })
  anims = []
}

function hideAll(): void {
  if (warm.value) warm.value.style.opacity = '0'
  if (ink.value) ink.value.style.opacity = '0'
  if (stroke.value) stroke.value.style.opacity = '0'
  dotsEl.value?.querySelectorAll('rect').forEach((p) => {
    p.style.opacity = '0'
  })
}

function showAll(): void {
  if (warm.value) warm.value.style.opacity = '1'
  if (ink.value) ink.value.style.opacity = '1'
  if (stroke.value) stroke.value.style.opacity = '0'
  dotsEl.value?.querySelectorAll('rect').forEach((p) => {
    p.style.opacity = '0'
  })
}

/* ── 1. 点阵生成 ─────────────────────────────────────── */

async function phaseDots(): Promise<void> {
  hideAll()
  const nodes = dotsEl.value?.querySelectorAll<SVGRectElement>('rect')
  if (!nodes) return

  nodes.forEach((node, i) => {
    const dot = dots[i]
    if (!dot) return
    node.style.opacity = '0'
    track(
      node.animate(
        [
          { opacity: 0, transform: 'scale(0.1)' },
          { opacity: 1, transform: 'scale(1)' },
        ],
        { duration: 240, delay: dot.delay, easing: EASE, fill: 'both' },
      ),
    )
  })

  await wait(lastDelay + 420)

  track(
    ink.value?.animate([{ opacity: 0 }, { opacity: 1 }], {
      duration: 300,
      easing: 'ease-out',
      fill: 'both',
    }),
  )
  await wait(220)

  track(
    warm.value?.animate([{ opacity: 0 }, { opacity: 1 }], {
      duration: 320,
      easing: 'ease-out',
      fill: 'both',
    }),
  )
  await wait(200)

  nodes.forEach((node, i) => {
    track(
      node.animate([{ opacity: 1 }, { opacity: 0 }], {
        duration: 280,
        delay: i * 3,
        easing: 'ease-out',
        fill: 'both',
      }),
    )
  })
  await wait(420)
}

/* ── 2. 描边书写 ─────────────────────────────────────── */

async function phaseDraw(): Promise<void> {
  hideAll()
  if (stroke.value) {
    stroke.value.style.opacity = '1'
    track(
      stroke.value.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], {
        duration: 1100,
        easing: 'ease-in-out',
        fill: 'both',
      }),
    )
  }

  await wait(1020)

  track(
    ink.value?.animate([{ opacity: 0 }, { opacity: 1 }], {
      duration: 300,
      easing: 'ease-out',
      fill: 'both',
    }),
  )
  await wait(240)

  track(
    stroke.value?.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: 380,
      easing: 'ease-out',
      fill: 'both',
    }),
  )
  track(
    warm.value?.animate([{ opacity: 0 }, { opacity: 1 }], {
      duration: 420,
      easing: 'ease-out',
      fill: 'both',
    }),
  )
  await wait(460)
}

/* ── 3. 印章落版 ─────────────────────────────────────── */

async function phaseStamp(): Promise<void> {
  hideAll()

  track(
    warm.value?.animate(
      [
        { opacity: 0, transform: 'scale(1.14) rotate(3deg)' },
        { opacity: 1, transform: 'scale(1) rotate(0deg)' },
      ],
      { duration: 480, easing: EASE, fill: 'both' },
    ),
  )

  await wait(120)

  track(
    ink.value?.animate(
      [
        { opacity: 0, transform: 'scale(0.72) rotate(-9deg)', filter: 'blur(14px)' },
        { opacity: 1, transform: 'scale(1.04) rotate(0deg)', filter: 'blur(0px)', offset: 0.72 },
        { opacity: 1, transform: 'scale(1) rotate(0deg)', filter: 'blur(0px)' },
      ],
      { duration: 620, easing: SNAP, fill: 'both' },
    ),
  )

  await wait(700)
}

/* ── 循环 ────────────────────────────────────────────── */

const PHASES = [phaseDots, phaseDraw, phaseStamp]
const HOLD = 1100

async function loop(): Promise<void> {
  let i = 0
  while (alive) {
    const phase = PHASES[i % PHASES.length]
    i += 1
    try {
      await phase()
    } catch {
      return
    }
    if (!alive) return
    await wait(HOLD)
    clear()
  }
}

onMounted(() => {
  if (prefersReducedMotion()) {
    showAll()
    return
  }
  void loop()
})

onUnmounted(() => {
  alive = false
  timers.forEach((id) => window.clearTimeout(id))
  clear()
})
</script>

<template>
  <div class="mark">
    <span class="mark-glow" aria-hidden="true" />

    <svg class="mark-svg" :viewBox="LOGO_VIEWBOX" role="img" :aria-label="`${name} 标识`">
      <defs>
        <linearGradient :id="warmId" x1="0" y1="0" x2="0.35" y2="1">
          <stop offset="0" stop-color="#ffd21f" />
          <stop offset="0.55" stop-color="#ffb300" />
          <stop offset="1" stop-color="#f5820b" />
        </linearGradient>
      </defs>

      <path ref="warm" class="mark-warm" :d="LOGO_WARM" :fill="`url(#${warmId})`" fill-rule="evenodd" />
      <path ref="ink" class="mark-ink" :d="LOGO_INK" fill="currentColor" fill-rule="evenodd" />
      <path ref="stroke" class="mark-stroke" :d="LOGO_INK" pathLength="1" />

      <g ref="dotsEl" class="mark-dots" aria-hidden="true">
        <rect
          v-for="(dot, i) in dots"
          :key="i"
          :x="dot.x"
          :y="dot.y"
          :width="dotSize"
          :height="dotSize"
          rx="1.2"
        />
      </g>
    </svg>
  </div>
</template>
