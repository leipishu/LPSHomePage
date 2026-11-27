<script setup lang="ts">
import Icon from '@/components/Icon.vue'
import { copy, fill, site } from '@/core/site'

const profile = site().profile
const text = copy()
const year = new Date().getFullYear()
</script>

<template>
  <footer class="footer">
    <div class="footer-inner">
      <span>{{ fill(text.footer.rights, { year, name: profile.name }) }}</span>
      <span class="spacer" />
      <a :href="profile.repo" target="_blank" rel="noopener noreferrer">{{ text.actions.source }}</a>
      <span class="footer-sep" aria-hidden="true">/</span>
      <a class="footer-github" :href="`https://github.com/${profile.github}`" target="_blank" rel="noopener noreferrer">
        <Icon name="github" :size="13" />
        GitHub
      </a>
    </div>
  </footer>
</template>
