<script setup lang="ts">
import Icon from '@/components/Icon.vue'
import { coverUrl, gradientFor } from '@/core/covers'
import { shortDate, type Post } from '@/core/posts'
import { href, navigate } from '@/core/router'

/** 卡片视图：封面在上，标题/摘要/日期在下 */
defineProps<{ posts: Post[] }>()
</script>

<template>
  <ul class="post-cards">
    <li v-for="(post, i) in posts" :key="post.slug" v-reveal="i * 45" class="post-card">
      <a
        class="post-card-link"
        :href="href(`/posts/${post.slug}`)"
        @click.prevent="navigate(`/posts/${post.slug}`)"
      >
        <span class="post-card-cover">
          <img
            v-if="post.cover"
            :src="coverUrl(post.cover)"
            :alt="`${post.title} 封面`"
            loading="lazy"
            decoding="async"
          >
          <span v-else class="post-card-art" :style="{ background: gradientFor(post.slug) }">
            <Icon name="pen-nib" :size="40" />
          </span>
        </span>

        <span class="post-card-body">
          <span class="post-card-title">{{ post.title }}</span>
          <span v-if="post.summary" class="post-card-summary">{{ post.summary }}</span>

          <span class="post-card-meta">
            <time :datetime="post.date">{{ shortDate(post.date) }}</time>
            <span v-for="tag in post.tags" :key="tag" class="tag">{{ tag }}</span>
          </span>
        </span>
      </a>
    </li>
  </ul>
</template>
