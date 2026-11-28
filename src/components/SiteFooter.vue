<script setup lang="ts">
import { computed } from 'vue'
import Icon from '@/components/Icon.vue'
import { asset } from '@/core/env'
import { route } from '@/core/router'
import { copy, fill, site } from '@/core/site'

const config = site()
const profile = config.profile
const social = config.social
const text = copy()
const year = new Date().getFullYear()

/** 代码用 MIT，仓库里的 LICENSE 就是它 */
const licenseUrl = `${profile.repo}/blob/master/LICENSE`

/** 首页和关于页已经在正文里讲了是谁，页脚就不再重复 */
const showIntro = computed(() => route.value.name !== 'home' && route.value.name !== 'about')
</script>

<template>
  <footer class="footer">
    <div class="footer-inner">
      <span class="footer-mark" aria-hidden="true">{{ profile.name }}</span>
      <div class="footer-brand">
        <img
          class="footer-avatar"
          :src="asset(profile.avatar)"
          :alt="profile.name"
          width="38"
          height="38"
        >
        <div class="footer-id">
          <p class="footer-name">
            <span class="footer-square" aria-hidden="true" />{{ profile.name }}
          </p>
          <p class="footer-handle">@{{ profile.handle }}</p>
          <p v-if="showIntro" class="footer-line">{{ profile.statement }}</p>
        </div>
      </div>

      <nav class="footer-nav" :aria-label="text.nav.aria">
        <a
          v-for="item in social"
          :key="item.id"
          :href="item.url"
          target="_blank"
          rel="noopener noreferrer"
        >
          <Icon :name="item.icon ?? 'arrow-up-right-from-square'" :size="13" />
          {{ item.label }}
        </a>

        <a :href="profile.repo" target="_blank" rel="noopener noreferrer">
          <Icon name="code" :size="13" />
          {{ text.actions.source }}
        </a>
      </nav>
    </div>

    <div class="footer-base">
      <p>{{ fill(text.footer.rights, { year, name: profile.name }) }}</p>

      <p class="footer-licenses">
        <span>
          {{ text.footer.codeLabel }}
          <a :href="licenseUrl" target="_blank" rel="noopener noreferrer license">
            {{ text.footer.codeName }}
          </a>
        </span>
        <span class="footer-dot" aria-hidden="true" />
        <span>
          {{ text.footer.articleLabel }}
          <a :href="text.footer.licenseUrl" target="_blank" rel="noopener noreferrer license">
            {{ text.footer.articleName }}
          </a>
        </span>
      </p>
    </div>
  </footer>
</template>
