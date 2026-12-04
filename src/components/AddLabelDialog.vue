<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import type { LabelDefinition } from '@/types/models'
import { useI18n } from '@/i18n'
import Icon from './Icon.vue'

const props = defineProps<{
  open: boolean
  labels: LabelDefinition[]
  usedLabelIds: string[]
}>()

const emit = defineEmits<{
  (event: 'close'): void
  (event: 'add', labelId: string): void
}>()

const { t } = useI18n()
const search = ref('')
const searchInput = ref<HTMLInputElement | null>(null)

const used = computed(() => new Set(props.usedLabelIds))

const filtered = computed(() => {
  const query = search.value.trim().toLowerCase()
  if (!query) return props.labels
  return props.labels.filter((label) => label.name.toLowerCase().includes(query))
})

watch(
  () => props.open,
  (value) => {
    if (value) {
      search.value = ''
      nextTick(() => searchInput.value?.focus())
    }
  },
)

function add(labelId: string): void {
  emit('add', labelId)
  emit('close')
}
</script>

<template>
  <Transition name="modal">
    <div v-if="open" class="modal-backdrop" @click.self="emit('close')">
      <div class="modal add-label-modal" role="dialog" aria-modal="true">
        <div class="modal-head">
          <h2>{{ t('addLabel.title') }}</h2>
          <button class="icon-btn" type="button" :title="t('common.close')" @click="emit('close')">
            <Icon name="x" />
          </button>
        </div>

        <div class="search-field">
          <Icon name="search" :size="16" />
          <input
            ref="searchInput"
            v-model="search"
            type="search"
            :placeholder="t('addLabel.searchPlaceholder')"
          />
        </div>

        <p class="hint">{{ t('addLabel.hint') }}</p>

        <div v-if="filtered.length" class="add-label-list">
          <div v-for="label in filtered" :key="label.id" class="add-label-row">
            <div class="add-label-info">
              <div class="add-label-name">
                {{ label.name }}
                <span v-if="used.has(label.id)" class="pill pill-muted">
                  {{ t('addLabel.alreadyAdded') }}
                </span>
              </div>
              <div class="meta">
                {{
                  t('addLabel.meta', {
                    pins: label.pins.length,
                    columns: label.columns,
                    width: label.width,
                    grid: label.gridStep,
                  })
                }}
              </div>
            </div>
            <button class="btn btn-primary btn-sm" type="button" @click="add(label.id)">
              <Icon name="plus" :size="14" />
              {{ t('addLabel.add') }}
            </button>
          </div>
        </div>
        <div v-else class="empty-inline">
          <Icon name="search" :size="22" />
          <span>{{ t('addLabel.empty') }}</span>
        </div>
      </div>
    </div>
  </Transition>
</template>
