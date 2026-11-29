<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import Icon from '@/components/Icon.vue'
import PostList from '@/components/PostList.vue'
import { layoutCloud, type CloudPlaced } from '@/core/cloud'
import { allTags, postsByTag } from '@/core/posts'
import { href, navigate, route } from '@/core/router'
import { copy, fill } from '@/core/site'

const text = copy()
const tags = allTags()

const current = computed(() => route.value.tag ?? '')
const list = computed(() => (current.value ? postsByTag(current.value) : []))

/* ── 词云 ─────────────────────────────────────────────── */

const SIZE_MIN = 30
const SIZE_MAX = 104
const canvas = ref<HTMLElement | null>(null)
const placed = ref<(CloudPlaced & { size: number; count: number })[]>([])
let observer: ResizeObserver | null = null

const maxCount = computed(() => Math.max(1, ...tags.map((item) => item.count)))

function ratio(count: number): number {
  return maxCount.value <= 1 ? 1 : (count - 1) / (maxCount.value - 1)
}

function fontSize(count: number): number {
  return Math.round(SIZE_MIN + ratio(count) * (SIZE_MAX - SIZE_MIN))
}

function tone(count: number): string {
  return `color-mix(in srgb, var(--fg) ${Math.round(40 + ratio(count) * 60)}%, var(--muted))`
}

/** 用临时节点量出这个词在指定字号下的宽高 */
function measure(value: string, size: number): { width: number; height: number } {
  const probe = document.createElement('span')
  probe.textContent = value
  probe.style.cssText = [
    'position:absolute',
    'visibility:hidden',
    'white-space:nowrap',
    'pointer-events:none',
    `font-size:${size}px`,
    'font-weight:500',
    'letter-spacing:-0.015em',
    'font-family:var(--sans)',
  ].join(';')
  document.body.appendChild(probe)
  const rect = probe.getBoundingClientRect()
  probe.remove()
  return { width: Math.ceil(rect.width), height: Math.ceil(rect.height) }
}

function build(): void {
  const el = canvas.value
  if (!el) return
  const width = el.clientWidth
  const height = el.clientHeight
  if (!width || !height) return

  const inputs = tags.map((item) => {
    const size = fontSize(item.count)
    const box = measure(item.tag, size)
    return {
      key: item.tag,
      // 计数是上标，横排时多占一点宽度
      width: box.width + Math.round(size * 0.34),
      height: box.height,
      weight: item.count,
      size,
      count: item.count,
    }
  })

  placed.value = layoutCloud(inputs, width, height, 8)
}

onMounted(() => {
  build()
  if (typeof ResizeObserver !== 'undefined' && canvas.value) {
    observer = new ResizeObserver(() => build())
    observer.observe(canvas.value)
  }
})

onUnmounted(() => observer?.disconnect())

// 从标签详情切回来时重新排一遍
watch(current, () => {
  if (!current.value) requestAnimationFrame(build)
})
</script>

<template>
  <div class="list-page">
    <a
      v-if="current"
      class="back-link"
      :href="href('/tags')"
      @click.prevent="navigate('/tags')"
    >
      <Icon name="arrow-left" :size="12" />
      {{ text.tags.all }}
    </a>

    <template v-if="current">
      <h1 class="tag-title">
        <span class="tag-title-hash" aria-hidden="true">#</span>{{ current }}
      </h1>
      <p class="list-lede">{{ fill(text.tags.lede, { n: list.length }) }}</p>

      <div v-if="list.length" v-reveal class="year-group">
        <PostList :posts="list" />
      </div>
      <p v-else class="empty">{{ text.tags.empty }}</p>
    </template>

    <div v-else class="tags-index">
      <h1>{{ text.tags.title }}</h1>
      <p class="list-lede">{{ fill(text.tags.indexLede, { n: tags.length }) }}</p>

      <div ref="canvas" class="cloud-canvas">
        <a
          v-for="word in placed"
          :key="word.key"
          class="cloud-word"
          :class="{ 'is-vertical': word.vertical }"
          :style="{
            left: `${word.x}px`,
            top: `${word.y}px`,
            fontSize: `${word.size}px`,
            color: tone(word.count),
          }"
          :href="href(`/tags/${encodeURIComponent(word.key)}`)"
          @click.prevent="navigate(`/tags/${encodeURIComponent(word.key)}`)"
        >
          {{ word.key }}<span class="cloud-count">{{ word.count }}</span>
        </a>
      </div>
    </div>
  </div>
</template>
