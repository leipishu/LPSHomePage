<script setup lang="ts">
import { coverUrl, gradientFor } from '@/core/covers'
import { shortDate, type Post } from '@/core/posts'
import { href, navigate } from '@/core/router'

defineProps<{ posts: Post[] }>()
</script>

<template>
  <ul class="post-list">
    <li
      v-for="(post, i) in posts"
      :key="post.slug"
      v-reveal="i * 45"
      class="post-row"
    >
      <a
        class="post-link"
        :href="href(`/posts/${post.slug}`)"
        @click.prevent="navigate(`/posts/${post.slug}`)"
      >
        <span class="post-thumb" aria-hidden="true">
          <img
            v-if="post.cover"
            :src="coverUrl(post.cover)"
            :alt="`${post.title} 封面`"
            loading="lazy"
            decoding="async"
          >
          <span v-else class="post-thumb-art" :style="{ background: gradientFor(post.slug) }" />
        </span>

        <div class="post-body">
          <h3 class="post-title">{{ post.title }}</h3>
          <p v-if="post.summary" class="post-summary">{{ post.summary }}</p>

          <p class="post-meta">
            <time class="post-date" :datetime="post.date">{{ shortDate(post.date) }}</time>
            <span v-if="post.tags.length" class="post-tags">
              <span v-for="tag in post.tags" :key="tag" class="tag">{{ tag }}</span>
            </span>
          </p>
        </div>
      </a>
    </li>
  </ul>
</template>
