<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import Icon from './Icon.vue'
import { allPosts, filterPosts, shortDate } from '@/core/posts'
import { navigate } from '@/core/router'
import { closeSearch, searchOpen } from '@/core/search'
import { copy } from '@/core/site'

const text = copy()
const query = ref('')
const active = ref(0)
const inputEl = ref<HTMLInputElement | null>(null)

const results = computed(() => {
  const list = query.value.trim() ? filterPosts(query.value) : allPosts()
  return list.slice(0, 7)
})

watch(searchOpen, async (open) => {
  if (!open) return
  query.value = ''
  active.value = 0
  await nextTick()
  inputEl.value?.focus()
})

watch(query, () => {
  active.value = 0
})

function move(delta: number): void {
  const n = results.value.length
  if (!n) return
  active.value = (active.value + delta + n) % n
}

function open(slug: string): void {
  closeSearch()
  navigate(`/posts/${slug}`)
}

function onKey(e: KeyboardEvent): void {
  if (!searchOpen.value) return
  if (e.key === 'Escape') {
    e.preventDefault()
    closeSearch()
    return
  }
  if (e.key === 'ArrowDown') {
    e.preventDefault()
    move(1)
    return
  }
  if (e.key === 'ArrowUp') {
    e.preventDefault()
    move(-1)
    return
  }
  if (e.key === 'Enter') {
    const hit = results.value[active.value]
    if (hit) {
      e.preventDefault()
      open(hit.slug)
    }
  }
}

function onGlobalKey(e: KeyboardEvent): void {
  const target = e.target as HTMLElement | null
  const typing =
    target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA' || target?.isContentEditable

  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault()
    searchOpen.value = !searchOpen.value
    return
  }
  if (e.key === '/' && !typing && !searchOpen.value) {
    e.preventDefault()
    searchOpen.value = true
  }
}

onMounted(() => {
  window.addEventListener('keydown', onGlobalKey)
  window.addEventListener('keydown', onKey)
})

onUnmounted(() => {
  window.removeEventListener('keydown', onGlobalKey)
  window.removeEventListener('keydown', onKey)
})
</script>

<template>
  <Teleport to="body">
    <Transition name="dlg">
      <div v-if="searchOpen" class="dlg-scrim" @click.self="closeSearch()">
        <div class="dlg" role="dialog" aria-modal="true" :aria-label="text.search.title">
          <label class="dlg-field">
            <Icon name="magnifying-glass" :size="16" />
            <input
              ref="inputEl"
              v-model="query"
              type="search"
              :placeholder="text.search.placeholder"
              :aria-label="text.search.title"
            >
            <button class="dlg-esc" type="button" @click="closeSearch()">ESC</button>
          </label>

          <ul v-if="results.length" class="dlg-list">
            <li v-for="(post, i) in results" :key="post.slug">
              <button
                class="dlg-item"
                :class="{ 'is-active': i === active }"
                type="button"
                @click="open(post.slug)"
                @mouseenter="active = i"
              >
                <span class="dlg-title">{{ post.title }}</span>
                <span class="dlg-meta">{{ shortDate(post.date) }}</span>
              </button>
            </li>
          </ul>

          <p v-else class="dlg-empty">{{ text.search.empty }}</p>

          <div class="dlg-foot">
            <span><kbd>↑</kbd><kbd>↓</kbd> {{ text.search.select }}</span>
            <span><kbd>Enter</kbd> {{ text.search.open }}</span>
            <span><kbd>Esc</kbd> {{ text.search.close }}</span>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>
