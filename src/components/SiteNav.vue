<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import Icon from '@/components/Icon.vue'
import { asset } from '@/core/env'
import { href, navigate, route } from '@/core/router'
import { openSearch } from '@/core/search'
import { copy, site } from '@/core/site'
import { currentTheme, toggleTheme } from '@/core/theme'

const profile = site().profile
const text = copy()
const theme = currentTheme

const scrolled = ref(false)

const links = [
  { name: 'posts', label: text.nav.posts, path: '/posts' },
  { name: 'notes', label: text.nav.notes, path: '/notes' },
  { name: 'gallery', label: text.nav.gallery, path: '/gallery' },
  { name: 'tags', label: text.nav.tags, path: '/tags' },
  { name: 'about', label: text.nav.about, path: '/about' },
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
      <a class="nav-brand" :href="href('/')" @click.prevent="navigate('/')">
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

      <nav class="nav-links" :aria-label="text.nav.aria">
        <a
          v-for="item in links"
          :key="item.name"
          class="nav-link"
          :class="{
            'is-active':
              active === item.name ||
              (item.name === 'posts' && active === 'post') ||
              (item.name === 'gallery' && active === 'album') ||
              (item.name === 'tags' && active === 'tag'),
          }"
          :href="href(item.path)"
          @click.prevent="navigate(item.path)"
        >
          {{ item.label }}
        </a>

        <button
          class="nav-search"
          type="button"
          :title="text.actions.searchTitle"
          :aria-label="text.actions.search"
          @click="openSearch()"
        >
          <Icon name="magnifying-glass" :size="14" />
          <span class="nav-search-label">{{ text.actions.search }}</span>
          <kbd class="nav-search-key">/</kbd>
        </button>

        <button
          class="theme-toggle"
          type="button"
          :title="theme === 'dark' ? text.actions.themeLight : text.actions.themeDark"
          :aria-label="theme === 'dark' ? text.actions.themeLight : text.actions.themeDark"
          @click="toggleTheme()"
        >
          <Icon :name="theme === 'dark' ? 'sun' : 'moon'" :size="15" />
        </button>
      </nav>
    </div>
  </header>
</template>
