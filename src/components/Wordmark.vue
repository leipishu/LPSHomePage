<script setup lang="ts">
import { useId } from 'vue'
import { site } from '@/core/site'
import { WORDMARK_PATH, WORDMARK_VIEWBOX } from './wordmark-paths'

/**
 * 首页标题的字标。
 *
 * 不是文字，是矢量字形：把「雷劈树」渲染后矢量化，所以不依赖访客装了什么字体。
 * 处理手法沿用标识的语言——实心字面压一层横向错位的暖色，像印刷套印偏了一点。
 */

const uid = useId()
const name = site().profile.name
const cutId = `wm-cut-${uid}`
const gradId = `wm-grad-${uid}`

const [vw, vh] = WORDMARK_VIEWBOX.split(' ').slice(2).map(Number)
/** 斜切后左下角会向左溢出，把画布补宽一点 */
const SKEW = 15
const PAD = Math.ceil(vh * Math.tan((SKEW * Math.PI) / 180))
const W = vw + PAD
const OFFSET = 22
const ECHO = -15
</script>

<template>
  <svg
    class="wordmark"
    :viewBox="`0 0 ${W} ${vh}`"
    role="img"
:aria-label="name"
    preserveAspectRatio="xMinYMid meet"
  >
    <defs>
      <linearGradient :id="gradId" x1="0" y1="0" x2="0.15" y2="1">
        <stop offset="0" stop-color="#ffffff" />
        <stop offset="0.55" stop-color="currentColor" />
        <stop offset="1" stop-color="currentColor" stop-opacity="0.9" />
      </linearGradient>

      <!-- 一道斜劈痕：字形被切开的语言和标识一致 -->
      <mask :id="cutId">
        <rect :width="W" :height="vh" fill="#fff" />
        <rect
          :x="-PAD"
          :y="vh * 0.68"
          :width="W + PAD * 2"
          :height="Math.max(10, vh * 0.05)"
          fill="#000"
          :transform="`rotate(-17 ${W / 2} ${vh / 2})`"
        />
        <rect
          :x="-PAD"
          :y="vh * 0.2"
          :width="W + PAD * 2"
          :height="Math.max(3, vh * 0.011)"
          fill="#000"
          :transform="`rotate(-17 ${W / 2} ${vh / 2})`"
        />
      </mask>
    </defs>

    <g :mask="`url(#${cutId})`" :transform="`translate(${PAD} 0) skewX(-${SKEW})`">
      <!-- 向左的淡回声 + 向右的实色错位，像信号重影 -->
      <path
        class="wm-echo"
        :d="WORDMARK_PATH"
        :transform="`translate(${ECHO} 0)`"
        fill-rule="evenodd"
      />
      <path
        class="wm-ghost"
        :d="WORDMARK_PATH"
        :transform="`translate(${OFFSET} 0)`"
        fill-rule="evenodd"
      />
      <path class="wm-text" :d="WORDMARK_PATH" :fill="`url(#${gradId})`" fill-rule="evenodd" />
    </g>
  </svg>
</template>
