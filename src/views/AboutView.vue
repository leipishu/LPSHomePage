<script setup lang="ts">
import ContributionGraph from '@/components/ContributionGraph.vue'
import Icon from '@/components/Icon.vue'
import { aboutHtml } from '@/core/about'
import { asset } from '@/core/env'
import { allPosts } from '@/core/posts'
import { copy, fill, site } from '@/core/site'

const config = site()
const profile = config.profile
const social = config.social
const text = copy()
const posts = allPosts()
const body = aboutHtml()
</script>

<template>
  <div class="list-page">
    <div class="about-head">
      <img class="about-avatar" :src="asset(profile.avatar)" :alt="profile.name" width="72" height="72">
      <div>
        <h1>{{ text.about.title }}</h1>
        <p class="list-lede">{{ profile.name }} · {{ profile.handle }}</p>
      </div>
    </div>

    <section v-reveal class="about-body">
      <div class="prose about-prose" v-html="body" />
    </section>

    <section class="section">
      <div class="section-head">
        <h2 v-reveal>{{ text.about.links }}</h2>
      </div>

      <ul v-reveal="60" class="link-list">
        <li v-for="item in social" :key="item.id">
          <a :href="item.url" target="_blank" rel="noopener noreferrer">
            <span>{{ item.label }}</span>
            <span class="link-host">{{ item.url.replace(/^https?:\/\//, '').replace(/\/$/, '') }}</span>
          </a>
        </li>
        <li>
          <a :href="profile.repo" target="_blank" rel="noopener noreferrer">
            <span>{{ text.actions.source }}</span>
            <span class="link-host">
              github
              <Icon name="arrow-up-right-from-square" :size="10" />
            </span>
          </a>
        </li>
      </ul>
    </section>

    <section class="section">
      <div class="section-head">
        <h2 v-reveal>{{ text.about.contribTitle }}</h2>
        <p v-reveal="60" class="section-note">{{ fill(text.about.contribNote, { n: posts.length }) }}</p>
      </div>
      <div v-reveal>
        <ContributionGraph />
      </div>
    </section>
  </div>
</template>
