<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import type { ParsedPinRow } from '@/lib/pin-text'
import { parsePinText } from '@/lib/pin-text'
import { useI18n } from '@/i18n'
import Icon from './Icon.vue'

const props = defineProps<{
  open: boolean
  columns: 1 | 2
}>()

const emit = defineEmits<{
  (event: 'close'): void
  (event: 'apply', payload: { mode: 'replace' | 'append'; rows: ParsedPinRow[] }): void
}>()

const { t } = useI18n()
const text = ref('')
const textarea = ref<HTMLTextAreaElement | null>(null)

const parsed = computed(() => parsePinText(text.value, props.columns))
const hasText = computed(() => text.value.trim().length > 0)
const canApply = computed(
  () => parsed.value.rows.length > 0 && parsed.value.errors.length === 0,
)

watch(
  () => props.open,
  (open) => {
    if (!open) return
    text.value = ''
    nextTick(() => textarea.value?.focus())
  },
)

function apply(mode: 'replace' | 'append'): void {
  if (!canApply.value) return
  emit('apply', { mode, rows: parsed.value.rows })
}
</script>

<template>
  <Transition name="modal">
    <div v-if="open" class="modal-backdrop" @click.self="emit('close')">
      <div class="modal pin-text-modal" role="dialog" aria-modal="true">
        <div class="modal-head">
          <h2>{{ t('pinText.title') }}</h2>
          <button class="icon-btn" type="button" :title="t('common.close')" @click="emit('close')">
            <Icon name="x" />
          </button>
        </div>

        <p class="hint">
          {{ columns === 1 ? t('pinText.hintSingle') : t('pinText.hintDouble') }}
        </p>

        <textarea
          ref="textarea"
          v-model="text"
          class="pin-text-area"
          rows="10"
          spellcheck="false"
          :placeholder="
            columns === 1 ? t('pinText.placeholderSingle') : t('pinText.placeholderDouble')
          "
        />

        <div class="pin-text-meta">
          <span v-if="hasText && parsed.rows.length === 0 && parsed.errors.length === 0" class="field-error">
            {{ t('pinText.noPins') }}
          </span>
          <span v-else-if="parsed.rows.length" class="hint">
            {{
              columns === 1
                ? t('pinText.countPins', { count: parsed.pinCount })
                : t('pinText.countRows', {
                    rows: parsed.rows.length,
                    pins: parsed.pinCount,
                  })
            }}
          </span>
        </div>

        <div v-if="parsed.errors.length" class="pin-text-errors">
          <div v-for="(error, index) in parsed.errors" :key="index" class="field-error">
            {{ t(error.key, error.params) }}
          </div>
        </div>

        <p class="hint">{{ t('pinText.applyHint') }}</p>

        <div class="modal-actions">
          <button class="btn" type="button" @click="emit('close')">
            {{ t('common.cancel') }}
          </button>
          <button class="btn" type="button" :disabled="!canApply" @click="apply('append')">
            {{ t('pinText.append') }}
          </button>
          <button
            class="btn btn-primary"
            type="button"
            :disabled="!canApply"
            @click="apply('replace')"
          >
            {{ t('pinText.replace') }}
          </button>
        </div>
      </div>
    </div>
  </Transition>
</template>
