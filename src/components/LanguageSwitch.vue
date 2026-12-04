<script setup lang="ts">
import type { Locale } from '@/types/models'
import { useI18n } from '@/i18n'
import Icon from './Icon.vue'

const { locale, t, setLocale } = useI18n()

function onChange(event: Event): void {
  setLocale((event.target as HTMLSelectElement).value as Locale)
}
</script>

<template>
  <label class="language-switch" :title="t('lang.label')">
    <Icon name="globe" :size="15" />
    <select :value="locale" :aria-label="t('lang.label')" @change="onChange">
      <option value="ru">{{ t('lang.ru') }}</option>
      <option value="en">{{ t('lang.en') }}</option>
    </select>
  </label>
</template>
