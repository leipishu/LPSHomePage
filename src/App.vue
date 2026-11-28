<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import BackToTop from './components/BackToTop.vue'
import ContextMenu from './components/ContextMenu.vue'
import ImageLightbox from './components/ImageLightbox.vue'
import SearchDialog from './components/SearchDialog.vue'
import SiteFooter from './components/SiteFooter.vue'
import SiteNav from './components/SiteNav.vue'
import AboutView from './views/AboutView.vue'
import AlbumView from './views/AlbumView.vue'
import GalleryView from './views/GalleryView.vue'
import HomeView from './views/HomeView.vue'
import NotFoundView from './views/NotFoundView.vue'
import PostsView from './views/PostsView.vue'
import NotesView from './views/NotesView.vue'
import PostView from './views/PostView.vue'
import TagsView from './views/TagsView.vue'
import { hideBoot } from './core/boot'
import { installCodeCopy, labelCodeButtons } from './core/code-copy'
import { loadContributions } from './core/contributions'
import { warmCovers } from './core/covers'
import { findAlbum } from './core/gallery'
import { allPosts, findPost } from './core/posts'
import { initRouter, route } from './core/router'
import { copy, loadSite, siteState } from './core/site'
import { initTheme } from './core/theme'


const ready = ref(false)
const error = ref('')

const view = computed(() => {
  switch (route.value.name) {
    case 'posts':
      return PostsView
    case 'post':
      return PostView
    case 'notes':
      return NotesView
    case 'gallery':
      return GalleryView
    case 'album':
      // 相册不存在时走 404，别渲染一张空白页
      return route.value.slug && findAlbum(route.value.slug) ? AlbumView : NotFoundView
    case 'tags':
    case 'tag':
      return TagsView
    case 'about':
      return AboutView
    case 'notfound':
      return NotFoundView
    default:
      return HomeView
  }
})

const viewKey = computed(
  () => `${route.value.name}:${route.value.slug ?? route.value.tag ?? ''}`,
)

watch(
  [route, () => siteState.data],
  () => {
    const data = siteState.data
    if (!data) return
    const base = data.profile.name
    const name = route.value.name

    if (name === 'post' && route.value.slug) {
      const post = findPost(route.value.slug)
      document.title = post ? `${post.title} — ${base}` : `${copy().post.notFoundTitle} — ${base}`
    } else if (name === 'posts') {
      document.title = `${copy().posts.title} — ${base}`
    } else if (name === 'tag' && route.value.tag) {
      document.title = `${route.value.tag} — ${base}`
    } else if (name === 'notes') {
      document.title = `${copy().notes.title} — ${base}`
    } else if (name === 'gallery') {
      document.title = `${copy().gallery.title} — ${base}`
    } else if (name === 'album' && route.value.slug) {
      const album = findAlbum(route.value.slug)
      document.title = album ? `${album.title} — ${base}` : `${copy().notFound.title} — ${base}`
    } else if (name === 'tags') {
      document.title = `${copy().tags.title} — ${base}`
    } else if (name === 'about') {
      document.title = `${copy().about.title} — ${base}`
    } else if (name === 'notfound') {
      document.title = `${copy().notFound.title} — ${base}`
    } else {
      document.title = `${base} — ${data.profile.handle}`
    }

    // 代码块的复制按钮是 v-html 生成的，渲染完再补上无障碍标签
    void nextTick().then(() => labelCodeButtons())
  },
  { immediate: true, deep: false },
)

onMounted(async () => {
  installCodeCopy()
  initTheme()
  initRouter()

  try {
    await loadSite()
    ready.value = true
    void loadContributions()
    // 配置到位后再铺封面：头像已经由 index.html 的 preload 抢先下载
    warmCovers(allPosts().map((post) => post.cover))
  } catch (err) {
    error.value = err instanceof Error ? err.message : String(err)
  } finally {
    hideBoot()
  }
})
</script>

<template>
  <div class="backdrop" aria-hidden="true" />

  <template v-if="ready">
    <SiteNav />
    <main>
      <Transition name="page" mode="out-in">
        <component :is="view" :key="viewKey" />
      </Transition>
    </main>
    <SiteFooter />
    <BackToTop />
    <SearchDialog />
    <ImageLightbox />
    <ContextMenu />
  </template>

  <div v-else-if="error" class="empty">
    <p>站点配置没读到：{{ error }}</p>
    <p>请确认 <code>config.json</code> 可访问。</p>
  </div>
</template>
