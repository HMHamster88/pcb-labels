<script setup lang="ts">
import { computed } from 'vue'
import type { LabelDefinition, Project } from '@/types/models'
import { generateProjectSheets } from '@/lib/svg'
import { useI18n } from '@/i18n'
import Icon from './Icon.vue'

const props = defineProps<{
  project: Project
  labels: LabelDefinition[]
}>()

const emit = defineEmits<{
  (event: 'open'): void
  (event: 'duplicate'): void
  (event: 'export'): void
  (event: 'delete'): void
}>()

const { t, formatDate } = useI18n()

const sheets = computed(() => generateProjectSheets(props.project, props.labels))
const stickerCount = computed(() =>
  props.project.labels.reduce((sum, entry) => sum + entry.count, 0),
)
const positionCount = computed(() => props.project.labels.length)
</script>

<template>
  <article class="project-card">
    <button class="project-thumb" type="button" :title="t('projects.card.open')" @click="emit('open')">
      <span class="project-thumb-svg" v-html="sheets.pages[0]" />
      <span class="thumb-badge">
        {{ t('projects.stickers', { count: stickerCount }) }}
      </span>
    </button>

    <div class="project-card-body">
      <h3>{{ project.name }}</h3>
      <p class="meta">
        {{ t('projects.positions', { count: positionCount }) }} ·
        {{ t('projects.card.updated', { date: formatDate(project.updatedAt) }) }}
      </p>
      <div class="tag-row">
        <span class="pill">{{ t('common.instances', { count: stickerCount }) }}</span>
        <span v-if="project.labels.some((entry) => entry.mirrorX)" class="pill pill-orange">
          {{ t('common.mirrorX') }}
        </span>
        <span v-if="project.labels.some((entry) => entry.mirrorY)" class="pill pill-orange">
          {{ t('common.mirrorY') }}
        </span>
        <span v-if="project.labels.some((entry) => entry.rotation)" class="pill pill-blue">
          {{ t('common.rotated') }}
        </span>
        <span
          v-if="project.labels.some((entry) => labels.find((label) => label.id === entry.labelId)?.textOrientation === 'vertical')"
          class="pill pill-blue"
        >
          {{ t('common.verticalText') }}
        </span>
      </div>
    </div>

    <div class="project-card-foot">
      <button class="btn btn-primary btn-sm" type="button" @click="emit('open')">
        {{ t('projects.card.open') }}
      </button>
      <div class="row-actions">
        <button class="icon-btn" type="button" :title="t('projects.card.duplicate')" @click="emit('duplicate')">
          <Icon name="copy" />
        </button>
        <button class="icon-btn" type="button" :title="t('projects.card.exportJson')" @click="emit('export')">
          <Icon name="download" />
        </button>
        <button class="icon-btn danger" type="button" :title="t('projects.card.delete')" @click="emit('delete')">
          <Icon name="trash" />
        </button>
      </div>
    </div>
  </article>
</template>
