<script setup lang="ts">
import ContributionGraph from '@/components/ContributionGraph.vue'
import { asset } from '@/core/env'
import { allPosts } from '@/core/posts'
import { site } from '@/core/site'

const config = site()
const profile = config.profile
const social = config.social
const posts = allPosts()
</script>

<template>
  <div class="list-page">
    <div class="about-head">
      <img class="about-avatar" :src="asset(profile.avatar)" :alt="profile.name" width="72" height="72">
      <div>
        <h1>关于</h1>
        <p class="list-lede">{{ profile.name }} · {{ profile.handle }}</p>
      </div>
    </div>

    <section class="section" style="border-top: none; padding-top: 36px">
      <div v-reveal class="about-grid">
        <div class="about-copy">
          <p v-for="(para, i) in profile.bio" :key="i">{{ para }}</p>
        </div>

        <ul class="link-list">
          <li v-for="item in social" :key="item.id">
            <a :href="item.url" target="_blank" rel="noopener noreferrer">
              <span>{{ item.label }}</span>
              <span class="link-host">{{ item.url.replace(/^https?:\/\//, '').replace(/\/$/, '') }}</span>
            </a>
          </li>
          <li>
            <a :href="profile.repo" target="_blank" rel="noopener noreferrer">
              <span>本站源码</span>
              <span class="link-host">github</span>
            </a>
          </li>
        </ul>
      </div>
    </section>

    <section class="section">
      <div class="section-head">
        <h2>代码记录</h2>
        <p class="section-note">{{ posts.length }} 篇文章</p>
      </div>
      <div v-reveal>
        <ContributionGraph />
      </div>
    </section>
  </div>
</template>
