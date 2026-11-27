<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import Icon from '@/components/Icon.vue'
import { findPost, formatDate, neighbors } from '@/core/posts'
import { navigate, route } from '@/core/router'

const post = computed(() => (route.value.slug ? findPost(route.value.slug) : undefined))
const near = computed(() => (route.value.slug ? neighbors(route.value.slug) : {}))

const progress = ref(0)
let ticking = false

function update(): void {
  ticking = false
  const el = document.querySelector<HTMLElement>('.prose')
  if (!el) return
  const rect = el.getBoundingClientRect()
  const top = rect.top + window.scrollY
  const start = top - 120
  const end = top + rect.height - window.innerHeight + 140
  const p = end <= start ? 1 : (window.scrollY - start) / (end - start)
  progress.value = Math.min(1, Math.max(0, p))
}

function onScroll(): void {
  if (ticking) return
  ticking = true
  requestAnimationFrame(update)
}

onMounted(() => {
  window.addEventListener('scroll', onScroll, { passive: true })
  update()
})

onUnmounted(() => window.removeEventListener('scroll', onScroll))

function goTag(tag: string): void {
  navigate(`/posts?tag=${encodeURIComponent(tag)}`)
}

function toHeading(id: string): void {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}
</script>

<template>
  <div v-if="post" class="post-page">
    <div class="read-progress" :style="{ transform: `scaleX(${progress})` }" aria-hidden="true" />

    <div class="post-grid">
      <aside v-reveal class="post-aside">
        <div class="card">
          <p class="card-label">阅读</p>
          <p class="card-value">约 {{ post.minutes }} 分钟</p>
        </div>

        <div v-if="post.tags.length" class="card">
          <p class="card-label">标签</p>
          <div class="card-tags">
            <button
              v-for="tag in post.tags"
              :key="tag"
              class="tag tag-btn"
              type="button"
              @click="goTag(tag)"
            >
              {{ tag }}
            </button>
          </div>
        </div>

        <nav v-if="post.toc.length" class="card toc" aria-label="目录">
          <p class="card-label">目录</p>
          <button
            v-for="item in post.toc"
            :key="item.id"
            class="toc-link"
            :class="`toc-l${item.level}`"
            type="button"
            @click="toHeading(item.id)"
          >
            {{ item.text }}
          </button>
        </nav>
      </aside>

      <div class="post-main">
        <a class="back-link" href="#/posts" @click.prevent="navigate('/posts')">
          <Icon name="arrow-left" :size="12" />
          所有文章
        </a>

        <header v-reveal class="post-head">
          <h1>{{ post.title }}</h1>
          <div class="post-meta">
            <span class="meta-item">{{ formatDate(post.date) }}</span>
            <span class="meta-item">
              <Icon name="clock" :size="12" />
              约 {{ post.minutes }} 分钟
            </span>
            <span v-if="post.tags.length" class="meta-item">
              <Icon name="tag" :size="12" />
              <button
                v-for="tag in post.tags"
                :key="tag"
                class="tag-link"
                type="button"
                @click="goTag(tag)"
              >
                {{ tag }}
              </button>
            </span>
          </div>
        </header>

        <div v-reveal="80" class="prose" v-html="post.html" />

        <nav v-if="near.prev || near.next" v-reveal class="post-nav" aria-label="上下篇">
          <a
            v-if="near.prev"
            class="post-nav-item"
            :href="`#/posts/${near.prev.slug}`"
            @click.prevent="navigate(`/posts/${near.prev.slug}`)"
          >
            <span class="post-nav-dir">
              <Icon name="arrow-left" :size="11" />
              更新
            </span>
            <span class="post-nav-title">{{ near.prev.title }}</span>
          </a>
          <span v-else class="post-nav-gap" />

          <a
            v-if="near.next"
            class="post-nav-item is-next"
            :href="`#/posts/${near.next.slug}`"
            @click.prevent="navigate(`/posts/${near.next.slug}`)"
          >
            <span class="post-nav-dir">
              更早
              <Icon name="arrow-right" :size="11" />
            </span>
            <span class="post-nav-title">{{ near.next.title }}</span>
          </a>
        </nav>
      </div>
    </div>
  </div>

  <div v-else class="list-page">
    <h1>找不到这篇文章</h1>
    <p class="list-lede">
      链接可能已经失效。<a href="#/posts" @click.prevent="navigate('/posts')">看看全部文章</a>。
    </p>
  </div>
</template>
