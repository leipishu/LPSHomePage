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

/**
 * 首页和关于页的正文里已经交代了"我是谁"和全部社交入口，
 * 页脚再摆一遍头像 + 链接就是重复信息，所以这两页只保留底部版权行。
 */
const showBlock = computed(() => route.value.name !== 'home' && route.value.name !== 'about')
</script>

<template>
  <footer class="footer" :class="{ 'is-compact': !showBlock }">
    <span class="footer-rule" aria-hidden="true" />

    <div v-if="showBlock" class="footer-inner">
      <span class="footer-mark" aria-hidden="true">{{ profile.name }}</span>

      <div class="footer-brand">
        <img
          class="footer-avatar"
          :src="asset(profile.avatar)"
          :alt="profile.name"
          width="46"
          height="46"
        >
        <div class="footer-id">
          <p class="footer-name">
            <span class="footer-square" aria-hidden="true" />{{ profile.name }}
          </p>
          <p class="footer-handle">
            <span>@{{ profile.handle }}</span>
            <span v-if="profile.signature" class="sig">{{ profile.signature }}</span>
          </p>
          <p class="footer-line">{{ profile.statement }}</p>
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
          <Icon :name="item.icon ?? 'arrow-up-right-from-square'" :size="14" />
          <span>{{ item.label }}</span>
        </a>

        <a :href="profile.repo" target="_blank" rel="noopener noreferrer">
          <Icon name="code" :size="14" />
          <span>{{ text.actions.source }}</span>
        </a>
      </nav>
    </div>

    <div class="footer-base">
      <p class="footer-rights">
        <span class="footer-square" aria-hidden="true" />
        <span>{{ fill(text.footer.rights, { year, name: profile.name }) }}</span>
      </p>

      <div class="footer-meta">
        <p class="footer-licenses">
          <span>
            <span class="footer-license-label">{{ text.footer.codeLabel }}</span>
            <a :href="licenseUrl" target="_blank" rel="noopener noreferrer license">
              {{ text.footer.codeName }}
            </a>
          </span>
          <span class="footer-dot" aria-hidden="true" />
          <span>
            <span class="footer-license-label">{{ text.footer.articleLabel }}</span>
            <a :href="text.footer.licenseUrl" target="_blank" rel="noopener noreferrer license">
              {{ text.footer.articleName }}
            </a>
          </span>
        </p>
      </div>
    </div>
  </footer>
</template>
