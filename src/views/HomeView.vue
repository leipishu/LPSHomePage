<script setup lang="ts">
import { computed, onUnmounted, ref } from 'vue'
import ContributionGraph from '@/components/ContributionGraph.vue'
import Icon from '@/components/Icon.vue'
import LogoMark from '@/components/LogoMark.vue'
import PostList from '@/components/PostList.vue'
import Wordmark from '@/components/Wordmark.vue'
import { contributions } from '@/core/contributions'
import { allPosts } from '@/core/posts'
import { navigate } from '@/core/router'
import { fill, site } from '@/core/site'

const config = site()
const text = config.copy
const profile = config.profile
const skills = config.skills
const social = config.social
const posts = allPosts()

const latest = computed(() => posts.slice(0, 5))

/* 首屏鼠标交互：光标附近浮出一层更亮的网格，标识跟着轻微视差 */
const heroEl = ref<HTMLElement | null>(null)
const hot = ref(false)
let raf = 0

function onPointerMove(e: PointerEvent): void {
  if (e.pointerType !== 'mouse') return
  const el = heroEl.value
  if (!el) return
  hot.value = true
  if (raf) return
  raf = requestAnimationFrame(() => {
    raf = 0
    const box = el.getBoundingClientRect()
    const x = e.clientX - box.left
    const y = e.clientY - box.top
    el.style.setProperty('--mx', `${x}px`)
    el.style.setProperty('--my', `${y}px`)
    el.style.setProperty('--px', String((x / box.width - 0.5) * 2))
    el.style.setProperty('--py', String((y / box.height - 0.5) * 2))
  })
}

function onPointerLeave(): void {
  hot.value = false
}

onUnmounted(() => {
  if (raf) cancelAnimationFrame(raf)
})
const totalContrib = computed(() => contributions.value?.total)

</script>

<template>
  <div class="home">
    <section
      ref="heroEl"
      class="hero"
      :class="{ 'is-hot': hot }"
      @pointermove="onPointerMove"
      @pointerleave="onPointerLeave"
    >
      <div class="hero-grid" aria-hidden="true" />
      <div class="hero-inner">
        <div class="hero-copy">
          <h1 class="hero-title">
            <span class="sr-only">{{ profile.name }}</span>
            <Wordmark aria-hidden="true" />
          </h1>

          <p class="hero-meta">
            <span>{{ profile.role }}</span>
            <span class="dot" aria-hidden="true" />
            <span class="handle">{{ profile.handle }}</span>
          </p>

          <p class="hero-statement">{{ profile.statement }}</p>

          <div class="hero-actions">
            <a class="btn btn-solid" href="#/posts" @click.prevent="navigate('/posts')">
              {{ text.actions.readPosts }}
            </a>
            <a
              class="btn btn-line"
              :href="`https://github.com/${profile.github}`"
              target="_blank"
              rel="noopener noreferrer"
            >
              {{ text.actions.github }}
            </a>
          </div>
        </div>

        <LogoMark />
      </div>
    </section>

    <div class="page">
      <section id="skills" class="section">
        <div class="section-head">
          <h2 v-reveal>{{ text.home.skillsTitle }}</h2>
          <p v-reveal="60" class="section-note">{{ text.home.skillsNote }}</p>
        </div>

        <div class="skills">
          <div v-for="(group, gi) in skills" :key="group.group" v-reveal="gi * 90" class="skill-group">
            <h3 class="skill-group-name">
              <Icon v-if="group.icon" :name="group.icon" :size="13" />
              {{ group.group }}
            </h3>
            <ul class="skill-list">
              <li v-for="item in group.items" :key="item.name" class="skill-item">
                <span class="skill-name">
                  <Icon v-if="item.icon" :name="item.icon" :size="14" />
                  {{ item.name }}
                </span>
                <span class="skill-note">{{ item.note }}</span>
              </li>
            </ul>
          </div>
        </div>
      </section>

      <section class="section">
        <div class="section-head">
          <h2 v-reveal>{{ text.home.postsTitle }}</h2>
          <a v-reveal="60" class="more" href="#/posts" @click.prevent="navigate('/posts')">
            {{ fill(text.actions.allPosts, { n: posts.length }) }}
          </a>
        </div>

        <PostList v-if="latest.length" v-reveal :posts="latest" />
        <p v-else class="empty">{{ text.home.postsEmpty }}</p>
      </section>

      <section class="section">
        <div class="section-head">
          <h2 v-reveal>{{ text.home.contribTitle }}</h2>
          <p v-reveal="60" class="section-note">
            {{
              totalContrib
                ? fill(text.home.contribNote, { n: totalContrib })
                : text.home.contribNone
            }}
          </p>
        </div>
        <div v-reveal>
          <ContributionGraph />
        </div>
      </section>

      <section class="section">
        <div class="section-head">
          <h2 v-reveal>{{ text.home.aboutTitle }}</h2>
          <a v-reveal="60" class="more" href="#/about" @click.prevent="navigate('/about')">
            {{ text.actions.more }}
          </a>
        </div>

        <div v-reveal class="about-grid">
          <div class="about-copy">
            <p>{{ profile.shortBio }}</p>
          </div>

          <ul class="link-list">
            <li v-for="item in social" :key="item.id">
              <a :href="item.url" target="_blank" rel="noopener noreferrer">
                <span>{{ item.label }}</span>
                <span class="link-host">{{ item.url.replace(/^https?:\/\//, '').replace(/\/$/, '') }}</span>
              </a>
            </li>
          </ul>
        </div>
      </section>
    </div>
  </div>
</template>
