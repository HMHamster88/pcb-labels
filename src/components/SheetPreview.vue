<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from '@/i18n'
import Icon from './Icon.vue'

const props = defineProps<{
  svg: string
  zoom: number
}>()

const emit = defineEmits<{
  (event: 'select-entry', entryId: string): void
}>()

const { t } = useI18n()

const sheetStyle = computed(() => ({
  width: `${210 * props.zoom}mm`,
}))

function onClick(event: MouseEvent): void {
  const target = event.target as Element | null
  const group = target?.closest?.('[data-entry-id]')
  const entryId = group?.getAttribute('data-entry-id')
  if (entryId) emit('select-entry', entryId)
}
</script>

<template>
  <div class="sheet-stage">
    <div v-if="svg" class="sheet" :style="sheetStyle" @click="onClick" v-html="svg" />
    <div v-else class="sheet-empty">
      <Icon name="file" :size="28" />
      <span>{{ t('editor.emptyPreview') }}</span>
    </div>
  </div>
</template>
