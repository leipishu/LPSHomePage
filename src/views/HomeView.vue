<script setup lang="ts">
import { computed, onUnmounted, ref } from 'vue'
import ContributionGraph from '@/components/ContributionGraph.vue'
import Icon from '@/components/Icon.vue'
import LogoMark from '@/components/LogoMark.vue'
import PostList from '@/components/PostList.vue'
import SkillGrid from '@/components/SkillGrid.vue'
import Wordmark from '@/components/Wordmark.vue'
import { allAlbums } from '@/core/gallery'
import { allNotes, shortDay } from '@/core/notes'
import { allPosts, allTags, formatDate } from '@/core/posts'
import { href, navigate } from '@/core/router'
import { allSkills, fill, site } from '@/core/site'

const config = site()
const text = config.copy
const profile = config.profile
const flatSkills = allSkills()
const social = config.social
const posts = allPosts()

const latest = computed(() => posts.slice(0, 8))
const notes = allNotes()
const latestNotes = notes.slice(0, 5)
const albums = allAlbums()
const album = albums[0]
const tags = allTags()

/** 相册缩略图加载完去掉扫光 */
function onCoverLoad(event: Event): void {
  const img = event.target as HTMLImageElement
  img.closest('.bento-album-shot')?.classList.add('is-loaded')
}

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
            <template v-if="profile.signature">
              <span class="dot" aria-hidden="true" />
              <span class="sig">{{ profile.signature }}</span>
            </template>
          </p>

          <p class="hero-statement">{{ profile.statement }}</p>

          <div class="hero-actions">
            <a class="btn btn-solid" :href="href('/posts')" @click.prevent="navigate('/posts')">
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
      <div class="bento">
        <div class="bento-col is-main">
          <section class="bento-card bento-posts">
            <div class="bento-head">
              <h2 v-reveal>{{ text.home.postsTitle }}</h2>
              <a v-reveal="60" class="more" :href="href('/posts')" @click.prevent="navigate('/posts')">
                {{ fill(text.actions.allPosts, { n: posts.length }) }}
                <Icon name="arrow-right" :size="10" />
              </a>
            </div>

            <PostList v-if="latest.length" v-reveal :posts="latest" />
            <p v-else class="empty">{{ text.home.postsEmpty }}</p>
          </section>

        </div>

        <div class="bento-col is-side">
          <section v-if="latestNotes.length" class="bento-card bento-notes">
            <div class="bento-head">
              <h2 v-reveal>{{ text.home.notesTitle }}</h2>
              <a
                v-reveal="60"
                class="more"
                :href="href('/notes')"
                @click.prevent="navigate('/notes')"
              >
                {{ fill(text.actions.allNotes, { n: notes.length }) }}
                <Icon name="arrow-right" :size="10" />
              </a>
            </div>

            <ul v-reveal class="home-notes">
              <li v-for="note in latestNotes" :key="note.id">
                <a :href="href(`/notes#${note.id}`)" @click.prevent="navigate('/notes')">
                  <span class="home-note-time">{{ shortDay(note.date) }} {{ note.time }}</span>
                  <span class="home-note-text">{{ note.text }}</span>
                </a>
              </li>
            </ul>
          </section>

          <section v-if="album" class="bento-card bento-gallery">
            <div class="bento-head">
              <h2 v-reveal>{{ text.gallery.title }}</h2>
              <a
                v-reveal="60"
                class="more"
                :href="href('/gallery')"
                @click.prevent="navigate('/gallery')"
              >
                {{ fill(text.footer.gallery, { n: albums.length }) }}
                <Icon name="arrow-right" :size="10" />
              </a>
            </div>

            <a
              class="bento-album"
              :href="href(`/gallery/${album.slug}`)"
              @click.prevent="navigate(`/gallery/${album.slug}`)"
            >
              <span class="bento-album-shots">
                <span v-for="photo in album.photos.slice(0, 3)" :key="photo.src" class="bento-album-shot">
                  <img
                    :src="photo.src"
                    :alt="photo.caption"
                    loading="lazy"
                    decoding="async"
                    @load="onCoverLoad"
                  >
                </span>
              </span>

              <span class="bento-album-meta">
                <span class="bento-album-name">{{ album.title }}</span>
                <span class="bento-album-sub">
                  {{ formatDate(album.date) }}
                  <span class="dot" aria-hidden="true">·</span>
                  {{ fill(text.gallery.photos, { n: album.photos.length }) }}
                </span>
              </span>
            </a>
          </section>

          <section class="bento-card bento-tags">
            <div class="bento-head">
              <h2 v-reveal>{{ text.tags.title }}</h2>
              <a v-reveal="60" class="more" :href="href('/tags')" @click.prevent="navigate('/tags')">
                {{ fill(text.footer.tags, { n: tags.length }) }}
                <Icon name="arrow-right" :size="10" />
              </a>
            </div>

            <div v-reveal class="bento-tag-list">
              <a
                v-for="item in tags"
                :key="item.tag"
                class="bento-tag"
                :href="href(`/tags/${encodeURIComponent(item.tag)}`)"
                @click.prevent="navigate(`/tags/${encodeURIComponent(item.tag)}`)"
              >
                <span class="bento-tag-hash" aria-hidden="true">#</span>{{ item.tag }}
                <span class="bento-tag-count">{{ item.count }}</span>
              </a>
            </div>
          </section>

          <section id="skills" class="bento-card bento-skills">
            <div class="bento-head">
              <h2 v-reveal>{{ text.skills.title }}</h2>
              <p v-reveal="60" class="bento-note">{{ text.skills.note }}</p>
            </div>
            <div v-reveal class="bento-fill">
              <SkillGrid :items="flatSkills" :repos="config.repos ?? []" />
            </div>
          </section>

          <section class="bento-card bento-contrib">
            <div class="bento-head">
              <h2 v-reveal>{{ text.home.contribTitle }}</h2>
            </div>
            <div v-reveal>
              <ContributionGraph />
            </div>
          </section>
        </div>
      </div>

      <section class="section">
        <div class="section-head">
          <h2 v-reveal>{{ text.home.aboutTitle }}</h2>
          <a v-reveal="60" class="more" :href="href('/about')" @click.prevent="navigate('/about')">
            {{ text.actions.more }}
            <Icon name="arrow-right" :size="10" />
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
                <span class="link-host">
                  {{ item.url.replace(/^https?:\/\//, '').replace(/\/$/, '') }}
                </span>
              </a>
            </li>
          </ul>
        </div>
      </section>
    </div>
  </div>
</template>
