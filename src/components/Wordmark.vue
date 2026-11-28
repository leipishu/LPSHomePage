<script setup lang="ts">
import { onUnmounted, ref, useId } from 'vue'
import { site } from '@/core/site'
import { WORDMARK_PATHS, WORDMARK_VIEWBOX } from './wordmark-glyphs'

/**
 * 首页标题的字标。
 *
 * 不是文字，是矢量字形：每一笔都是按笔画骨架手绘的块，不依赖访客装了什么字体。
 * 收笔处甩出闪电一样的刀锋，字的骨架仍然清楚。
 * 配色沿用标识的语言——实心字面压一层横向错位的暖色，像印刷套印偏了一点。
 *
 * 彩蛋：点一下字标，一道闪电劈过去，字跟着抖一下。
 */

const uid = useId()
const name = site().profile.name
const gradId = `wm-grad-${uid}`

const [vw, vh] = WORDMARK_VIEWBOX.split(' ').slice(2).map(Number)
/** 斜切后左下角会向左溢出，把画布补宽一点 */
const SKEW = 15
const PAD = Math.ceil(vh * Math.tan((SKEW * Math.PI) / 180))
const W = vw + PAD
const OFFSET = 22
const ECHO = -15

/** 闪电：从左上劈到右下，折几道 */
const BOLT = [
  [-80, 10],
  [W * 0.19, 292],
  [W * 0.1, 424],
  [W * 0.43, 556],
  [W * 0.33, 700],
  [W * 0.69, 812],
  [W * 0.6, 906],
  [W + 80, 1010],
]
  .map(([x, y], i) => `${i ? 'L' : 'M'}${Math.round(x)} ${Math.round(y)}`)
  .join(' ')

const zapped = ref(false)
let timer = 0

function zap(): void {
  window.clearTimeout(timer)
  zapped.value = false
  // 下一帧再加类，保证连点也能重新播动画
  requestAnimationFrame(() => {
    zapped.value = true
  })
  timer = window.setTimeout(() => {
    zapped.value = false
  }, 1000)
}

onUnmounted(() => window.clearTimeout(timer))
</script>

<template>
  <svg
    class="wordmark"
    :viewBox="`0 0 ${W} ${vh}`"
    :style="{ '--wm-off': `${OFFSET}px`, '--wm-echo': `${ECHO}px` }"
    role="img"
    :aria-label="name"
    preserveAspectRatio="xMinYMid meet"
    @pointerdown="zap"
  >
    <defs>
      <linearGradient :id="gradId" x1="0" y1="0" x2="0.15" y2="1">
        <stop offset="0" stop-color="#ffffff" />
        <stop offset="0.55" stop-color="currentColor" />
        <stop offset="1" stop-color="currentColor" stop-opacity="0.9" />
      </linearGradient>
    </defs>

    <g :transform="`translate(${PAD} 0) skewX(-${SKEW})`">
      <g class="wm-jolt" :class="{ 'is-zapped': zapped }">
        <!-- 向左的淡回声 + 向右的实色错位，像信号重影；偏移跟着鼠标走 -->
        <g class="wm-echo">
          <path v-for="(d, i) in WORDMARK_PATHS" :key="`e${i}`" :d="d" fill-rule="nonzero" />
        </g>
        <g class="wm-ghost">
          <path v-for="(d, i) in WORDMARK_PATHS" :key="`g${i}`" :d="d" fill-rule="nonzero" />
        </g>
        <g class="wm-text" :fill="`url(#${gradId})`">
          <path v-for="(d, i) in WORDMARK_PATHS" :key="`t${i}`" :d="d" fill-rule="nonzero" />
        </g>

        <!-- 被劈中时的过曝白 -->
        <g class="wm-flash">
          <path v-for="(d, i) in WORDMARK_PATHS" :key="`f${i}`" :d="d" fill-rule="nonzero" />
        </g>

        <!-- 那道闪电本身 -->
        <path class="wm-bolt-glow" :d="BOLT" pathLength="1" />
        <path class="wm-bolt" :d="BOLT" pathLength="1" />
      </g>
    </g>
  </svg>
</template>
