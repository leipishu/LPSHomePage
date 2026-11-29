<script setup lang="ts">
import { computed, ref } from 'vue'
import Icon from '@/components/Icon.vue'
import PhotoViewer from '@/components/PhotoViewer.vue'
import { findAlbum } from '@/core/gallery'
import { formatDate } from '@/core/posts'
import { href, navigate, route } from '@/core/router'
import { copy, fill } from '@/core/site'

const text = copy()
const album = computed(() => (route.value.slug ? findAlbum(route.value.slug) : undefined))

/** 打开的是第几张，-1 表示没开 */
const viewing = ref(-1)

/** 图片加载完去掉扫光、淡入 */
function onLoaded(event: Event): void {
  const img = event.target as HTMLImageElement
  img.closest('.photo')?.classList.add('is-loaded')
}

/**
 * 缩略图缺失（相册新加了图但没跑 gen:thumbs）时退回原图。
 * 加标记防止原图也 404 时来回触发。
 */
function onError(event: Event): void {
  const img = event.target as HTMLImageElement
  if (img.dataset.fallback) return
  img.dataset.fallback = '1'
  const photo = album.value?.photos[Number(img.dataset.index)]
  if (photo) img.src = photo.src
}
</script>

<template>
  <div v-if="album" class="album-page">
    <a class="back-link" :href="href('/gallery')" @click.prevent="navigate('/gallery')">
      <Icon name="arrow-left" :size="12" />
      {{ text.gallery.back }}
    </a>

    <header class="album-head">
      <h1>{{ album.title }}</h1>
      <p class="album-meta">
        {{ formatDate(album.date) }}
        <span class="dot" aria-hidden="true">·</span>
        {{ fill(text.gallery.photos, { n: album.photos.length }) }}
      </p>
      <p v-if="album.summary" class="list-lede">{{ album.summary }}</p>
    </header>

    <div v-if="album.html.trim()" class="album-note" v-html="album.html" />

    <div class="photo-grid">
      <button
        v-for="(photo, i) in album.photos"
        :key="photo.src"
        class="photo"
        type="button"
        :aria-label="photo.caption || album.title"
        @click="viewing = i"
      >
        <img
          :src="photo.thumb"
          :alt="photo.caption"
          :width="photo.width || undefined"
          :height="photo.height || undefined"
          :data-index="i"
          :loading="i < 9 ? 'eager' : 'lazy'"
          :fetchpriority="i < 3 ? 'high' : 'auto'"
          decoding="async"
          @load="onLoaded"
          @error="onError"
        >
      </button>
    </div>

    <PhotoViewer
      :photos="album.photos"
      :index="viewing"
      :open="viewing >= 0"
      :labels="{
        close: text.gallery.close,
        prev: text.gallery.prev,
        next: text.gallery.next,
        taken: text.gallery.taken,
        size: text.gallery.size,
        file: text.gallery.file,
        download: text.gallery.download,
        downloading: text.gallery.downloading,
        info: text.gallery.info,
        hideInfo: text.gallery.hideInfo,
        loadOriginal: text.gallery.loadOriginal,
        loadingOriginal: text.gallery.loadingOriginal,
        originalLoaded: text.gallery.originalLoaded,
        loadFailed: text.gallery.loadFailed,
      }"
      @close="viewing = -1"
      @change="viewing = $event"
    />
  </div>
</template>
