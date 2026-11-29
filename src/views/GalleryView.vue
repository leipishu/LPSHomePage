<script setup lang="ts">
import { allAlbums, totalPhotos } from '@/core/gallery'
import { formatDate } from '@/core/posts'
import { href, navigate } from '@/core/router'
import { copy, fill } from '@/core/site'

const text = copy()
const albums = allAlbums()
const count = totalPhotos()

function onLoaded(event: Event): void {
  const img = event.target as HTMLImageElement
  img.closest('.album-cover')?.classList.add('is-loaded')
}
</script>

<template>
  <div class="list-page">
    <h1>{{ text.gallery.title }}</h1>
    <p class="list-lede">
      {{ fill(text.gallery.lede, { a: albums.length, n: count }) }}
    </p>

    <div v-if="albums.length" class="album-grid">
      <a
        v-for="album in albums"
        :key="album.slug"
        class="album-card"
        :href="href(`/gallery/${album.slug}`)"
        @click.prevent="navigate(`/gallery/${album.slug}`)"
      >
        <span class="album-cover">
          <img
            :src="album.photos[0].thumb"
            :alt="album.title"
            loading="lazy"
            decoding="async"
            @load="onLoaded"
          >
        </span>
        <span class="album-info">
          <span class="album-name">{{ album.title }}</span>
          <span class="album-sub">
            {{ formatDate(album.date) }}
            <span class="dot" aria-hidden="true">·</span>
            {{ fill(text.gallery.photos, { n: album.photos.length }) }}
          </span>
        </span>
      </a>
    </div>

    <p v-else class="empty">{{ text.gallery.empty }}</p>
  </div>
</template>
