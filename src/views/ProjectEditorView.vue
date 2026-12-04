<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAppStore } from '@/stores/app'
import { usePrintSelectionStore } from '@/stores/printSelection'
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
const selectionStore = usePrintSelectionStore()
const route = useRoute()
const router = useRouter()
const { t } = useI18n()
const { showToast } = useToast()

const projectId = computed(() => String(route.params.id ?? ''))
const project = computed(() => store.getProject(projectId.value))
const entryIds = computed(() => project.value?.labels.map((entry) => entry.id) ?? [])
const selectedCount = computed(() =>
  selectionStore.selectedCount(projectId.value, entryIds.value),
)
const noneSelected = computed(() => selectedCount.value === 0)
const allSelected = computed(
  () => entryIds.value.length > 0 && selectedCount.value === entryIds.value.length,
)
const showOnlySelected = ref(false)
const previewProject = computed(() => {
  if (!project.value) return undefined
  return showOnlySelected.value
    ? selectionStore.filterProject(project.value)
    : project.value
})
const dimmedEntryIds = computed(() => {
  if (showOnlySelected.value) return new Set<string>()
  return new Set(
    entryIds.value.filter((id) => !selectionStore.isSelected(projectId.value, id)),
  )
})

const sheets = computed(() =>
  previewProject.value
    ? generateProjectSheets(previewProject.value, store.labels, {
        dimmedEntryIds: dimmedEntryIds.value,
      })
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

watch(
  entryIds,
  (ids) => {
    if (project.value) selectionStore.ensure(projectId.value, ids)
  },
  { immediate: true },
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

function rotateEntry(entry: ProjectLabelEntry): void {
  const next = ((entry.rotation + 90) % 360) as 0 | 90 | 180 | 270
  store.updateProjectLabel(projectId.value, entry.id, { rotation: next })
}

function isSelectedForPrint(entryId: string): boolean {
  return selectionStore.isSelected(projectId.value, entryId)
}

function toggleSelection(entryId: string): void {
  selectionStore.toggle(projectId.value, entryId, entryIds.value)
}

function selectAllEntries(): void {
  selectionStore.selectAll(projectId.value, entryIds.value)
}

function clearSelection(): void {
  selectionStore.clear(projectId.value)
}

function selectEntryFromPreview(entryId: string): void {
  selectedEntryId.value = entryId
  nextTick(() => {
    const card = [...document.querySelectorAll<HTMLElement>('.entry-card')].find(
      (element) => element.dataset.entryId === entryId,
    )
    card?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  })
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

function downloadSheets(targetProject: typeof project.value): void {
  if (!targetProject) return
  const result = generateProjectSheets(targetProject, store.labels)
  if (result.pageCount > 1) {
    showToast(t('editor.multiPageZip'), 'info', 4200)
  }
  downloadProjectSheets(targetProject.name, result.pages)
  showToast(t('toast.exported'), 'success')
}

function exportSvgSelected(): void {
  if (!project.value || noneSelected.value) return
  downloadSheets(selectionStore.filterProject(project.value))
}

function exportSvgAll(): void {
  if (!project.value) return
  downloadSheets(project.value)
}

function exportJson(): void {
  if (!project.value) return
  const json = store.exportProjectJson(projectId.value)
  if (!json) return
  downloadProjectJson(project.value.name, json)
  showToast(t('toast.exported'), 'success')
}

function printSelected(): void {
  if (noneSelected.value) return
  router.push({ name: 'print', params: { id: projectId.value } })
}

function printAll(): void {
  router.push({
    name: 'print',
    params: { id: projectId.value },
    query: { all: '1' },
  })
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
        <button
          class="btn"
          type="button"
          :disabled="noneSelected"
          :title="t('editor.exportSelectedHint')"
          @click="exportSvgSelected"
        >
          <Icon name="download" />
          {{ t('editor.exportSvg') }}
        </button>
        <button class="btn" type="button" :title="t('editor.exportAllHint')" @click="exportSvgAll">
          <Icon name="download" />
          {{ t('editor.exportAllSvg') }}
        </button>
        <button
          class="btn btn-primary"
          type="button"
          :disabled="noneSelected"
          :title="t('editor.printSelectedHint')"
          @click="printSelected"
        >
          <Icon name="print" />
          {{ t('editor.printSelected') }}
        </button>
        <button class="btn" type="button" :title="t('editor.printAllHint')" @click="printAll">
          <Icon name="print" />
          {{ t('editor.printAll') }}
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

        <div v-if="project.labels.length" class="selection-toolbar">
          <span class="hint">
            {{
              t('editor.selectedForPrint', {
                selected: selectedCount,
                total: entryIds.length,
              })
            }}
          </span>
          <div class="row-actions">
            <button class="btn btn-sm" type="button" :disabled="allSelected" @click="selectAllEntries">
              {{ t('editor.selectAll') }}
            </button>
            <button class="btn btn-sm" type="button" :disabled="noneSelected" @click="clearSelection">
              {{ t('editor.clearSelection') }}
            </button>
          </div>
        </div>

        <div v-if="project.labels.length" class="entry-list">
          <div
            v-for="(entry, index) in project.labels"
            :key="entry.id"
            class="entry-card"
            :data-entry-id="entry.id"
            :class="{
              selected: selectedEntryId === entry.id,
              'print-unselected': !isSelectedForPrint(entry.id),
            }"
            @click="selectEntry(entry.id)"
          >
            <div class="entry-top">
              <input
                type="checkbox"
                class="entry-checkbox"
                :checked="isSelectedForPrint(entry.id)"
                :aria-label="t('editor.selectForPrint')"
                @click.stop
                @change.stop="toggleSelection(entry.id)"
              />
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
                <span v-if="entry.rotation" class="pill pill-blue">
                  {{ t('editor.rotationTag', { angle: entry.rotation }) }}
                </span>
              </div>
              <div class="row-actions" @click.stop>
                <button
                  class="icon-btn"
                  type="button"
                  :title="t('editor.rotateHint')"
                  :class="{ active: entry.rotation !== 0 }"
                  @click="rotateEntry(entry)"
                >
                  <Icon name="rotate" />
                </button>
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
            <label class="toolbar-check">
              <input v-model="showOnlySelected" type="checkbox" />
              <span>{{ t('editor.showOnlySelected') }}</span>
            </label>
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
          <SheetPreview
            :svg="currentSvg"
            :zoom="zoom"
            @select-entry="selectEntryFromPreview"
          />
          <div
            v-if="project.labels.length === 0 || (showOnlySelected && noneSelected)"
            class="sheet-hint"
          >
            <Icon name="info" />
            <span>
              {{
                project.labels.length === 0
                  ? t('editor.noLabelsHint')
                  : t('editor.nothingSelected')
              }}
            </span>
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
