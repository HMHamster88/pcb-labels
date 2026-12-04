<script setup lang="ts">
import { computed } from 'vue'
import type { LabelDefinition } from '@/types/models'
import { renderLabelPreviewSvg } from '@/lib/geometry'

const props = defineProps<{
  label: LabelDefinition
}>()

const svg = computed(() => renderLabelPreviewSvg(props.label))
</script>

<template>
  <div class="label-preview" v-html="svg" />
</template>
