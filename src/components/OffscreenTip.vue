<script setup lang="ts">
defineEmits<{ reset: [] }>()
</script>

<template>
  <div class="offscreen-tip visible" role="alert">
    <span class="offscreen-tip-icon">!</span>
    <span class="offscreen-tip-text">Terminal is off-screen</span>
    <button type="button" class="offscreen-tip-btn" @click="$emit('reset')">Reset</button>
  </div>
</template>
