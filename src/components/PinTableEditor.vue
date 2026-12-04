<script setup lang="ts">
import { computed } from 'vue'
import type { Pin } from '@/types/models'
import { useI18n } from '@/i18n'
import Icon from './Icon.vue'

const props = defineProps<{
  leftPins: Pin[]
  rightPins: Pin[]
  columns: 1 | 2
}>()

const emit = defineEmits<{
  (event: 'add'): void
  (event: 'from-text'): void
  (event: 'add-side', side: 'left' | 'right'): void
  (event: 'remove', payload: { side: 'left' | 'right'; index: number }): void
  (event: 'move', payload: { side: 'left' | 'right'; index: number; direction: -1 | 1 }): void
}>()

const { t } = useI18n()

const rowCount = computed(() =>
  Math.max(props.leftPins.length, props.columns === 2 ? props.rightPins.length : 0),
)

function pinAt(side: 'left' | 'right', index: number): Pin | undefined {
  return (side === 'left' ? props.leftPins : props.rightPins)[index]
}

function remove(side: 'left' | 'right', index: number): void {
  emit('remove', { side, index })
}

function move(side: 'left' | 'right', index: number, direction: -1 | 1): void {
  emit('move', { side, index, direction })
}
</script>

<template>
  <div class="pin-editor">
    <div class="pin-editor-head" :class="{ single: columns === 1 }">
      <span />
      <span class="pin-col-title">{{ t('labels.form.leftColumn') }}</span>
      <span v-if="columns === 2" class="pin-col-title">{{ t('labels.form.rightColumn') }}</span>
    </div>

    <div class="pin-rows">
      <div v-for="row in rowCount" :key="row" class="pin-row" :class="{ single: columns === 1 }">
        <div class="row-number">{{ row }}</div>

        <div v-for="side in columns === 2 ? (['left', 'right'] as const) : (['left'] as const)" :key="side" class="pin-cell-wrap">
          <div v-if="pinAt(side, row - 1)" class="pin-cell">
            <input
              v-model="pinAt(side, row - 1)!.color"
              type="color"
              class="color-input"
              :title="t('labels.form.color')"
            />
            <input
              v-model="pinAt(side, row - 1)!.text"
              type="text"
              class="pin-text-input"
              :maxlength="20"
              :placeholder="t('labels.form.pinText')"
            />
            <div class="pin-cell-actions">
              <button
                class="mini-btn"
                type="button"
                :title="t('labels.form.moveUp')"
                :disabled="row === 1"
                @click="move(side, row - 1, -1)"
              >
                <Icon name="chevron-up" :size="12" />
              </button>
              <button
                class="mini-btn"
                type="button"
                :title="t('labels.form.moveDown')"
                :disabled="row === (side === 'left' ? leftPins.length : rightPins.length)"
                @click="move(side, row - 1, 1)"
              >
                <Icon name="chevron-down" :size="12" />
              </button>
              <button
                class="mini-btn danger"
                type="button"
                :title="t('labels.form.removePin')"
                @click="remove(side, row - 1)"
              >
                <Icon name="x" :size="12" />
              </button>
            </div>
          </div>
          <button
            v-else
            class="pin-cell pin-cell-empty"
            type="button"
            :title="t('labels.form.addPin')"
            @click="emit('add-side', side)"
          >
            <Icon name="plus" :size="13" />
            <span>{{ t('labels.form.addPin') }}</span>
          </button>
        </div>
      </div>
    </div>

    <div class="pin-editor-foot">
      <div class="pin-foot-actions">
        <button class="btn btn-dashed btn-sm" type="button" @click="emit('add')">
          <Icon name="plus" :size="14" />
          {{ t('labels.form.addRow') }}
        </button>
        <button class="btn btn-sm" type="button" @click="emit('from-text')">
          <Icon name="file" :size="14" />
          {{ t('labels.form.fromText') }}
        </button>
      </div>
      <span class="hint">{{ t('labels.form.pinOrderHint') }}</span>
    </div>
  </div>
</template>
