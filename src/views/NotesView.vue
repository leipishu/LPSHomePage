<script setup lang="ts">
import { allNotes, shortDay } from '@/core/notes'
import { href, navigate } from '@/core/router'
import { copy, fill } from '@/core/site'

const text = copy()
const notes = allNotes()
</script>

<template>
  <div class="list-page">
    <h1>{{ text.notes.title }}</h1>
    <p class="list-lede">{{ fill(text.notes.lede, { n: notes.length }) }}</p>

    <ol v-if="notes.length" class="note-list">
      <li v-for="note in notes" :id="note.id" :key="note.id" class="note-item">
        <div class="note-time">
          <span class="note-day">{{ shortDay(note.date) }}</span>
          <span class="note-clock">{{ note.time }}</span>
        </div>

        <div class="note-body">
          <div class="note-text" v-html="note.html" />

          <div v-if="note.tags.length" class="note-tags">
            <a
              v-for="tag in note.tags"
              :key="tag"
              class="tag-chip is-on"
              :href="href(`/tags/${encodeURIComponent(tag)}`)"
              @click.prevent="navigate(`/tags/${encodeURIComponent(tag)}`)"
            >
              {{ tag }}
            </a>
          </div>

          <a class="note-anchor" :href="href(`/notes#${note.id}`)" aria-label="链接到这条动态">#</a>
        </div>
      </li>
    </ol>

    <p v-else class="empty">{{ text.notes.empty }}</p>
  </div>
</template>
