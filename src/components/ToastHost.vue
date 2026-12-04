<script setup lang="ts">
import { useToast } from '@/composables/useToast'
import Icon from './Icon.vue'

const { toasts, dismissToast } = useToast()

const iconFor = (type: string) => {
  if (type === 'error' || type === 'warning') return 'warning'
  if (type === 'info') return 'info'
  return 'check'
}
</script>

<template>
  <div class="toast-host" aria-live="polite">
    <TransitionGroup name="toast">
      <div v-for="toast in toasts" :key="toast.id" class="toast" :class="toast.type">
        <Icon :name="iconFor(toast.type)" :size="17" />
        <span class="toast-text">{{ toast.message }}</span>
        <button type="button" class="toast-close" @click="dismissToast(toast.id)">
          <Icon name="x" :size="14" />
        </button>
      </div>
    </TransitionGroup>
  </div>
</template>
