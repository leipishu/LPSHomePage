<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import Icon from '@/components/Icon.vue'
import { findPost, formatDate, neighbors, relatedPosts, shortDate } from '@/core/posts'
import { href, navigate, route } from '@/core/router'
import { copy, fill } from '@/core/site'

const text = copy()
const post = computed(() => (route.value.slug ? findPost(route.value.slug) : undefined))
const near = computed(() => (route.value.slug ? neighbors(route.value.slug) : {}))
const related = computed(() => {
  if (!route.value.slug) return []
  // 上下篇已经在底部单独列了，这里去掉避免重复
  const skip = new Set([near.value.prev?.slug, near.value.next?.slug].filter(Boolean))
  return relatedPosts(route.value.slug, 5)
    .filter((item) => !skip.has(item.slug))
    .slice(0, 3)
})

const progress = ref(0)
const activeId = ref('')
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

  // 目录高亮：取最后一个已经滚过标题线的章节
  const heads = el.querySelectorAll<HTMLElement>('h2[id], h3[id]')
  let current = ''
  for (const head of heads) {
    if (head.getBoundingClientRect().top <= 140) current = head.id
    else break
  }
  activeId.value = current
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
  navigate(`/tags/${encodeURIComponent(tag)}`)
}

function toHeading(id: string): void {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}
</script>

<template>
  <div v-if="post" class="post-page">
    <div class="read-progress" :style="{ '--p': progress }" aria-hidden="true" />

    <div class="post-grid">
      <aside v-reveal class="post-aside">
        <div class="card">
          <p class="card-label">{{ text.post.reading }}</p>
          <p class="card-value">{{ fill(text.post.minutes, { n: post.minutes }) }}</p>
        </div>

        <div v-if="post.tags.length" class="card">
          <p class="card-label">{{ text.post.tags }}</p>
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

        <nav v-if="post.toc.length" class="card toc" :aria-label="text.post.toc">
          <p class="card-label">{{ text.post.toc }}</p>
          <button
            v-for="item in post.toc"
            :key="item.id"
            class="toc-link"
            :class="[`toc-l${item.level}`, { 'is-active': activeId === item.id }]"
            type="button"
            @click="toHeading(item.id)"
          >
            {{ item.text }}
          </button>
        </nav>
      </aside>

      <div class="post-main">
        <a class="back-link" :href="href('/posts')" @click.prevent="navigate('/posts')">
          <Icon name="arrow-left" :size="12" />
          {{ text.post.back }}
        </a>

        <header v-reveal class="post-head">
          <h1>{{ post.title }}</h1>
          <div class="post-meta">
            <span class="meta-item">{{ formatDate(post.date) }}</span>
            <span class="meta-item">
              <Icon name="clock" :size="12" />
              {{ fill(text.post.minutes, { n: post.minutes }) }}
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

        <div class="prose" v-html="post.html" />

        <p class="post-license">
          {{ text.post.licensePrefix }}
          <a :href="text.post.licenseUrl" target="_blank" rel="noopener noreferrer license">
            {{ text.post.licenseName }}
          </a>
          {{ text.post.licenseSuffix }}
        </p>

        <section v-if="related.length" v-reveal class="post-related">
          <h2 class="post-related-title">{{ text.post.related }}</h2>
          <ul>
            <li v-for="item in related" :key="item.slug">
              <a :href="href(`/posts/${item.slug}`)" @click.prevent="navigate(`/posts/${item.slug}`)">
                <span class="post-related-name">{{ item.title }}</span>
                <span class="post-related-meta">{{ shortDate(item.date) }} · {{ item.tags[0] }}</span>
              </a>
            </li>
          </ul>
        </section>

        <nav v-if="near.prev || near.next" v-reveal class="post-nav" aria-label="上下篇">
          <a
            v-if="near.prev"
            class="post-nav-item"
            :href="href(`/posts/${near.prev.slug}`)"
            @click.prevent="navigate(`/posts/${near.prev.slug}`)"
          >
            <span class="post-nav-dir">
              <Icon name="arrow-left" :size="11" />
              {{ text.post.newer }}
            </span>
            <span class="post-nav-title">{{ near.prev.title }}</span>
          </a>
          <span v-else class="post-nav-gap" />

          <a
            v-if="near.next"
            class="post-nav-item is-next"
            :href="href(`/posts/${near.next.slug}`)"
            @click.prevent="navigate(`/posts/${near.next.slug}`)"
          >
            <span class="post-nav-dir">
              {{ text.post.older }}
              <Icon name="arrow-right" :size="11" />
            </span>
            <span class="post-nav-title">{{ near.next.title }}</span>
          </a>
        </nav>
      </div>
    </div>
  </div>

  <div v-else class="list-page">
    <h1>{{ text.post.notFoundTitle }}</h1>
    <p class="list-lede">
      {{ text.post.notFoundLede }}
      <a :href="href('/posts')" @click.prevent="navigate('/posts')">{{ text.post.back }}</a>
    </p>
  </div>
</template>
