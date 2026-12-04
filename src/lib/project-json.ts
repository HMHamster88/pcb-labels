import type { LabelDefinition, Project, ProjectLabelEntry, Pin } from '@/types/models'
import {
  DEFAULT_GAP,
  DEFAULT_GRID_STEP,
  DEFAULT_MARGIN,
  MAX_GRID_STEP,
  MAX_LABEL_NAME,
  MAX_LABEL_WIDTH,
  MAX_PIN_TEXT,
  MAX_PROJECT_NAME,
  MAX_REPEAT,
  MIN_GRID_STEP,
  MIN_LABEL_WIDTH,
  PROJECT_EXPORT_FORMAT,
  PROJECT_EXPORT_VERSION,
} from './constants'
import { clamp, isValidColor, normalizeRotation, nowIso } from './format'
import { createId } from './id'

export interface ProjectExportPayload {
  format: string
  version: number
  exportedAt: string
  project: Project
  labels: LabelDefinition[]
}

export class ImportError extends Error {
  code: string

  constructor(code: string) {
    super(code)
    this.name = 'ImportError'
    this.code = code
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function asString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback
}

function asFiniteNumber(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback
}

function asBoolean(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback
}

function normalizePin(raw: unknown): Pin {
  if (!isRecord(raw)) throw new ImportError('import.invalidPin')
  const text = asString(raw.text)
  const color = asString(raw.color, '#000000')
  return {
    id: asString(raw.id) || createId('pin'),
    text: text.slice(0, MAX_PIN_TEXT),
    color: isValidColor(color) ? color : '#000000',
  }
}

export function normalizeLabel(raw: unknown): LabelDefinition {
  if (!isRecord(raw)) throw new ImportError('import.invalidLabel')
  const name = asString(raw.name).trim().slice(0, MAX_LABEL_NAME)
  if (!name) throw new ImportError('import.invalidLabelName')
  const columns = raw.columns === 2 ? 2 : 1
  const width = clamp(asFiniteNumber(raw.width, 12), MIN_LABEL_WIDTH, MAX_LABEL_WIDTH)
  const gridStep = clamp(
    asFiniteNumber(raw.gridStep, DEFAULT_GRID_STEP),
    MIN_GRID_STEP,
    MAX_GRID_STEP,
  )
  const pinsRaw = Array.isArray(raw.pins) ? raw.pins : []
  const pins = pinsRaw.map(normalizePin)
  const createdAt = asString(raw.createdAt) || nowIso()
  const updatedAt = asString(raw.updatedAt) || createdAt
  return {
    id: asString(raw.id) || createId('lbl'),
    name,
    columns,
    width,
    gridStep: gridStep > 0 ? gridStep : DEFAULT_GRID_STEP,
    textOrientation: raw.textOrientation === 'vertical' ? 'vertical' : 'horizontal',
    verticalTextDirection: raw.verticalTextDirection === 'down' ? 'down' : 'up',
    showName: asBoolean(raw.showName, true),
    pins,
    createdAt,
    updatedAt,
  }
}

function normalizeProjectEntry(
  raw: unknown,
  columnsById?: Map<string, 1 | 2>,
): ProjectLabelEntry {
  if (!isRecord(raw)) throw new ImportError('import.invalidProjectLabel')
  const labelId = asString(raw.labelId)
  if (!labelId) throw new ImportError('import.invalidProjectLabel')

  const hasNewFlags =
    typeof raw.mirrorX === 'boolean' || typeof raw.mirrorY === 'boolean'
  let mirrorX = asBoolean(raw.mirrorX, false)
  let mirrorY = asBoolean(raw.mirrorY, false)

  // Legacy v1: a single `mirrored` flag. For 2-column labels it swapped
  // columns, for 1-column labels it reversed the pins.
  if (!hasNewFlags && asBoolean(raw.mirrored, false)) {
    if (columnsById?.get(labelId) === 2) mirrorX = true
    else mirrorY = true
  }

  return {
    id: asString(raw.id) || createId('ple'),
    labelId,
    count: clamp(Math.round(asFiniteNumber(raw.count, 1)), 1, MAX_REPEAT),
    mirrorX,
    mirrorY,
    rotation: normalizeRotation(raw.rotation),
  }
}

export function normalizeProject(
  raw: unknown,
  columnsById?: Map<string, 1 | 2>,
): Project {
  if (!isRecord(raw)) throw new ImportError('import.invalidProject')
  const name = asString(raw.name).trim().slice(0, MAX_PROJECT_NAME)
  if (!name) throw new ImportError('import.invalidProjectName')
  const pageRaw = isRecord(raw.page) ? raw.page : {}
  const entriesRaw = Array.isArray(raw.labels) ? raw.labels : []
  const entries = entriesRaw.map((entry) => normalizeProjectEntry(entry, columnsById))
  const createdAt = asString(raw.createdAt) || nowIso()
  const updatedAt = asString(raw.updatedAt) || createdAt
  return {
    id: asString(raw.id) || createId('prj'),
    name,
    page: {
      size: 'A4',
      margin: clamp(asFiniteNumber(pageRaw.margin, DEFAULT_MARGIN), 0, 50),
      gap: clamp(asFiniteNumber(pageRaw.gap, DEFAULT_GAP), 0, 50),
    },
    labels: entries,
    createdAt,
    updatedAt,
  }
}

export function createProjectExport(
  project: Project,
  labels: LabelDefinition[],
): string {
  const usedIds = new Set(project.labels.map((entry) => entry.labelId))
  const usedLabels = labels.filter((label) => usedIds.has(label.id))
  const payload: ProjectExportPayload = {
    format: PROJECT_EXPORT_FORMAT,
    version: PROJECT_EXPORT_VERSION,
    exportedAt: nowIso(),
    project,
    labels: usedLabels,
  }
  return JSON.stringify(payload, null, 2)
}

export function parseProjectImport(text: string): {
  project: Project
  labels: LabelDefinition[]
} {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    throw new ImportError('import.invalidJson')
  }
  if (!isRecord(raw)) throw new ImportError('import.invalidFormat')
  if (raw.format !== PROJECT_EXPORT_FORMAT) throw new ImportError('import.invalidFormat')
  if (raw.version !== 1 && raw.version !== 2) {
    throw new ImportError('import.invalidVersion')
  }
  if (!isRecord(raw.project)) throw new ImportError('import.invalidProject')
  if (!Array.isArray(raw.labels)) throw new ImportError('import.invalidLabels')

  const labels = raw.labels.map(normalizeLabel)
  const ids = new Set<string>()
  const columnsById = new Map<string, 1 | 2>()
  for (const label of labels) {
    if (ids.has(label.id)) throw new ImportError('import.duplicateLabelId')
    ids.add(label.id)
    columnsById.set(label.id, label.columns)
  }

  const project = normalizeProject(raw.project, columnsById)
  for (const entry of project.labels) {
    if (!ids.has(entry.labelId)) throw new ImportError('import.missingLabel')
  }

  return { project, labels }
}
