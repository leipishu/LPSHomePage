<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import Icon from '@/components/Icon.vue'
import { asset } from '@/core/env'
import { navigate, route } from '@/core/router'
import { site } from '@/core/site'
import { openSearch } from '@/core/search'
import { currentTheme, toggleTheme } from '@/core/theme'

const profile = site().profile
const theme = currentTheme

const scrolled = ref(false)

const links = [
  { name: 'posts', label: '文章', path: '/posts' },
  { name: 'about', label: '关于', path: '/about' },
] as const

const active = computed(() => route.value.name)

function onScroll(): void {
  scrolled.value = window.scrollY > 12
}

onMounted(() => {
  onScroll()
  window.addEventListener('scroll', onScroll, { passive: true })
})

onUnmounted(() => window.removeEventListener('scroll', onScroll))
</script>

<template>
  <header class="nav" :class="{ 'is-scrolled': scrolled }">
    <div class="nav-inner">
      <a class="nav-brand" href="#/" @click.prevent="navigate('/')">
        <img
          class="nav-avatar"
          :src="asset(profile.avatar)"
          :alt="profile.name"
          width="30"
          height="30"
          draggable="false"
        >
        <span class="brand-text">{{ profile.name }}</span>
      </a>

      <nav class="nav-links" aria-label="主导航">
        <a
          v-for="item in links"
          :key="item.name"
          class="nav-link"
          :class="{ 'is-active': active === item.name || (item.name === 'posts' && active === 'post') }"
          :href="`#${item.path}`"
          @click.prevent="navigate(item.path)"
        >
          {{ item.label }}
        </a>

        <button
          class="nav-icon"
          type="button"
          title="搜索（按 / 或 ⌘K）"
          aria-label="搜索文章"
          @click="openSearch()"
        >
          <Icon name="magnifying-glass" :size="15" />
        </button>

        <button
          class="theme-toggle"
          type="button"
          :title="theme === 'dark' ? '切换到浅色' : '切换到深色'"
          :aria-label="theme === 'dark' ? '切换到浅色' : '切换到深色'"
          @click="toggleTheme()"
        >
          <Icon :name="theme === 'dark' ? 'sun' : 'moon'" :size="15" />
        </button>
      </nav>
    </div>
  </header>
</template>
