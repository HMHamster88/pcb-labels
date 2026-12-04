<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import type { LabelDefinition, LabelInput, Pin, Project } from '@/types/models'
import type { ParsedPinRow } from '@/lib/pin-text'
import { DEFAULT_GRID_STEP, DEFAULT_LABEL_WIDTH } from '@/lib/constants'
import { createId } from '@/lib/id'
import { layoutLabel, splitPins, joinPins } from '@/lib/geometry'
import { validateLabelInput, type ValidationIssue } from '@/lib/validation'
import { useI18n } from '@/i18n'
import Icon from './Icon.vue'
import LabelPreview from './LabelPreview.vue'
import PinTableEditor from './PinTableEditor.vue'
import PinTextImportDialog from './PinTextImportDialog.vue'

const props = defineProps<{
  label?: LabelDefinition
  existingLabels: LabelDefinition[]
  usageProjects: Project[]
}>()

const emit = defineEmits<{
  (event: 'save', input: LabelInput): void
  (event: 'cancel'): void
  (event: 'delete'): void
}>()

const { t } = useI18n()

interface FormState {
  name: string
  width: number
  gridStep: number
  columns: 1 | 2
  textOrientation: 'horizontal' | 'vertical'
  verticalTextDirection: 'up' | 'down'
  nameSide: 'left' | 'right'
  showName: boolean
}

const form = reactive<FormState>({
  name: '',
  width: DEFAULT_LABEL_WIDTH,
  gridStep: DEFAULT_GRID_STEP,
  columns: 1,
  textOrientation: 'horizontal',
  verticalTextDirection: 'up',
  nameSide: 'right',
  showName: true,
})

const leftPins = ref<Pin[]>([])
const rightPins = ref<Pin[]>([])
const errors = ref<Record<string, ValidationIssue[]>>({})
const submitted = ref(false)
const bulkOpen = ref(false)

function newPin(text = ''): Pin {
  return { id: createId('pin'), text, color: '#000000' }
}

function defaultPins(): Pin[] {
  return [newPin(), newPin(), newPin(), newPin()]
}

function initFromProps(): void {
  if (props.label) {
    form.name = props.label.name
    form.width = props.label.width
    form.gridStep = props.label.gridStep
    form.columns = props.label.columns
    form.textOrientation = props.label.textOrientation
    form.verticalTextDirection = props.label.verticalTextDirection
    form.nameSide = props.label.nameSide
    form.showName = props.label.showName
    const split = splitPins(props.label.pins, props.label.columns)
    leftPins.value = split.left.map((pin) => ({ ...pin }))
    rightPins.value = split.right.map((pin) => ({ ...pin }))
  } else {
    form.name = ''
    form.width = DEFAULT_LABEL_WIDTH
    form.gridStep = DEFAULT_GRID_STEP
    form.columns = 1
    form.textOrientation = 'horizontal'
    form.verticalTextDirection = 'up'
    form.nameSide = 'right'
    form.showName = true
    leftPins.value = defaultPins()
    rightPins.value = []
  }
  errors.value = {}
  submitted.value = false
}

watch(() => props.label?.id, initFromProps, { immediate: true })

const rows = computed(() =>
  Math.max(leftPins.value.length, form.columns === 2 ? rightPins.value.length : 0),
)

const flatPins = computed(() => joinPins(leftPins.value, rightPins.value, form.columns))

const previewLabel = computed<LabelDefinition>(() => ({
  id: props.label?.id ?? 'preview',
  name: form.name,
  columns: form.columns,
  width: Number(form.width) || DEFAULT_LABEL_WIDTH,
  gridStep: Number(form.gridStep) || DEFAULT_GRID_STEP,
  textOrientation: form.textOrientation,
  verticalTextDirection: form.verticalTextDirection,
  nameSide: form.nameSide,
  showName: form.showName,
  pins: flatPins.value,
  createdAt: props.label?.createdAt ?? '',
  updatedAt: props.label?.updatedAt ?? '',
}))

const previewLayout = computed(() => layoutLabel(previewLabel.value))

const smallPinWarning = computed(
  () => previewLayout.value.pinFontSizes.length > 0 && previewLayout.value.minPinFontSize < 1,
)

const smallTitleWarning = computed(
  () => form.showName && previewLayout.value.titleFontSize > 0 && previewLayout.value.titleFontSize < 1,
)

function setColumns(value: 1 | 2): void {
  if (form.columns === value) return
  const all = [...leftPins.value, ...rightPins.value]
  if (value === 2) {
    const split = splitPins(all, 2)
    leftPins.value = split.left
    rightPins.value = split.right
  } else {
    leftPins.value = all
    rightPins.value = []
  }
  form.columns = value
}

function addRow(): void {
  leftPins.value.push(newPin())
  if (form.columns === 2) rightPins.value.push(newPin())
}

function addSide(side: 'left' | 'right'): void {
  if (side === 'left') leftPins.value.push(newPin())
  else rightPins.value.push(newPin())
}

function removePin(payload: { side: 'left' | 'right'; index: number }): void {
  if (payload.side === 'left') leftPins.value.splice(payload.index, 1)
  else rightPins.value.splice(payload.index, 1)
}

function movePin(payload: { side: 'left' | 'right'; index: number; direction: -1 | 1 }): void {
  const list = payload.side === 'left' ? leftPins.value : rightPins.value
  const target = payload.index + payload.direction
  if (target < 0 || target >= list.length) return
  const [pin] = list.splice(payload.index, 1)
  list.splice(target, 0, pin)
}

function applyBulk(payload: { mode: 'replace' | 'append'; rows: ParsedPinRow[] }): void {
  const nextLeft = payload.rows.map((row) => newPin(row.left))
  const nextRight =
    form.columns === 2 ? payload.rows.map((row) => newPin(row.right)) : []

  if (payload.mode === 'replace') {
    leftPins.value = nextLeft
    rightPins.value = nextRight
  } else {
    leftPins.value.push(...nextLeft)
    rightPins.value.push(...nextRight)
  }

  if (errors.value.pins) delete errors.value.pins
  bulkOpen.value = false
}

function input(): LabelInput {
  return {
    name: form.name,
    columns: form.columns,
    width: Number(form.width),
    gridStep: Number(form.gridStep),
    textOrientation: form.textOrientation,
    verticalTextDirection: form.verticalTextDirection,
    nameSide: form.nameSide,
    showName: form.showName,
    pins: flatPins.value.map((pin) => ({ ...pin, text: pin.text })),
  }
}

function validate(): boolean {
  const issues = validateLabelInput(input(), props.existingLabels, props.label?.id)
  const grouped: Record<string, ValidationIssue[]> = {}
  for (const issue of issues) {
    ;(grouped[issue.field] ??= []).push(issue)
  }
  errors.value = grouped
  submitted.value = true
  return issues.length === 0
}

function submit(): void {
  if (!validate()) return
  emit('save', input())
}

function errorFor(field: string): string {
  const issue = errors.value[field]?.[0]
  return issue ? t(issue.key, issue.params) : ''
}

function hasError(field: string): boolean {
  return Boolean(errors.value[field]?.length)
}

const usageNames = computed(() => props.usageProjects.map((project) => project.name).join(', '))
</script>

<template>
  <div class="label-form-layout">
    <section class="label-form-main">
      <div class="section-title-row">
        <div>
          <h2>{{ label ? t('labels.form.titleEdit') : t('labels.form.titleNew') }}</h2>
          <p class="hint">{{ t('labels.form.autoFontHint') }}</p>
        </div>
        <button v-if="label" class="btn btn-danger-ghost" type="button" @click="emit('delete')">
          <Icon name="trash" />
          {{ t('common.delete') }}
        </button>
      </div>

      <div v-if="submitted && Object.keys(errors).length" class="alert alert-error">
        <Icon name="warning" />
        <span>{{ t('labels.form.invalid') }}</span>
      </div>

      <div class="card">
        <div class="card-title">{{ t('common.label') }}</div>
        <div class="form-grid">
          <div class="form-row span-2">
            <label>{{ t('labels.form.name') }}</label>
            <input
              v-model="form.name"
              class="input"
              :class="{ invalid: hasError('name') }"
              :maxlength="40"
              :placeholder="t('labels.form.namePlaceholder')"
            />
            <span v-if="errorFor('name')" class="field-error">{{ errorFor('name') }}</span>
          </div>

          <div class="form-row">
            <label>{{ t('common.width') }}</label>
            <div class="input-with-unit">
              <input
                v-model.number="form.width"
                class="input"
                :class="{ invalid: hasError('width') }"
                type="number"
                min="4"
                max="100"
                step="0.1"
              />
              <span class="unit">{{ t('common.mm') }}</span>
            </div>
            <span v-if="errorFor('width')" class="field-error">{{ errorFor('width') }}</span>
          </div>

          <div class="form-row">
            <label>{{ t('common.gridStep') }}</label>
            <div class="input-with-unit">
              <input
                v-model.number="form.gridStep"
                class="input"
                :class="{ invalid: hasError('gridStep') }"
                type="number"
                min="0.5"
                max="10"
                step="0.01"
              />
              <span class="unit">{{ t('common.mm') }}</span>
            </div>
            <span v-if="errorFor('gridStep')" class="field-error">{{ errorFor('gridStep') }}</span>
            <span class="hint">{{ t('labels.form.gridStepHint') }}</span>
          </div>

          <div class="form-row">
            <label>{{ t('common.columns') }}</label>
            <div class="segmented">
              <button
                type="button"
                :class="{ active: form.columns === 1 }"
                @click="setColumns(1)"
              >
                {{ t('labels.form.columns1') }}
              </button>
              <button
                type="button"
                :class="{ active: form.columns === 2 }"
                @click="setColumns(2)"
              >
                {{ t('labels.form.columns2') }}
              </button>
            </div>
          </div>

          <div class="form-row">
            <label>{{ t('common.orientation') }}</label>
            <div class="segmented">
              <button
                type="button"
                :class="{ active: form.textOrientation === 'horizontal' }"
                @click="form.textOrientation = 'horizontal'"
              >
                {{ t('labels.form.orientationHorizontal') }}
              </button>
              <button
                type="button"
                :class="{ active: form.textOrientation === 'vertical' }"
                @click="form.textOrientation = 'vertical'"
              >
                {{ t('labels.form.orientationVertical') }}
              </button>
            </div>
          </div>

          <div class="form-row">
            <label>{{ t('common.direction') }}</label>
            <div class="segmented">
              <button
                type="button"
                :class="{ active: form.verticalTextDirection === 'up' }"
                @click="form.verticalTextDirection = 'up'"
              >
                {{ t('labels.form.directionUp') }}
              </button>
              <button
                type="button"
                :class="{ active: form.verticalTextDirection === 'down' }"
                @click="form.verticalTextDirection = 'down'"
              >
                {{ t('labels.form.directionDown') }}
              </button>
            </div>
            <span class="hint">{{ t('labels.form.directionHint') }}</span>
          </div>

          <div class="form-row">
            <label>
              {{ t('common.nameSide') }}
              <span class="label-note">{{ t('labels.form.nameSideHint') }}</span>
            </label>
            <div class="segmented" :class="{ disabled: form.columns === 2 }">
              <button
                type="button"
                :disabled="form.columns === 2"
                :class="{ active: form.nameSide === 'left' }"
                @click="form.nameSide = 'left'"
              >
                {{ t('labels.form.nameSideLeft') }}
              </button>
              <button
                type="button"
                :disabled="form.columns === 2"
                :class="{ active: form.nameSide === 'right' }"
                @click="form.nameSide = 'right'"
              >
                {{ t('labels.form.nameSideRight') }}
              </button>
            </div>
          </div>
        </div>

        <div class="toggle-row">
          <span>{{ t('common.showName') }}</span>
          <button
            type="button"
            class="switch"
            :class="{ on: form.showName }"
            :aria-pressed="form.showName"
            @click="form.showName = !form.showName"
          />
        </div>
      </div>

      <div class="card">
        <div class="card-title">
          <span>{{ t('common.pins') }}</span>
          <span class="meta">{{ t('labels.form.pinsCount', { pins: flatPins.length, rows }) }}</span>
        </div>
        <PinTableEditor
          :left-pins="leftPins"
          :right-pins="rightPins"
          :columns="form.columns"
          @add="addRow"
          @from-text="bulkOpen = true"
          @add-side="addSide"
          @remove="removePin"
          @move="movePin"
        />
        <span v-if="errorFor('pins')" class="field-error">{{ errorFor('pins') }}</span>
      </div>

      <div class="form-actions">
        <button class="btn" type="button" @click="emit('cancel')">{{ t('common.cancel') }}</button>
        <button class="btn btn-primary" type="button" @click="submit">
          <Icon name="check" />
          {{ label ? t('common.save') : t('common.create') }}
        </button>
      </div>
    </section>

    <aside class="label-form-preview">
      <div class="card preview-card">
        <div class="card-title">
          <span>{{ t('labels.form.preview') }}</span>
          <span class="meta">{{ previewLayout.width }} × {{ previewLayout.height }} {{ t('common.mm') }}</span>
        </div>
        <LabelPreview :label="previewLabel" />
        <div class="preview-caption">
          {{ t('labels.form.pinsCount', { pins: flatPins.length, rows }) }}
        </div>
      </div>

      <div v-if="smallPinWarning || smallTitleWarning" class="alert alert-warning">
        <Icon name="warning" />
        <span>
          {{
            smallPinWarning
              ? t('labels.form.previewWarning', { size: previewLayout.minPinFontSize.toFixed(2) })
              : t('labels.form.titleWarning', { size: previewLayout.titleFontSize.toFixed(2) })
          }}
        </span>
      </div>

      <div class="card">
        <div class="card-title">{{ t('common.used') }}</div>
        <p v-if="usageProjects.length" class="hint">
          {{ t('labels.form.usedIn', { projects: usageNames }) }}
        </p>
        <p v-else class="hint">{{ t('labels.form.notUsed') }}</p>
      </div>

    </aside>

    <PinTextImportDialog
      :open="bulkOpen"
      :columns="form.columns"
      @close="bulkOpen = false"
      @apply="applyBulk"
    />
  </div>
</template>
