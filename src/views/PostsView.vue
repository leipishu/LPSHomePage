<script setup lang="ts">
import { computed, onUnmounted, ref, watch } from 'vue'
import Icon from '@/components/Icon.vue'
import PostList from '@/components/PostList.vue'
import { allPosts, allTags, filterPosts, type Post } from '@/core/posts'
import { route, setQuery } from '@/core/router'
import { copy, fill } from '@/core/site'

const text = copy()
const tags = allTags()
const total = allPosts().length

function parseTags(raw: string | undefined): string[] {
  return raw ? raw.split(',').filter(Boolean) : []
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

onUnmounted(() => window.clearTimeout(timer))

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

    <p class="filter-summary">
      {{ fill(text.posts.found, { n: results.length }) }}
      <button v-if="query || selected.length" class="link-btn" type="button" @click="reset">
        {{ text.posts.clear }}
      </button>
    </p>

    <div v-for="(group, gi) in groups" :key="group[0]" v-reveal="gi * 60" class="year-group">
      <p class="year-label">{{ group[0] }}</p>
      <PostList :posts="group[1]" />
    </div>

    <p v-if="!results.length" class="empty">
      {{ text.posts.empty }}
    </p>
  </div>
</template>
