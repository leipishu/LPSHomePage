<script setup lang="ts">
import { computed, nextTick, onUnmounted, ref, watch } from 'vue'
import Icon from '@/components/Icon.vue'
import PostCards from '@/components/PostCards.vue'
import PostList from '@/components/PostList.vue'
import { prefersReducedMotion } from '@/core/env'
import { allPosts, allTags, filterPosts, type Post } from '@/core/posts'
import { route, setQuery } from '@/core/router'
import { copy, fill } from '@/core/site'

const text = copy()
const tags = allTags()
const total = allPosts().length

function parseTags(raw: string | undefined): string[] {
  return raw ? raw.split(',').filter(Boolean) : []
}

/** 视图：默认卡片，选择记在本地 */
const VIEW_KEY = 'leipishu:posts-view'
/** 按钮高亮与持久化用的值，点击立即生效 */
const mode = ref<'grid' | 'list'>(readMode())
/** 实际渲染的视图，等旧内容淡出之后才切，避免高度突变被看见 */
const shown = ref<'grid' | 'list'>(mode.value)
const collectionEl = ref<HTMLElement | null>(null)
let swapTimer = 0

function readMode(): 'grid' | 'list' {
  try {
    return localStorage.getItem(VIEW_KEY) === 'list' ? 'list' : 'grid'
  } catch {
    return 'grid'
  }
}

function setMode(next: 'grid' | 'list'): void {
  if (next === mode.value) return
  mode.value = next
  try {
    localStorage.setItem(VIEW_KEY, next)
  } catch {
    // 隐私模式存不了就算了
  }

  const el = collectionEl.value
  // 减少动态效果、列表为空、或容器还没挂上：直接换
  if (!el || !results.value.length || prefersReducedMotion()) {
    shown.value = next
    return
  }

  // 先淡出，换完再淡入：高度变化落在不可见的那一帧
  window.clearTimeout(swapTimer)
  el.classList.add('is-swapping')
  swapTimer = window.setTimeout(() => {
    shown.value = next
    void nextTick(() => {
      // 先让新内容以透明态落一次样式，撤掉类才会真的过渡
      void el.offsetHeight
      el.classList.remove('is-swapping')
    })
  }, 160)
}

const query = ref(route.value.query.q ?? '')
const selected = ref<string[]>(parseTags(route.value.query.tag))

const results = computed(() => filterPosts(query.value, selected.value))

const groups = computed(() => {
  const map = new Map<string, Post[]>()
  for (const post of results.value) {
    const year = post.date.slice(0, 4)
    const list = map.get(year) ?? []
    list.push(post)
    map.set(year, list)
  }
  return [...map.entries()].sort((a, b) => (a[0] < b[0] ? 1 : -1))
})

let timer = 0
watch(
  [query, selected],
  () => {
    window.clearTimeout(timer)
    timer = window.setTimeout(
      () => setQuery({ q: query.value, tag: selected.value.join(',') }),
      200,
    )
  },
  { deep: true },
)

onUnmounted(() => {
  window.clearTimeout(timer)
  window.clearTimeout(swapTimer)
})

function toggleTag(name: string): void {
  const i = selected.value.indexOf(name)
  if (i >= 0) selected.value.splice(i, 1)
  else selected.value.push(name)
}

function reset(): void {
  query.value = ''
  selected.value = []
}
</script>

<template>
  <div class="list-page">
    <h1>{{ text.posts.title }}</h1>
    <p class="list-lede">{{ fill(text.posts.lede, { n: total }) }}</p>

    <div v-reveal class="filters">
      <label class="search">
        <Icon name="magnifying-glass" :size="15" />
        <input
          v-model="query"
          type="search"
          :placeholder="text.posts.searchPlaceholder"
          :aria-label="text.actions.search"
        >
        <button v-if="query" class="search-clear" type="button" :aria-label="text.posts.searchClear" @click="query = ''">
          <Icon name="xmark" :size="12" />
        </button>
      </label>

      <div class="tag-filter" role="group" :aria-label="text.posts.filterLabel">
        <button
          v-for="item in tags"
          :key="item.tag"
          class="tag-chip"
          :class="{ 'is-on': selected.includes(item.tag) }"
          type="button"
          :aria-pressed="selected.includes(item.tag)"
          @click="toggleTag(item.tag)"
        >
          {{ item.tag }}
          <span class="tag-count">{{ item.count }}</span>
        </button>
      </div>
    </div>

    <div class="filter-summary">
      <p>
        {{ fill(text.posts.found, { n: results.length }) }}
        <button v-if="query || selected.length" class="link-btn" type="button" @click="reset">
          {{ text.posts.clear }}
        </button>
      </p>

      <div class="view-switch" role="group">
        <button
          class="view-btn"
          :class="{ 'is-on': mode === 'grid' }"
          type="button"
          :aria-pressed="mode === 'grid'"
          :title="text.posts.viewGrid"
          :aria-label="text.posts.viewGrid"
          @click="setMode('grid')"
        >
          <Icon name="table-cells-large" :size="14" />
        </button>
        <button
          class="view-btn"
          :class="{ 'is-on': mode === 'list' }"
          type="button"
          :aria-pressed="mode === 'list'"
          :title="text.posts.viewList"
          :aria-label="text.posts.viewList"
          @click="setMode('list')"
        >
          <Icon name="list-ul" :size="14" />
        </button>
      </div>
    </div>

    <div ref="collectionEl" class="post-collection">
      <div v-for="(group, gi) in groups" :key="group[0]" v-reveal="gi * 60" class="year-group">
        <p class="year-label">{{ group[0] }}</p>
        <PostCards v-if="shown === 'grid'" :posts="group[1]" />
        <PostList v-else :posts="group[1]" />
      </div>

      <p v-if="!results.length" class="empty">
        {{ text.posts.empty }}
      </p>
    </div>
  </div>
</template>
