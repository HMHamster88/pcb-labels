<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAppStore } from '@/stores/app'
import { useI18n } from '@/i18n'
import { useToast } from '@/composables/useToast'
import { generateProjectSheets } from '@/lib/svg'
import { clamp, formatNumber } from '@/lib/format'
import { downloadProjectJson, downloadProjectSheets } from '@/lib/download'
import type { ProjectLabelEntry } from '@/types/models'
import AddLabelDialog from '@/components/AddLabelDialog.vue'
import SheetPreview from '@/components/SheetPreview.vue'
import Icon from '@/components/Icon.vue'

const store = useAppStore()
const route = useRoute()
const router = useRouter()
const { t } = useI18n()
const { showToast } = useToast()

const projectId = computed(() => String(route.params.id ?? ''))
const project = computed(() => store.getProject(projectId.value))

const sheets = computed(() =>
  project.value
    ? generateProjectSheets(project.value, store.labels)
    : { pages: [], pageCount: 0, instanceCount: 0 },
)

const currentPage = ref(0)
const zoom = ref(0.7)
const workspace = ref<HTMLElement | null>(null)
const addDialogOpen = ref(false)
const selectedEntryId = ref<string | null>(null)
const nameDraft = ref('')

const BASE_WIDTH_PX = (210 * 96) / 25.4
const zoomPercent = computed(() => Math.round(zoom.value * 100))
const currentSvg = computed(() => sheets.value.pages[currentPage.value] ?? '')
const positionsCount = computed(() => project.value?.labels.length ?? 0)
const usedLabelIds = computed(() => project.value?.labels.map((entry) => entry.labelId) ?? [])

watch(
  () => project.value?.name,
  (name) => {
    if (name !== undefined) nameDraft.value = name
  },
  { immediate: true },
)

watch(
  () => sheets.value.pageCount,
  (count) => {
    if (currentPage.value >= count) currentPage.value = Math.max(0, count - 1)
  },
)

watch(
  () => projectId.value,
  () => {
    currentPage.value = 0
    nextTick(() => fitZoom())
  },
)

function fitZoom(): void {
  const element = workspace.value
  if (!element) return
  const available = Math.max(320, element.clientWidth - 64)
  zoom.value = clamp(available / BASE_WIDTH_PX, 0.35, 1.4)
}

function zoomIn(): void {
  zoom.value = clamp(zoom.value + 0.1, 0.3, 1.6)
}

function zoomOut(): void {
  zoom.value = clamp(zoom.value - 0.1, 0.3, 1.6)
}

onMounted(() => {
  nextTick(() => fitZoom())
})

function labelFor(entry: ProjectLabelEntry) {
  return store.getLabel(entry.labelId)
}

function entryMeta(entry: ProjectLabelEntry): string {
  const label = labelFor(entry)
  if (!label) return '—'
  return t('editor.entryMeta', {
    pins: label.pins.length,
    columns: label.columns,
    width: label.width,
    grid: formatNumber(label.gridStep),
  })
}

function selectEntry(entryId: string): void {
  selectedEntryId.value = entryId
}

function addLabel(labelId: string): void {
  const entry = store.addLabelToProject(projectId.value, labelId)
  if (!entry) return
  selectedEntryId.value = entry.id
  showToast(t('editor.labelAdded'), 'success')
}

function removeEntry(entry: ProjectLabelEntry): void {
  store.removeProjectLabel(projectId.value, entry.id)
  if (selectedEntryId.value === entry.id) selectedEntryId.value = null
  showToast(t('editor.labelRemoved'), 'success')
}

function moveEntry(entry: ProjectLabelEntry, direction: -1 | 1): void {
  store.moveProjectLabel(projectId.value, entry.id, direction)
}

function changeCount(entry: ProjectLabelEntry, delta: number): void {
  store.updateProjectLabel(projectId.value, entry.id, { count: entry.count + delta })
}

function toggleMirrorX(entry: ProjectLabelEntry): void {
  store.updateProjectLabel(projectId.value, entry.id, { mirrorX: !entry.mirrorX })
}

function toggleMirrorY(entry: ProjectLabelEntry): void {
  store.updateProjectLabel(projectId.value, entry.id, { mirrorY: !entry.mirrorY })
}

function saveName(): void {
  if (!project.value) return
  const name = nameDraft.value.trim()
  if (!name) {
    nameDraft.value = project.value.name
    showToast(t('validation.projectNameRequired'), 'error')
    return
  }
  store.updateProject(projectId.value, { name })
}

function savePage(): void {
  if (!project.value) return
  store.updateProject(projectId.value, {
    page: {
      margin: Number(project.value.page.margin),
      gap: Number(project.value.page.gap),
    },
  })
}

function setGap(value: number): void {
  if (!project.value) return
  project.value.page.gap = value
  savePage()
}

function exportSvg(): void {
  if (!project.value) return
  if (sheets.value.pageCount > 1) {
    showToast(t('editor.multiPageZip'), 'info', 4200)
  }
  downloadProjectSheets(project.value.name, sheets.value.pages)
  showToast(t('toast.exported'), 'success')
}

function exportJson(): void {
  if (!project.value) return
  const json = store.exportProjectJson(projectId.value)
  if (!json) return
  downloadProjectJson(project.value.name, json)
  showToast(t('toast.exported'), 'success')
}

function print(): void {
  router.push(`/print/${projectId.value}`)
}

function saveNow(): void {
  if (store.saveNow()) showToast(t('toast.saved'), 'success')
  else showToast(t('toast.saveError'), 'error')
}
</script>

<template>
  <main v-if="project" class="page editor-page">
    <div class="page-head editor-head">
      <div class="editor-title">
        <RouterLink to="/" class="back-link">
          <Icon name="chevron-left" :size="14" />
          {{ t('nav.projects') }}
        </RouterLink>
        <input
          v-model="nameDraft"
          class="project-name-input"
          maxlength="60"
          :aria-label="t('editor.projectName')"
          @blur="saveName"
          @keydown.enter.prevent="saveName"
        />
        <span class="meta">{{ t('editor.saveHint') }}</span>
      </div>
      <div class="page-actions">
        <button class="btn" type="button" @click="saveNow">
          <Icon name="save" />
          {{ t('editor.save') }}
        </button>
        <button class="btn" type="button" @click="exportJson">
          <Icon name="download" />
          {{ t('editor.exportJson') }}
        </button>
        <button class="btn" type="button" @click="exportSvg">
          <Icon name="download" />
          {{ t('editor.exportSvg') }}
        </button>
        <button class="btn btn-primary" type="button" @click="print">
          <Icon name="print" />
          {{ t('editor.print') }}
        </button>
      </div>
    </div>

    <div class="editor-layout">
      <aside class="editor-sidebar">
        <div class="card">
          <div class="card-title">
            <span>{{ t('editor.projectSettings') }}</span>
            <span class="pill">{{ project.page.size }}</span>
          </div>
          <div class="form-row">
            <label>{{ t('editor.format') }}</label>
            <div class="static-field">A4 · 210 × 297 {{ t('common.mm') }}</div>
          </div>
          <div class="form-grid compact">
            <div class="form-row">
              <label>{{ t('editor.margin') }}</label>
              <div class="input-with-unit">
                <input
                  v-model.number="project.page.margin"
                  class="input"
                  type="number"
                  min="0"
                  max="50"
                  step="0.5"
                  @change="savePage"
                />
                <span class="unit">{{ t('common.mm') }}</span>
              </div>
            </div>
            <div class="form-row">
              <label>{{ t('editor.gap') }}</label>
              <div class="input-with-unit">
                <input
                  v-model.number="project.page.gap"
                  class="input"
                  type="number"
                  min="0"
                  max="50"
                  step="0.1"
                  @change="savePage"
                />
                <span class="unit">{{ t('common.mm') }}</span>
              </div>
            </div>
          </div>
          <div class="gap-row">
            <span class="hint">{{ t('editor.gapHint') }}</span>
            <button class="btn btn-sm" type="button" @click="setGap(0)">
              {{ t('editor.gapZero') }}
            </button>
          </div>
          <p class="hint">{{ t('editor.pageHint') }}</p>
        </div>

        <div class="section-head">
          <h2>{{ t('editor.labels') }}</h2>
          <span class="pill">{{ positionsCount }}</span>
        </div>

        <div v-if="project.labels.length" class="entry-list">
          <div
            v-for="(entry, index) in project.labels"
            :key="entry.id"
            class="entry-card"
            :class="{ selected: selectedEntryId === entry.id }"
            @click="selectEntry(entry.id)"
          >
            <div class="entry-top">
              <div class="entry-name">
                {{ labelFor(entry)?.name ?? '—' }}
              </div>
              <div class="count-stepper" @click.stop>
                <button type="button" :disabled="entry.count <= 1" @click="changeCount(entry, -1)">
                  <Icon name="minus" :size="12" />
                </button>
                <span>{{ entry.count }}</span>
                <button type="button" @click="changeCount(entry, 1)">
                  <Icon name="plus" :size="12" />
                </button>
              </div>
            </div>
            <div class="meta">{{ entryMeta(entry) }}</div>
            <div class="entry-bottom">
              <div class="tag-row">
                <span v-if="labelFor(entry)?.columns === 2" class="pill pill-blue">
                  {{ t('labels.form.columns2') }}
                </span>
                <span v-if="labelFor(entry)?.textOrientation === 'vertical'" class="pill">
                  {{ t('common.verticalText') }}
                </span>
                <span v-if="entry.mirrorX" class="pill pill-orange">
                  {{ t('common.mirrorX') }}
                </span>
                <span v-if="entry.mirrorY" class="pill pill-orange">
                  {{ t('common.mirrorY') }}
                </span>
              </div>
              <div class="row-actions" @click.stop>
                <button
                  class="icon-btn"
                  type="button"
                  :title="t('editor.mirrorXHint')"
                  :class="{ active: entry.mirrorX }"
                  @click="toggleMirrorX(entry)"
                >
                  <Icon name="mirror" />
                </button>
                <button
                  class="icon-btn"
                  type="button"
                  :title="t('editor.mirrorYHint')"
                  :class="{ active: entry.mirrorY }"
                  @click="toggleMirrorY(entry)"
                >
                  <Icon name="mirror" class="rotate-90" />
                </button>
                <button
                  class="icon-btn"
                  type="button"
                  :title="t('editor.moveUp')"
                  :disabled="index === 0"
                  @click="moveEntry(entry, -1)"
                >
                  <Icon name="chevron-up" />
                </button>
                <button
                  class="icon-btn"
                  type="button"
                  :title="t('editor.moveDown')"
                  :disabled="index === project.labels.length - 1"
                  @click="moveEntry(entry, 1)"
                >
                  <Icon name="chevron-down" />
                </button>
                <button
                  class="icon-btn danger"
                  type="button"
                  :title="t('editor.removeEntry')"
                  @click="removeEntry(entry)"
                >
                  <Icon name="trash" />
                </button>
              </div>
            </div>
          </div>
        </div>

        <div v-else class="empty-inline">
          <Icon name="list" :size="22" />
          <span>{{ t('editor.noLabels') }}</span>
        </div>

        <button class="btn btn-dashed add-label-button" type="button" @click="addDialogOpen = true">
          <Icon name="plus" />
          {{ t('editor.addLabel') }}
        </button>
      </aside>

      <section class="editor-canvas">
        <div class="canvas-toolbar">
          <div class="toolbar-group">
            <span class="toolbar-label">{{ t('editor.preview') }}</span>
          </div>
          <div class="toolbar-group zoom-group">
            <button class="icon-btn" type="button" :title="t('editor.zoomOut')" @click="zoomOut">
              <Icon name="minus" />
            </button>
            <span class="zoom-value">{{ zoomPercent }}%</span>
            <button class="icon-btn" type="button" :title="t('editor.zoomIn')" @click="zoomIn">
              <Icon name="plus" />
            </button>
            <button class="btn btn-sm" type="button" @click="fitZoom">{{ t('editor.fit') }}</button>
          </div>
          <div class="toolbar-group page-group">
            <button
              class="icon-btn"
              type="button"
              :disabled="currentPage === 0"
              @click="currentPage -= 1"
            >
              <Icon name="chevron-left" />
            </button>
            <span class="page-label">
              {{ t('common.pageOf', { page: currentPage + 1, total: sheets.pageCount }) }}
            </span>
            <button
              class="icon-btn"
              type="button"
              :disabled="currentPage >= sheets.pageCount - 1"
              @click="currentPage += 1"
            >
              <Icon name="chevron-right" />
            </button>
          </div>
        </div>

        <div ref="workspace" class="sheet-workspace">
          <SheetPreview :svg="currentSvg" :zoom="zoom" />
          <div v-if="project.labels.length === 0" class="sheet-hint">
            <Icon name="info" />
            <span>{{ t('editor.noLabelsHint') }}</span>
          </div>
        </div>

        <div class="canvas-footer">
          <span>{{ t('editor.instances', { count: sheets.instanceCount }) }}</span>
          <span>{{ t('editor.positions', { count: positionsCount }) }}</span>
          <span v-if="sheets.pageCount > 1" class="hint">{{ t('editor.multiPageZip') }}</span>
          <span class="canvas-footer-spacer" />
          <span>{{ t('editor.printTip') }}</span>
        </div>
      </section>
    </div>

    <AddLabelDialog
      :open="addDialogOpen"
      :labels="store.labels"
      :used-label-ids="usedLabelIds"
      @close="addDialogOpen = false"
      @add="addLabel"
    />
  </main>

  <main v-else class="page not-found-page">
    <div class="empty-state">
      <div class="empty-icon"><Icon name="warning" :size="30" /></div>
      <h2>{{ t('editor.notFound') }}</h2>
      <RouterLink class="btn btn-primary" to="/">{{ t('editor.backToProjects') }}</RouterLink>
    </div>
  </main>
</template>
