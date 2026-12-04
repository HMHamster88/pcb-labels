<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from '@/i18n'
import Icon from './Icon.vue'

const props = defineProps<{
  svg: string
  zoom: number
}>()

const { t } = useI18n()

const sheetStyle = computed(() => ({
  width: `${210 * props.zoom}mm`,
}))
</script>

<template>
  <div class="sheet-stage">
    <div v-if="svg" class="sheet" :style="sheetStyle" v-html="svg" />
    <div v-else class="sheet-empty">
      <Icon name="file" :size="28" />
      <span>{{ t('editor.emptyPreview') }}</span>
    </div>
  </div>
</template>
