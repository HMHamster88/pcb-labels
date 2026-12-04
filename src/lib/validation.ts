import type { LabelDefinition, LabelInput, Project } from '@/types/models'
import {
  MAX_GRID_STEP,
  MAX_LABEL_NAME,
  MAX_LABEL_WIDTH,
  MAX_PIN_TEXT,
  MAX_PROJECT_NAME,
  MIN_GRID_STEP,
  MIN_LABEL_WIDTH,
} from './constants'
import { isValidColor } from './format'

export interface ValidationIssue {
  field: string
  key: string
  params?: Record<string, string | number>
}

function sameName(a: string, b: string): boolean {
  return a.trim().toLocaleLowerCase() === b.trim().toLocaleLowerCase()
}

export function validateLabelInput(
  input: LabelInput,
  labels: LabelDefinition[],
  editingId?: string,
): ValidationIssue[] {
  const issues: ValidationIssue[] = []
  const name = input.name.trim()

  if (!name) {
    issues.push({ field: 'name', key: 'validation.nameRequired' })
  } else if (name.length > MAX_LABEL_NAME) {
    issues.push({
      field: 'name',
      key: 'validation.nameTooLong',
      params: { max: MAX_LABEL_NAME },
    })
  } else if (labels.some((label) => label.id !== editingId && sameName(label.name, name))) {
    issues.push({ field: 'name', key: 'validation.nameUnique' })
  }

  if (!Number.isFinite(input.width) || input.width < MIN_LABEL_WIDTH || input.width > MAX_LABEL_WIDTH) {
    issues.push({
      field: 'width',
      key: 'validation.widthRange',
      params: { min: MIN_LABEL_WIDTH, max: MAX_LABEL_WIDTH },
    })
  }

  if (
    !Number.isFinite(input.gridStep) ||
    input.gridStep < MIN_GRID_STEP ||
    input.gridStep > MAX_GRID_STEP
  ) {
    issues.push({
      field: 'gridStep',
      key: 'validation.gridStepRange',
      params: { min: MIN_GRID_STEP, max: MAX_GRID_STEP },
    })
  }

  if (!input.pins.length || !input.pins.some((pin) => pin.text.trim())) {
    issues.push({ field: 'pins', key: 'validation.pinsRequired' })
  }

  if (input.pins.some((pin) => pin.text.length > MAX_PIN_TEXT)) {
    issues.push({
      field: 'pins',
      key: 'validation.pinTextTooLong',
      params: { max: MAX_PIN_TEXT },
    })
  }

  if (input.pins.some((pin) => !isValidColor(pin.color))) {
    issues.push({ field: 'pins', key: 'validation.colorInvalid' })
  }

  if (input.columns !== 1 && input.columns !== 2) {
    issues.push({ field: 'columns', key: 'validation.columnsInvalid' })
  }
  if (input.textOrientation !== 'horizontal' && input.textOrientation !== 'vertical') {
    issues.push({ field: 'orientation', key: 'validation.orientationInvalid' })
  }
  if (input.verticalTextDirection !== 'up' && input.verticalTextDirection !== 'down') {
    issues.push({ field: 'direction', key: 'validation.directionInvalid' })
  }
  if (input.nameSide !== 'left' && input.nameSide !== 'right') {
    issues.push({ field: 'nameSide', key: 'validation.nameSideInvalid' })
  }

  return issues
}

export function validateProjectInput(project: Project): ValidationIssue[] {
  const issues: ValidationIssue[] = []
  const name = project.name.trim()
  if (!name) {
    issues.push({ field: 'name', key: 'validation.projectNameRequired' })
  } else if (name.length > MAX_PROJECT_NAME) {
    issues.push({
      field: 'name',
      key: 'validation.projectNameTooLong',
      params: { max: MAX_PROJECT_NAME },
    })
  }
  if (!Number.isFinite(project.page.margin) || project.page.margin < 0 || project.page.margin > 50) {
    issues.push({ field: 'margin', key: 'validation.marginRange' })
  }
  if (!Number.isFinite(project.page.gap) || project.page.gap < 0 || project.page.gap > 50) {
    issues.push({ field: 'gap', key: 'validation.gapRange' })
  }
  return issues
}

export function issuesByField(issues: ValidationIssue[]): Record<string, ValidationIssue[]> {
  const result: Record<string, ValidationIssue[]> = {}
  for (const issue of issues) {
    ;(result[issue.field] ??= []).push(issue)
  }
  return result
}
