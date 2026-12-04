<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useAppStore } from '@/stores/app'
import { useI18n } from '@/i18n'
import { useToast } from '@/composables/useToast'
import Icon from './Icon.vue'
import LanguageSwitch from './LanguageSwitch.vue'

const store = useAppStore()
const route = useRoute()
const { t, locale } = useI18n()
const { showToast } = useToast()

const saveLabel = computed(() => {
  if (store.saveState === 'saving') return t('save.saving')
  if (store.saveState === 'error') return t('save.error')
  return t('save.saved')
})

const savedTime = computed(() => {
  if (!store.lastSavedAt) return ''
  return new Intl.DateTimeFormat(locale.value === 'ru' ? 'ru-RU' : 'en-US', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(store.lastSavedAt))
})

const isProjects = computed(() => route.name === 'projects' || route.name === 'project')
const isLabels = computed(() => route.name === 'labels')

function save(): void {
  if (store.saveNow()) showToast(t('toast.saved'), 'success')
  else showToast(t('toast.saveError'), 'error')
}
</script>

<template>
  <header class="app-header">
    <RouterLink to="/" class="brand">
      <span class="brand-mark">
        <Icon name="grid" :size="19" />
      </span>
      <span class="brand-text">
        <strong>{{ t('app.name') }}</strong>
        <small>{{ t('app.tagline') }}</small>
      </span>
    </RouterLink>

    <nav class="main-nav">
      <RouterLink to="/" :class="{ active: isProjects }">{{ t('nav.projects') }}</RouterLink>
      <RouterLink to="/labels" :class="{ active: isLabels }">{{ t('nav.labels') }}</RouterLink>
    </nav>

    <div class="header-spacer" />

    <div class="save-status" :class="store.saveState">
      <span class="status-dot" />
      <span>{{ saveLabel }}</span>
      <span v-if="savedTime && store.saveState === 'saved'" class="save-time">{{ savedTime }}</span>
    </div>
    <button class="btn btn-ghost" type="button" :title="t('save.tooltip')" @click="save">
      <Icon name="save" />
      <span>{{ t('save.button') }}</span>
    </button>
    <LanguageSwitch />
  </header>
</template>
