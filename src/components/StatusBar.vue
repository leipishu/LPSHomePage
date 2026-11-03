<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { cfg } from '@/core/config'
import { promptCwd } from '@/core/vfs'

const bar = cfg().statusBar
const now = ref(new Date())
let timer = 0

const pad2 = (n: number) => String(n).padStart(2, '0')
const WEEKDAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT']

const clock = computed(
  () => `${pad2(now.value.getHours())}:${pad2(now.value.getMinutes())}:${pad2(now.value.getSeconds())}`,
)
const day = computed(
  () => `${WEEKDAYS[now.value.getDay()]} ${pad2(now.value.getMonth() + 1)}.${pad2(now.value.getDate())}`,
)

onMounted(() => {
  timer = window.setInterval(() => {
    now.value = new Date()
  }, 1000)
})

onUnmounted(() => window.clearInterval(timer))
</script>

<template>
  <div class="status-bar">
    <div class="sb-left">
      <span class="sb-branch">
        <span class="sb-branch-icon">⎇</span>
        <span>{{ bar.branch }}</span>
      </span>
      <span class="sb-sep">│</span>
      <span>{{ bar.encoding }}</span>
      <span class="sb-sep">│</span>
      <span>{{ bar.eol }}</span>
      <span class="sb-sep">│</span>
      <span>{{ bar.shell }}</span>
    </div>

    <div class="sb-center">
      <span class="sb-cwd">{{ promptCwd }}</span>
    </div>

    <div class="sb-right">
      <span class="sb-online">
        <span class="sb-online-dot" />
        <span>online</span>
      </span>
      <span class="sb-sep">│</span>
      <span class="sb-time">{{ clock }}</span>
      <span class="sb-sep">│</span>
      <span class="sb-date">{{ day }}</span>
    </div>
  </div>
</template>
