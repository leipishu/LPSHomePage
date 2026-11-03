<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { execute } from '@/core/commands'
import { completeArgs, completeCommand } from '@/core/commands/complete'
import { isTouchDevice } from '@/core/env'
import { history } from '@/core/history'
import { matrixState } from '@/core/matrix'
import { promptSegs } from '@/core/prompt'
import { term, termState } from '@/core/term'
import MatrixRain from './MatrixRain.vue'

const emit = defineEmits<{ ready: [el: HTMLElement] }>()

const screenEl = ref<HTMLDivElement | null>(null)
const inputEl = ref<HTMLInputElement | null>(null)
const value = ref('')

const prompt = computed(() => promptSegs())
const ready = computed(() => termState.ready)

let sticky = true
let histIdx = 0

/* ─────────── 滚动 ─────────── */

function scrollToBottom(): void {
  const el = screenEl.value
  if (el) el.scrollTop = el.scrollHeight
}

function onScroll(): void {
  const el = screenEl.value
  if (!el) return
  sticky = el.scrollHeight - el.scrollTop - el.clientHeight < 24
}

watch(
  () => termState.lines.length,
  async () => {
    await nextTick()
    if (sticky) scrollToBottom()
  },
)

watch(ready, async (isReady) => {
  if (!isReady) return
  await nextTick()
  scrollToBottom()
  if (!isTouchDevice()) inputEl.value?.focus()
})

/* ─────────── 焦点 ─────────── */

function onScreenClick(e: MouseEvent): void {
  if (e.target instanceof Element && e.target.closest('a')) return
  if (window.getSelection()?.toString()) return
  inputEl.value?.focus()
}

/* ─────────── 执行 ─────────── */

function submit(): void {
  const raw = value.value
  const cmd = raw.trim()
  value.value = ''
  histIdx = history.size()

  if (!cmd) {
    term.segs(promptSegs())
    return
  }

  // 先取提示符快照，cd 之后路径会变
  const promptSnapshot = promptSegs()
  history.push(cmd)
  histIdx = history.size()
  term.segs([...promptSnapshot, { text: cmd, cls: 'cmd' }])
  void execute(cmd)
}

function showCandidates(input: string, matches: string[]): void {
  term.segs([...promptSegs(), { text: input, cls: 'cmd' }])
  term.text(matches.join('   '))
}

function complete(): void {
  const raw = value.value
  const space = raw.indexOf(' ')

  if (space === -1) {
    const matches = completeCommand(raw)
    if (matches.length === 1) value.value = `${matches[0]} `
    else if (matches.length > 1) showCandidates(raw, matches)
    return
  }

  const head = raw.slice(0, space)
  const partial = raw.slice(space + 1)
  const matches = completeArgs(head, partial)
  if (matches.length === 1) value.value = `${head} ${matches[0]}`
  else if (matches.length > 1) showCandidates(raw, matches)
}

function recallHistory(delta: number): void {
  const size = history.size()
  if (!size) return

  histIdx = Math.min(Math.max(histIdx + delta, 0), size)
  value.value = histIdx === size ? '' : history.at(histIdx)
  nextTick(() => {
    const input = inputEl.value
    if (!input) return
    input.setSelectionRange(input.value.length, input.value.length)
  })
}

function onKeyDown(e: KeyboardEvent): void {
  if (e.isComposing) return

  switch (e.key) {
    case 'Enter':
      e.preventDefault()
      submit()
      return
    case 'ArrowUp':
      e.preventDefault()
      recallHistory(-1)
      return
    case 'ArrowDown':
      e.preventDefault()
      recallHistory(1)
      return
    case 'Tab':
      e.preventDefault()
      complete()
      return
    case 'l':
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault()
        term.clear()
      }
      return
    case 'c':
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault()
        term.segs([...promptSegs(), { text: `${value.value}^C`, cls: 'cmd' }])
        value.value = ''
        histIdx = history.size()
      }
      return
    case 'u':
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault()
        value.value = ''
      }
      return
    default:
      return
  }
}

onMounted(() => {
  if (screenEl.value) emit('ready', screenEl.value)
})
</script>

<template>
  <div class="screen-wrap">
    <div
      ref="screenEl"
      class="screen"
      role="log"
      aria-live="polite"
      @scroll.passive="onScroll"
      @click="onScreenClick"
    >
      <template v-for="line in termState.lines" :key="line.id">
        <a
          v-if="line.type === 'link'"
          class="link"
          :href="line.link.url"
          target="_blank"
          rel="noopener noreferrer"
        >
          <span class="name">{{ line.link.name }}</span>
          <span class="desc">{{ line.link.desc }}</span>
          <span class="go">↗</span>
        </a>

        <pre v-else-if="line.type === 'banner'" class="banner term-banner">{{ line.text }}</pre>

        <div v-else class="line">
          <span v-for="(seg, i) in line.segs" :key="i" :class="seg.cls">{{ seg.text }}</span>
        </div>
      </template>

      <div v-if="ready" class="line input-line">
        <span class="prompt">
          <span v-for="(seg, i) in prompt" :key="i" :class="seg.cls">{{ seg.text }}</span>
        </span>
        <input
          ref="inputEl"
          v-model="value"
          type="text"
          autocomplete="off"
          autocorrect="off"
          autocapitalize="off"
          spellcheck="false"
          aria-label="Terminal input"
          @keydown="onKeyDown"
        >
      </div>
    </div>

    <MatrixRain v-if="matrixState.active" />
  </div>
</template>
