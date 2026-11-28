<script setup lang="ts">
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
        <time class="post-date" :datetime="post.date">{{ shortDate(post.date) }}</time>

        <div class="post-body">
          <h3 class="post-title">{{ post.title }}</h3>
          <p v-if="post.summary" class="post-summary">{{ post.summary }}</p>
        </div>

        <div v-if="post.tags.length" class="post-tags">
          <span v-for="tag in post.tags" :key="tag" class="tag">{{ tag }}</span>
        </div>
      </a>
    </li>
  </ul>
</template>
