<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAppStore } from '@/stores/app'
import { useI18n } from '@/i18n'
import { generateProjectSheets } from '@/lib/svg'
import Icon from '@/components/Icon.vue'

const store = useAppStore()
const route = useRoute()
const router = useRouter()
const { t } = useI18n()

const projectId = computed(() => String(route.params.id ?? ''))
const project = computed(() => store.getProject(projectId.value))
const sheets = computed(() =>
  project.value
    ? generateProjectSheets(project.value, store.labels)
    : { pages: [], pageCount: 0, instanceCount: 0 },
)

async function print(): Promise<void> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    await document.fonts.ready
  }
  window.print()
}

function back(): void {
  if (project.value) router.push(`/project/${project.value.id}`)
  else router.push('/')
}
</script>

<template>
  <main class="print-view">
    <div class="print-toolbar no-print">
      <button class="btn" type="button" @click="back">
        <Icon name="chevron-left" />
        {{ t('print.back') }}
      </button>
      <div class="print-toolbar-title">
        <strong>{{ project?.name ?? t('print.title') }}</strong>
        <span class="hint">{{ t('print.hint') }}</span>
      </div>
      <button class="btn btn-primary" type="button" @click="print">
        <Icon name="print" />
        {{ t('print.print') }}
      </button>
    </div>

    <div v-if="project && project.labels.length" class="print-pages">
      <div v-for="(page, index) in sheets.pages" :key="index" class="print-page-wrap">
        <div class="print-page" v-html="page" />
        <div class="print-page-label no-print">
          {{ t('print.pageOf', { page: index + 1, total: sheets.pageCount }) }}
        </div>
      </div>
    </div>

    <div v-else class="empty-state no-print">
      <div class="empty-icon"><Icon name="print" :size="30" /></div>
      <h2>{{ t('print.noLabels') }}</h2>
      <button class="btn" type="button" @click="back">{{ t('print.back') }}</button>
    </div>
  </main>
</template>
