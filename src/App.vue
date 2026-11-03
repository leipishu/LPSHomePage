<script setup lang="ts">
import { computed, onMounted, provide, ref } from 'vue'
import BootScreen from './components/BootScreen.vue'
import ConfigError from './components/ConfigError.vue'
import ContextMenu from './components/ContextMenu.vue'
import CursorGlow from './components/CursorGlow.vue'
import Dpad from './components/Dpad.vue'
import HeroPanel from './components/HeroPanel.vue'
import OffscreenTip from './components/OffscreenTip.vue'
import SnakeBackground from './components/SnakeBackground.vue'
import TerminalWindow from './components/TerminalWindow.vue'
import ThemeBar from './components/ThemeBar.vue'
import { asset } from './core/asset'
import { initCommands } from './core/commands'
import { configState, loadConfig } from './core/config'
import { sleep } from './core/env'
import { playIntro } from './core/intro'
import { exitPlayer, snakeState } from './core/snake'
import { termState } from './core/term'
import { initTheme } from './composables/useTheme'
import { startThemedCursor } from './composables/useThemedCursor'
import { useWindowController } from './composables/useWindow'
import { windowKey } from './composables/windowKey'

const win = useWindowController()
provide(windowKey, win)

const { offscreen } = win

const booting = ref(true)
const progress = ref(4)
const status = ref('booting...')
const error = ref('')

const config = computed(() => configState.data)
const playing = computed(() => snakeState.mode !== 'ai')

function step(value: number, text: string): void {
  progress.value = value
  status.value = text
}

function preloadImage(src: string): Promise<void> {
  return new Promise((resolve) => {
    if (!src) {
      resolve()
      return
    }
    const img = new Image()
    img.onload = () => resolve()
    img.onerror = () => resolve()
    img.src = src
  })
}

function setFavicon(href: string): void {
  if (!href) return
  let link = document.querySelector<HTMLLinkElement>('link[rel="icon"]')
  if (!link) {
    link = document.createElement('link')
    link.rel = 'icon'
    document.head.appendChild(link)
  }
  link.href = asset(href)
}

onMounted(async () => {
  try {
    const data = await loadConfig()
    step(22, 'reading config')

    document.title = data.profile.pageTitle || data.profile.username
    setFavicon(data.profile.favicon)
    initTheme()

    step(38, 'rendering hero')
    await preloadImage(asset(data.profile.avatar))

    step(52, 'loading assets')
    initCommands()

    step(64, 'starting shell')
    await sleep(60)

    step(84, 'wiring events')
    await sleep(120)

    step(100, 'ready')
    await sleep(320)

    booting.value = false
    await sleep(460)

    await playIntro()
    termState.ready = true

    if (data.features.themedCursor !== false) startThemedCursor()
  } catch (err) {
    error.value = err instanceof Error ? err.message : String(err)
    booting.value = false
  }
})
</script>

<template>
  <Transition name="boot">
    <BootScreen v-if="booting" :progress="progress" :status="status" />
  </Transition>

  <ConfigError v-if="!booting && error" :message="error" />

  <template v-if="!booting && !error && config">
    <CursorGlow v-if="config.features.cursorGlow !== false" />

    <SnakeBackground v-if="config.snake.enabled" />

    <button
      v-if="playing"
      class="exit-game-btn"
      type="button"
      title="Exit game (ESC)"
      @click="exitPlayer()"
    >
      <span class="esc-key">ESC</span>
    </button>

    <div class="wrap">
      <div class="layout">
        <HeroPanel />
        <ThemeBar />
        <TerminalWindow />
      </div>
    </div>

    <Dpad />

    <ContextMenu v-if="config.features.contextMenu !== false" />

    <OffscreenTip v-if="offscreen" @reset="win.reset()" />
  </template>
</template>
