<script setup lang="ts">
import { computed } from 'vue'
import Icon from '@/components/Icon.vue'
import PostList from '@/components/PostList.vue'
import { allTags, postsByTag } from '@/core/posts'
import { href, navigate, route } from '@/core/router'
import { copy, fill } from '@/core/site'

const text = copy()
const tags = allTags()

const current = computed(() => route.value.tag ?? '')
const list = computed(() => (current.value ? postsByTag(current.value) : []))

/** 词云：文章多的标签更大、更亮，并做一点错落 */
const maxCount = computed(() => Math.max(1, ...tags.map((item) => item.count)))

function ratio(count: number): number {
  return maxCount.value <= 1 ? 1 : (count - 1) / (maxCount.value - 1)
}

function weight(count: number): number {
  return 1.35 + ratio(count) * 1.15
}

/** 由标签名算出的稳定偏移，避免每次渲染位置都在跳 */
function drift(tag: string): number {
  let h = 0
  for (let i = 0; i < tag.length; i += 1) h = (h * 31 + tag.charCodeAt(i)) | 0
  return (Math.abs(h) % 15) - 7
}

function tone(count: number): string {
  const pct = Math.round(45 + ratio(count) * 55)
  return `color-mix(in srgb, var(--fg) ${pct}%, var(--muted))`
}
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

      <div v-if="list.length" class="year-group">
        <PostList :posts="list" />
      </div>
      <p v-else class="empty">{{ text.tags.empty }}</p>
    </template>

    <div v-else class="tags-index">
      <h1>{{ text.tags.title }}</h1>
      <p class="list-lede">{{ fill(text.tags.indexLede, { n: tags.length }) }}</p>

      <div class="tag-cloud">
        <a
          v-for="item in tags"
          :key="item.tag"
          class="cloud-word"
          :style="{
            fontSize: `${weight(item.count).toFixed(2)}rem`,
            transform: `translateY(${drift(item.tag)}px)`,
            color: tone(item.count),
          }"
          :href="href(`/tags/${encodeURIComponent(item.tag)}`)"
          @click.prevent="navigate(`/tags/${encodeURIComponent(item.tag)}`)"
        >
          {{ item.tag }}<span class="cloud-count">{{ item.count }}</span>
        </a>
      </div>
    </div>
  </div>
</template>
