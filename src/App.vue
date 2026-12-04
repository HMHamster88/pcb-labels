<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import AppHeader from '@/components/AppHeader.vue'
import ToastHost from '@/components/ToastHost.vue'
import ConfirmDialog from '@/components/ConfirmDialog.vue'
import { useAppStore } from '@/stores/app'
import { useI18n } from '@/i18n'
import { useToast } from '@/composables/useToast'

const route = useRoute()
const store = useAppStore()
const { t } = useI18n()
const { showToast } = useToast()

const isPrint = computed(() => route.meta.print === true)

onMounted(() => {
  if (store.loadError) {
    showToast(t(store.loadError), 'error', 6000)
  }
})
</script>

<template>
  <div class="app-shell" :class="{ 'app-shell-print': isPrint }">
    <AppHeader v-if="!isPrint" />
    <RouterView />
  </div>
  <ToastHost />
  <ConfirmDialog />
</template>
