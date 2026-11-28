<script setup lang="ts">
import { computed, nextTick, onUnmounted, ref } from 'vue'
import Icon from '@/components/Icon.vue'
import { allPosts } from '@/core/posts'
import { navigate } from '@/core/router'
import type { RepoItem, SkillItem } from '@/core/site'

/**
 * 技能卡片：默认只显示图标，悬浮/聚焦/点击展开详情。
 * 详情里带上相关仓库和相关文章。
 */

const props = defineProps<{
  items: SkillItem[]
  repos: RepoItem[]
}>()

const posts = allPosts()
const repoMap = computed(() => new Map(props.repos.map((r) => [r.name, r])))

interface CardInfo {
  item: SkillItem
  repos: RepoItem[]
  posts: { slug: string; title: string }[]
}

const cards = computed<CardInfo[]>(() =>
  props.items.map((item) => ({
    item,
    repos: (item.projects ?? [])
      .map((name) => repoMap.value.get(name))
      .filter((r): r is RepoItem => Boolean(r)),
    posts: item.tags?.length
      ? posts
          .filter((post) => post.tags.some((tag) => item.tags?.includes(tag)))
          .slice(0, 3)
          .map((post) => ({ slug: post.slug, title: post.title }))
      : [],
  })),
)

const active = ref<number | null>(null)
const pos = ref({ left: 0, top: 0, below: true })
const popEl = ref<HTMLElement | null>(null)
let anchorRect: DOMRect | null = null
let closeTimer = 0
/** 上一次展开的时间：触摸时 focus / mouseenter 会先开一次，紧跟的 click 不该把它关掉 */
let openedAt = 0

/** 渲染后按实际高度决定朝下还是朝上，并夹在视口内 */
function place(): void {
  const el = popEl.value
  const rect = anchorRect
  if (!el || !rect) return

  const gap = 10
  const margin = 12
  const width = el.offsetWidth
  const height = el.offsetHeight

  const left = Math.min(
    Math.max(rect.left + rect.width / 2, margin + width / 2),
    window.innerWidth - margin - width / 2,
  )
  const spaceBelow = window.innerHeight - rect.bottom - gap - margin
  const spaceAbove = rect.top - gap - margin
  const below = spaceBelow >= height || spaceBelow >= spaceAbove

  pos.value = { left, top: below ? rect.bottom + gap : rect.top - gap, below }
}

function show(event: Event, index: number): void {
  window.clearTimeout(closeTimer)
  const el = event.currentTarget as HTMLElement
  anchorRect = el.getBoundingClientRect()
  active.value = index
  openedAt = performance.now()
  void nextTick(place)
}

function hide(): void {
  closeTimer = window.setTimeout(() => {
    active.value = null
  }, 140)
}

function keep(): void {
  window.clearTimeout(closeTimer)
}

function toggle(event: Event, index: number): void {
  if (active.value !== index) {
    show(event, index)
    return
  }
  // 刚展开的 350ms 内忽略这次 click，否则触屏上点一下会开了又关
  if (performance.now() - openedAt < 350) return
  active.value = null
}

function go(slug: string): void {
  active.value = null
  navigate(`/posts/${slug}`)
}

function onScroll(): void {
  active.value = null
}

function onDocClick(event: MouseEvent): void {
  const target = event.target as HTMLElement | null
  if (target?.closest('.skill-card') || target?.closest('.skill-pop')) return
  active.value = null
}

window.addEventListener('scroll', onScroll, { passive: true })
document.addEventListener('click', onDocClick)
onUnmounted(() => {
  window.removeEventListener('scroll', onScroll)
  document.removeEventListener('click', onDocClick)
  window.clearTimeout(closeTimer)
})
</script>

<template>
  <div class="skill-cards">
    <button
      v-for="(card, i) in cards"
      :key="card.item.name"
      class="skill-card"
      :class="{ 'is-active': active === i }"
      :style="card.item.color ? { '--skill-color': card.item.color } : undefined"
      type="button"
      :aria-label="card.item.name"
      :aria-expanded="active === i"
      @mouseenter="show($event, i)"
      @mouseleave="hide"
      @focus="show($event, i)"
      @blur="hide"
      @click="toggle($event, i)"
    >
      <Icon v-if="card.item.icon" :name="card.item.icon" :size="28" />
      <span v-else class="skill-card-fallback">{{ card.item.name.slice(0, 1) }}</span>
    </button>
  </div>

  <Teleport to="body">
    <div
      v-if="active !== null"
      ref="popEl"
      class="skill-pop"
      :class="{ 'is-above': !pos.below }"
      :style="{ left: `${pos.left}px`, top: `${pos.top}px` }"
      role="tooltip"
      @mouseenter="keep"
      @mouseleave="hide"
    >
      <div class="skill-pop-head">
        <span class="skill-pop-icon">
          <Icon :name="cards[active].item.icon ?? 'code'" :size="16" />
        </span>
        <div>
          <p class="skill-pop-name">{{ cards[active].item.name }}</p>
          <p class="skill-pop-note">{{ cards[active].item.note }}</p>
        </div>
      </div>

      <p v-if="cards[active].item.detail" class="skill-pop-detail">
        {{ cards[active].item.detail }}
      </p>

      <template v-if="cards[active].repos.length">
        <p class="skill-pop-label">项目</p>
        <ul class="skill-pop-list">
          <li v-for="repo in cards[active].repos" :key="repo.name">
            <a :href="repo.url" target="_blank" rel="noopener noreferrer">
              <span class="skill-pop-link">
                {{ repo.name }}
                <Icon name="arrow-up-right-from-square" :size="9" />
              </span>
              <span class="skill-pop-sub">{{ repo.desc }}</span>
            </a>
          </li>
        </ul>
      </template>

      <template v-if="cards[active].posts.length">
        <p class="skill-pop-label">相关文章</p>
        <ul class="skill-pop-list">
          <li v-for="post in cards[active].posts" :key="post.slug">
            <button type="button" class="skill-pop-post" @click="go(post.slug)">
              {{ post.title }}
            </button>
          </li>
        </ul>
      </template>
    </div>
  </Teleport>
</template>
