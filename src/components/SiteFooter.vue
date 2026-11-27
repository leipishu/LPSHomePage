<script setup lang="ts">
import Icon from '@/components/Icon.vue'
import { site } from '@/core/site'

const profile = site().profile
const year = new Date().getFullYear()
</script>

<template>
  <footer class="footer">
    <div class="footer-inner">
      <span>© {{ year }} {{ profile.name }}</span>
      <span class="spacer" />
      <a :href="profile.repo" target="_blank" rel="noopener noreferrer">源码</a>
      <span class="footer-sep" aria-hidden="true">/</span>
      <a class="footer-github" :href="`https://github.com/${profile.github}`" target="_blank" rel="noopener noreferrer">
        <Icon name="github" :size="13" />
        GitHub
      </a>
    </div>
  </footer>
</template>
