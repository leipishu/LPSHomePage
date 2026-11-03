<script setup lang="ts">
defineProps<{
  progress: number
  status: string
}>()
</script>

<template>
  <div class="loading">
    <div class="loading-box">
      <div class="loading-cursor">&gt;_</div>
      <div class="loading-label">INITIALIZING</div>
      <div class="loading-bar">
        <span class="loading-fill" :style="{ width: `${progress}%` }" />
      </div>
      <div class="loading-info">
        <span class="loading-status">{{ status }}</span>
        <span class="loading-percent">{{ Math.round(progress) }}%</span>
      </div>
    </div>
  </div>
</template>
