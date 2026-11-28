<script setup lang="ts">
import ContributionGraph from '@/components/ContributionGraph.vue'
import Icon from '@/components/Icon.vue'
import SkillGrid from '@/components/SkillGrid.vue'
import { aboutHtml } from '@/core/about'
import { asset } from '@/core/env'
import { allSkills, copy, site } from '@/core/site'

const config = site()
const profile = config.profile
const social = config.social
const text = copy()
const body = aboutHtml()
const skills = allSkills()

/** 去掉协议和 www.，只留可读的主机名 */
function host(url: string): string {
  return url
    .replace(/^https?:\/\//, '')
    .replace(/^www\./, '')
    .replace(/\/$/, '')
}
</script>

<template>
  <div class="list-page about-page">
    <div class="about-grid">
      <div class="about-main">
        <div class="about-head">
          <img class="about-avatar" :src="asset(profile.avatar)" :alt="profile.name" width="72" height="72">
          <div>
            <h1>{{ text.about.title }}</h1>
            <p class="list-lede">
              {{ profile.name }} · {{ profile.handle }}
              <span v-if="profile.signature" class="sig">{{ profile.signature }}</span>
            </p>
          </div>
        </div>

        <section v-reveal class="about-body">
          <div class="prose about-prose" v-html="body" />
        </section>
      </div>

      <aside v-reveal="80" class="about-rail">
        <h2 class="about-rail-title">{{ text.about.links }}</h2>

        <div class="link-cards">
          <a
            v-for="item in social"
            :key="item.id"
            class="link-card"
            :href="item.url"
            target="_blank"
            rel="noopener noreferrer"
          >
            <span class="link-card-icon">
              <Icon :name="item.icon ?? 'arrow-up-right-from-square'" :size="17" />
            </span>
            <span class="link-card-body">
              <span class="link-card-label">{{ item.label }}</span>
              <span class="link-card-host">{{ host(item.url) }}</span>
            </span>
            <Icon class="link-card-arrow" name="arrow-up-right-from-square" :size="11" />
          </a>

          <a class="link-card" :href="profile.repo" target="_blank" rel="noopener noreferrer">
            <span class="link-card-icon">
              <Icon name="code" :size="17" />
            </span>
            <span class="link-card-body">
              <span class="link-card-label">{{ text.actions.source }}</span>
              <span class="link-card-host">{{ host(profile.repo) }}</span>
            </span>
            <Icon class="link-card-arrow" name="arrow-up-right-from-square" :size="11" />
          </a>
        </div>
      </aside>
    </div>

    <div class="bento bento-about">
      <section class="bento-card bento-skills">
        <div class="bento-head">
          <h2 v-reveal>{{ text.skills.title }}</h2>
          <p v-reveal="60" class="bento-note">{{ text.skills.note }}</p>
        </div>
        <div v-reveal class="bento-fill">
          <SkillGrid :items="skills" :repos="config.repos ?? []" />
        </div>
      </section>

      <section class="bento-card bento-contrib">
        <div class="bento-head">
          <h2 v-reveal>{{ text.about.contribTitle }}</h2>
        </div>
        <div v-reveal>
          <ContributionGraph />
        </div>
      </section>
    </div>
  </div>
</template>
