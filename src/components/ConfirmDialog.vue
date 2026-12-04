<script setup lang="ts">
import { useConfirm } from '@/composables/useConfirm'
import Icon from './Icon.vue'

const { state, resolveConfirm } = useConfirm()
</script>

<template>
  <Transition name="modal">
    <div v-if="state" class="modal-backdrop" @click.self="resolveConfirm(false)">
      <div class="modal confirm-modal" role="dialog" aria-modal="true">
        <div class="modal-head">
          <div class="modal-icon" :class="{ danger: state.danger }">
            <Icon :name="state.danger ? 'warning' : 'info'" :size="20" />
          </div>
          <h2>{{ state.title }}</h2>
        </div>
        <p class="confirm-message">{{ state.message }}</p>
        <div class="modal-actions">
          <button class="btn" type="button" @click="resolveConfirm(false)">
            {{ state.cancelText }}
          </button>
          <button
            class="btn"
            :class="state.danger ? 'btn-danger' : 'btn-primary'"
            type="button"
            @click="resolveConfirm(true)"
          >
            {{ state.confirmText }}
          </button>
        </div>
      </div>
    </div>
  </Transition>
</template>
