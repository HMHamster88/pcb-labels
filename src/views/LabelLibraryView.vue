<script setup lang="ts">
import { computed, ref } from 'vue'
import { useAppStore } from '@/stores/app'
import { useI18n } from '@/i18n'
import { useToast } from '@/composables/useToast'
import { useConfirm } from '@/composables/useConfirm'
import type { LabelInput } from '@/types/models'
import LabelForm from '@/components/LabelForm.vue'
import Icon from '@/components/Icon.vue'

const store = useAppStore()
const { t } = useI18n()
const { showToast } = useToast()
const { confirmDialog } = useConfirm()

const search = ref('')
const selectedId = ref<string | null>(store.labels[0]?.id ?? null)
const creating = ref(false)
const formKey = ref(0)

const filteredLabels = computed(() => {
  const query = search.value.trim().toLowerCase()
  if (!query) return store.labels
  return store.labels.filter((label) => label.name.toLowerCase().includes(query))
})

const selectedLabel = computed(
  () => store.labels.find((label) => label.id === selectedId.value) ?? null,
)

const usageCounts = computed(() => {
  const counts = new Map<string, number>()
  for (const project of store.projects) {
    const labelIds = new Set(project.labels.map((entry) => entry.labelId))
    for (const labelId of labelIds) {
      counts.set(labelId, (counts.get(labelId) ?? 0) + 1)
    }
  }
  return counts
})

const usageProjects = computed(() =>
  selectedLabel.value ? store.labelUsage(selectedLabel.value.id) : [],
)

function rowsFor(pins: number, columns: 1 | 2): number {
  return columns === 2 ? Math.ceil(pins / 2) : pins
}

function startCreate(): void {
  creating.value = true
  selectedId.value = null
  formKey.value += 1
}

function selectLabel(id: string): void {
  creating.value = false
  selectedId.value = id
  formKey.value += 1
}

function cancelEdit(): void {
  creating.value = false
  selectedId.value = store.labels[0]?.id ?? null
  formKey.value += 1
}

function saveLabel(input: LabelInput): void {
  const result = store.saveLabel(input, creating.value ? undefined : selectedId.value ?? undefined)
  if (!result.ok) {
    const issue = result.issues[0]
    showToast(t(issue.key, issue.params), 'error')
    return
  }
  creating.value = false
  selectedId.value = result.label.id
  formKey.value += 1
  showToast(t('labels.form.saved'), 'success')
}

function duplicateLabel(): void {
  if (!selectedLabel.value) return
  const copy = store.duplicateLabel(selectedLabel.value.id, t('labels.copySuffix'))
  if (!copy) return
  creating.value = false
  selectedId.value = copy.id
  formKey.value += 1
  showToast(t('labels.form.duplicated'), 'success')
}

async function deleteLabel(): Promise<void> {
  const label = selectedLabel.value
  if (!label) return
  const usage = store.labelUsage(label.id)
  const message = usage.length
    ? t('labels.form.deleteUsedMessage', {
        name: label.name,
        projects: usage.map((project) => project.name).join(', '),
      })
    : t('labels.form.deleteMessage', { name: label.name })
  const confirmed = await confirmDialog({
    title: t('labels.form.deleteTitle'),
    message,
    confirmText: t('confirm.delete'),
    cancelText: t('confirm.cancel'),
    danger: true,
  })
  if (!confirmed) return
  const result = store.deleteLabel(label.id, true)
  if (!result.ok) return
  selectedId.value = store.labels[0]?.id ?? null
  creating.value = false
  formKey.value += 1
  showToast(t('toast.labelDeleted'), 'success')
}
</script>

<template>
  <main class="page library-page">
    <div class="page-head">
      <div>
        <div class="eyebrow">{{ t('nav.labels') }}</div>
        <h1>{{ t('labels.title') }}</h1>
        <p class="page-subtitle">{{ t('labels.subtitle') }}</p>
      </div>
      <div class="page-actions">
        <button
          v-if="selectedLabel && !creating"
          class="btn"
          type="button"
          @click="duplicateLabel"
        >
          <Icon name="copy" />
          {{ t('common.duplicate') }}
        </button>
        <button class="btn btn-primary" type="button" @click="startCreate">
          <Icon name="plus" />
          {{ t('labels.new') }}
        </button>
      </div>
    </div>

    <div class="library-layout">
      <aside class="library-sidebar">
        <div class="search-field">
          <Icon name="search" :size="16" />
          <input v-model="search" type="search" :placeholder="t('labels.searchPlaceholder')" />
        </div>

        <div v-if="filteredLabels.length" class="label-list">
          <button
            v-for="label in filteredLabels"
            :key="label.id"
            type="button"
            class="label-list-item"
            :class="{ active: !creating && selectedId === label.id }"
            @click="selectLabel(label.id)"
          >
            <div class="label-list-name">
              <span>{{ label.name }}</span>
              <span v-if="label.columns === 2" class="pill pill-blue">
                {{ t('labels.form.columns2') }}
              </span>
            </div>
            <div class="meta">
              {{
                t('labels.list.meta', {
                  pins: label.pins.length,
                  rows: rowsFor(label.pins.length, label.columns),
                  width: label.width,
                  grid: label.gridStep,
                })
              }}
            </div>
            <div class="label-list-foot">
              <span
                class="pill"
                :class="usageCounts.get(label.id) ? 'pill-green' : 'pill-muted'"
              >
                {{
                  usageCounts.get(label.id)
                    ? t('labels.list.usedIn', { count: usageCounts.get(label.id) ?? 0 })
                    : t('labels.list.notUsed')
                }}
              </span>
            </div>
          </button>
        </div>
        <div v-else-if="store.labels.length" class="empty-inline">
          <Icon name="search" :size="22" />
          <span>{{ t('addLabel.empty') }}</span>
        </div>
        <div v-else class="empty-inline">
          <Icon name="list" :size="22" />
          <span>{{ t('labels.emptyTitle') }}</span>
        </div>
      </aside>

      <section class="library-main">
        <LabelForm
          v-if="creating || selectedLabel"
          :key="formKey"
          :label="creating ? undefined : selectedLabel ?? undefined"
          :existing-labels="store.labels"
          :usage-projects="usageProjects"
          @save="saveLabel"
          @cancel="cancelEdit"
          @delete="deleteLabel"
        />
        <div v-else class="empty-state">
          <div class="empty-icon"><Icon name="list" :size="30" /></div>
          <h2>{{ t('labels.emptyTitle') }}</h2>
          <p>{{ t('labels.emptyText') }}</p>
          <button class="btn btn-primary" type="button" @click="startCreate">
            <Icon name="plus" />
            {{ t('labels.new') }}
          </button>
        </div>
      </section>
    </div>
  </main>
</template>
