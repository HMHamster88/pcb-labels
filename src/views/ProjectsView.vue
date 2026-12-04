<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAppStore } from '@/stores/app'
import { useI18n } from '@/i18n'
import { useToast } from '@/composables/useToast'
import { useConfirm } from '@/composables/useConfirm'
import { ImportError } from '@/lib/project-json'
import { downloadProjectJson } from '@/lib/download'
import ProjectCard from '@/components/ProjectCard.vue'
import Icon from '@/components/Icon.vue'

const store = useAppStore()
const router = useRouter()
const { t } = useI18n()
const { showToast } = useToast()
const { confirmDialog } = useConfirm()

const importInput = ref<HTMLInputElement | null>(null)

function createProject(): void {
  const project = store.createProject(t('projects.new'))
  showToast(t('toast.projectCreated'), 'success')
  router.push(`/project/${project.id}`)
}

function openProject(id: string): void {
  router.push(`/project/${id}`)
}

function duplicateProject(id: string): void {
  const copy = store.duplicateProject(id, t('projects.copySuffix'))
  if (copy) showToast(t('toast.projectDuplicated'), 'success')
}

function exportProject(id: string): void {
  const project = store.getProject(id)
  const json = store.exportProjectJson(id)
  if (!project || !json) return
  downloadProjectJson(project.name, json)
  showToast(t('toast.exported'), 'success')
}

async function deleteProject(id: string): Promise<void> {
  const project = store.getProject(id)
  if (!project) return
  const confirmed = await confirmDialog({
    title: t('projects.deleteTitle'),
    message: t('projects.deleteMessage', { name: project.name }),
    confirmText: t('confirm.delete'),
    cancelText: t('confirm.cancel'),
    danger: true,
  })
  if (!confirmed) return
  store.deleteProject(id)
  showToast(t('toast.projectDeleted'), 'success')
}

function pickImport(): void {
  importInput.value?.click()
}

async function onImportFile(event: Event): Promise<void> {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return
  try {
    const text = await file.text()
    const result = store.importProject(text)
    showToast(
      t('projects.importSummary', {
        name: result.project.name,
        labels: result.addedLabels,
      }),
      'success',
    )
    router.push(`/project/${result.project.id}`)
  } catch (error) {
    const code = error instanceof ImportError ? error.code : 'error.unknown'
    showToast(t('projects.importFailed', { error: t(code) }), 'error', 5200)
  }
}

function loadDemo(): void {
  if (
    store.loadDemo({
      weather: t('demo.weather'),
      robot: t('demo.robot'),
    })
  ) {
    showToast(t('toast.demoLoaded'), 'success')
  }
}
</script>

<template>
  <main class="page projects-page">
    <div class="page-head">
      <div>
        <div class="eyebrow">{{ t('nav.projects') }}</div>
        <h1>{{ t('projects.title') }}</h1>
        <p class="page-subtitle">{{ t('projects.subtitle') }}</p>
      </div>
      <div class="page-actions">
        <button class="btn" type="button" @click="pickImport">
          <Icon name="upload" />
          {{ t('projects.import') }}
        </button>
        <button class="btn btn-primary" type="button" @click="createProject">
          <Icon name="plus" />
          {{ t('projects.new') }}
        </button>
        <input
          ref="importInput"
          type="file"
          accept="application/json,.json"
          class="visually-hidden"
          @change="onImportFile"
        />
      </div>
    </div>

    <div v-if="store.projects.length" class="projects-grid">
      <ProjectCard
        v-for="project in store.projects"
        :key="project.id"
        :project="project"
        :labels="store.labels"
        @open="openProject(project.id)"
        @duplicate="duplicateProject(project.id)"
        @export="exportProject(project.id)"
        @delete="deleteProject(project.id)"
      />
      <button class="project-new-card" type="button" @click="createProject">
        <span class="plus-circle"><Icon name="plus" :size="22" /></span>
        <strong>{{ t('projects.new') }}</strong>
        <span class="hint">{{ t('projects.emptyText') }}</span>
      </button>
    </div>

    <div v-else class="empty-state">
      <div class="empty-icon"><Icon name="grid" :size="30" /></div>
      <h2>{{ t('projects.emptyTitle') }}</h2>
      <p>{{ t('projects.emptyText') }}</p>
      <div class="empty-actions">
        <button class="btn btn-primary" type="button" @click="createProject">
          <Icon name="plus" />
          {{ t('projects.new') }}
        </button>
        <button v-if="!store.labels.length" class="btn" type="button" @click="loadDemo">
          <Icon name="list" />
          {{ t('projects.loadDemo') }}
        </button>
      </div>
    </div>
  </main>
</template>
