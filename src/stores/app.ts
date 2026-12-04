import { computed, ref, watch } from 'vue'
import { defineStore } from 'pinia'
import type {
  AppData,
  LabelDefinition,
  LabelInput,
  Project,
  ProjectLabelEntry,
} from '@/types/models'
import {
  DEFAULT_GAP,
  DEFAULT_GRID_STEP,
  DEFAULT_LABEL_WIDTH,
  DEFAULT_MARGIN,
  MAX_LABEL_NAME,
  MAX_PROJECT_NAME,
  MAX_REPEAT,
  SCHEMA_VERSION,
  STORAGE_KEY,
  BROKEN_STORAGE_KEY,
} from '@/lib/constants'
import { clamp, isValidColor, normalizeRotation, nowIso } from '@/lib/format'
import { createId } from '@/lib/id'
import { validateLabelInput, type ValidationIssue } from '@/lib/validation'
import {
  createProjectExport,
  normalizeLabel,
  normalizeProject,
  parseProjectImport,
} from '@/lib/project-json'
import { createDemoData } from '@/lib/demo'

type SaveState = 'saved' | 'saving' | 'error'

interface SaveLabelSuccess {
  ok: true
  label: LabelDefinition
}

interface SaveLabelFailure {
  ok: false
  issues: ValidationIssue[]
}

export type SaveLabelResult = SaveLabelSuccess | SaveLabelFailure

export type DeleteLabelResult =
  | { ok: true }
  | { ok: false; projects: Project[] }

export interface ImportProjectResult {
  project: Project
  addedLabels: number
  reusedLabels: number
}

function emptyData(): AppData {
  return {
    version: SCHEMA_VERSION,
    labels: [],
    projects: [],
    settings: {},
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function normalizeStoredData(raw: unknown): AppData {
  if (!isRecord(raw)) return emptyData()

  const labelsById = new Map<string, LabelDefinition>()
  if (Array.isArray(raw.labels)) {
    for (const item of raw.labels) {
      try {
        const label = normalizeLabel(item)
        labelsById.set(label.id, label)
      } catch {
        // Skip invalid entries, keep the rest of the library.
      }
    }
  }

  const columnsById = new Map<string, 1 | 2>()
  for (const label of labelsById.values()) columnsById.set(label.id, label.columns)

  const projectsById = new Map<string, Project>()
  if (Array.isArray(raw.projects)) {
    for (const item of raw.projects) {
      try {
        const project = normalizeProject(item, columnsById)
        project.labels = project.labels.filter((entry) => labelsById.has(entry.labelId))
        projectsById.set(project.id, project)
      } catch {
        // Skip invalid projects.
      }
    }
  }

  const settingsRaw = isRecord(raw.settings) ? raw.settings : {}
  const activeProjectId =
    typeof settingsRaw.activeProjectId === 'string' &&
    projectsById.has(settingsRaw.activeProjectId)
      ? settingsRaw.activeProjectId
      : undefined

  return {
    version: SCHEMA_VERSION,
    labels: [...labelsById.values()],
    projects: [...projectsById.values()],
    settings: { activeProjectId },
  }
}

function sameName(a: string, b: string): boolean {
  return a.trim().toLocaleLowerCase() === b.trim().toLocaleLowerCase()
}

function sanitizeLabelInput(input: LabelInput): LabelInput {
  return {
    ...input,
    name: input.name.trim(),
    width: Number(input.width),
    gridStep: Number(input.gridStep),
    pins: input.pins.map((pin) => ({
      ...pin,
      text: pin.text.trim(),
      color: isValidColor(pin.color) ? pin.color : '#000000',
    })),
  }
}

export const useAppStore = defineStore('app', () => {
  const data = ref<AppData>(emptyData())
  const loaded = ref(false)
  const loadError = ref<string | null>(null)
  const saveState = ref<SaveState>('saved')
  const lastSavedAt = ref<number | null>(null)
  let saveTimer: ReturnType<typeof setTimeout> | null = null
  let autosaveStarted = false

  const labels = computed(() => data.value.labels)
  const projects = computed(() => data.value.projects)
  const activeProjectId = computed(() => data.value.settings.activeProjectId)

  function getLabel(id: string): LabelDefinition | undefined {
    return data.value.labels.find((label) => label.id === id)
  }

  function getProject(id: string): Project | undefined {
    return data.value.projects.find((project) => project.id === id)
  }

  function labelUsage(id: string): Project[] {
    return data.value.projects.filter((project) =>
      project.labels.some((entry) => entry.labelId === id),
    )
  }

  function touchProject(project: Project): void {
    project.updatedAt = nowIso()
  }

  function setActiveProject(id: string | undefined): void {
    data.value.settings.activeProjectId = id
  }

  function load(): void {
    if (loaded.value) return
    loaded.value = true
    if (typeof localStorage === 'undefined') return
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) return
      try {
        const parsed = JSON.parse(raw) as unknown
        data.value = normalizeStoredData(parsed)
      } catch {
        loadError.value = 'storage.readError'
        try {
          localStorage.setItem(BROKEN_STORAGE_KEY, raw)
        } catch {
          // Ignore backup failure.
        }
      }
    } catch {
      loadError.value = 'storage.readError'
    }
  }

  function saveNow(): boolean {
    if (saveTimer) {
      clearTimeout(saveTimer)
      saveTimer = null
    }
    if (typeof localStorage === 'undefined') {
      saveState.value = 'saved'
      lastSavedAt.value = Date.now()
      return true
    }
    saveState.value = 'saving'
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data.value))
      saveState.value = 'saved'
      lastSavedAt.value = Date.now()
      return true
    } catch {
      saveState.value = 'error'
      return false
    }
  }

  function scheduleSave(): void {
    saveState.value = 'saving'
    if (saveTimer) clearTimeout(saveTimer)
    saveTimer = setTimeout(() => {
      saveNow()
    }, 250)
  }

  function startAutosave(): void {
    if (autosaveStarted) return
    autosaveStarted = true
    watch(data, scheduleSave, { deep: true })
  }

  function saveLabel(input: LabelInput, editingId?: string): SaveLabelResult {
    const sanitized = sanitizeLabelInput(input)
    const issues = validateLabelInput(sanitized, data.value.labels, editingId)
    if (issues.length > 0) return { ok: false, issues }

    const timestamp = nowIso()
    const existing = editingId
      ? data.value.labels.find((label) => label.id === editingId)
      : undefined

    if (existing) {
      Object.assign(existing, sanitized, { updatedAt: timestamp })
      return { ok: true, label: existing }
    }

    const label: LabelDefinition = {
      ...sanitized,
      id: createId('lbl'),
      createdAt: timestamp,
      updatedAt: timestamp,
    }
    data.value.labels.push(label)
    return { ok: true, label }
  }

  function deleteLabel(id: string, force = false): DeleteLabelResult {
    const usage = labelUsage(id)
    if (usage.length > 0 && !force) {
      return { ok: false, projects: usage }
    }
    data.value.labels = data.value.labels.filter((label) => label.id !== id)
    for (const project of data.value.projects) {
      const before = project.labels.length
      project.labels = project.labels.filter((entry) => entry.labelId !== id)
      if (project.labels.length !== before) touchProject(project)
    }
    return { ok: true }
  }

  function duplicateLabel(id: string, suffix = 'copy'): LabelDefinition | null {
    const source = getLabel(id)
    if (!source) return null
    const suffixText = ` ${suffix}`.trimEnd()
    const baseName = `${source.name
      .slice(0, Math.max(1, MAX_LABEL_NAME - suffixText.length))
      .trimEnd()}${suffixText}`
    let name = baseName
    let counter = 2
    while (data.value.labels.some((label) => sameName(label.name, name))) {
      const counterText = ` ${counter}`
      name = `${baseName
        .slice(0, Math.max(1, MAX_LABEL_NAME - counterText.length))
        .trimEnd()}${counterText}`
      counter += 1
    }
    const timestamp = nowIso()
    const copy: LabelDefinition = {
      ...source,
      id: createId('lbl'),
      name,
      pins: source.pins.map((pin) => ({ ...pin, id: createId('pin') })),
      createdAt: timestamp,
      updatedAt: timestamp,
    }
    data.value.labels.push(copy)
    return copy
  }

  function createProject(name: string): Project {
    const timestamp = nowIso()
    const project: Project = {
      id: createId('prj'),
      name: name.trim() || 'Project',
      page: { size: 'A4', margin: DEFAULT_MARGIN, gap: DEFAULT_GAP },
      labels: [],
      createdAt: timestamp,
      updatedAt: timestamp,
    }
    data.value.projects.push(project)
    setActiveProject(project.id)
    return project
  }

  function updateProject(
    id: string,
    patch: { name?: string; page?: { margin?: number; gap?: number } },
  ): Project | null {
    const project = getProject(id)
    if (!project) return null
    if (patch.name !== undefined) project.name = patch.name.trim()
    if (patch.page) {
      if (patch.page.margin !== undefined) {
        project.page.margin = clamp(Number(patch.page.margin) || 0, 0, 50)
      }
      if (patch.page.gap !== undefined) {
        project.page.gap = clamp(Number(patch.page.gap) || 0, 0, 50)
      }
    }
    touchProject(project)
    return project
  }

  function deleteProject(id: string): void {
    data.value.projects = data.value.projects.filter((project) => project.id !== id)
    if (data.value.settings.activeProjectId === id) {
      data.value.settings.activeProjectId = data.value.projects[0]?.id
    }
  }

  function duplicateProject(id: string, suffix = 'copy'): Project | null {
    const source = getProject(id)
    if (!source) return null
    const timestamp = nowIso()
    const suffixText = ` ${suffix}`.trimEnd()
    const copy: Project = {
      ...source,
      id: createId('prj'),
      name: `${source.name
        .slice(0, Math.max(1, MAX_PROJECT_NAME - suffixText.length))
        .trimEnd()}${suffixText}`,
      labels: source.labels.map((entry) => ({
        ...entry,
        id: createId('ple'),
      })),
      createdAt: timestamp,
      updatedAt: timestamp,
    }
    data.value.projects.push(copy)
    return copy
  }

  function addLabelToProject(projectId: string, labelId: string): ProjectLabelEntry | null {
    const project = getProject(projectId)
    const label = getLabel(labelId)
    if (!project || !label) return null
    const entry: ProjectLabelEntry = {
      id: createId('ple'),
      labelId,
      count: 1,
      mirrorX: false,
      mirrorY: false,
      rotation: 0,
    }
    project.labels.push(entry)
    touchProject(project)
    return entry
  }

  function updateProjectLabel(
    projectId: string,
    entryId: string,
    patch: { count?: number; mirrorX?: boolean; mirrorY?: boolean; rotation?: number },
  ): void {
    const project = getProject(projectId)
    if (!project) return
    const entry = project.labels.find((item) => item.id === entryId)
    if (!entry) return
    if (patch.count !== undefined) {
      entry.count = clamp(Math.round(Number(patch.count) || 1), 1, MAX_REPEAT)
    }
    if (patch.mirrorX !== undefined) entry.mirrorX = Boolean(patch.mirrorX)
    if (patch.mirrorY !== undefined) entry.mirrorY = Boolean(patch.mirrorY)
    if (patch.rotation !== undefined) entry.rotation = normalizeRotation(patch.rotation)
    touchProject(project)
  }

  function removeProjectLabel(projectId: string, entryId: string): void {
    const project = getProject(projectId)
    if (!project) return
    const before = project.labels.length
    project.labels = project.labels.filter((entry) => entry.id !== entryId)
    if (project.labels.length !== before) touchProject(project)
  }

  function moveProjectLabel(projectId: string, entryId: string, direction: -1 | 1): void {
    const project = getProject(projectId)
    if (!project) return
    const index = project.labels.findIndex((entry) => entry.id === entryId)
    if (index < 0) return
    const target = index + direction
    if (target < 0 || target >= project.labels.length) return
    const [entry] = project.labels.splice(index, 1)
    project.labels.splice(target, 0, entry)
    touchProject(project)
  }

  function exportProjectJson(id: string): string | null {
    const project = getProject(id)
    if (!project) return null
    return createProjectExport(project, data.value.labels)
  }

  function importProject(text: string): ImportProjectResult {
    const parsed = parseProjectImport(text)
    const idMap = new Map<string, string>()
    let addedLabels = 0
    let reusedLabels = 0

    for (const importedLabel of parsed.labels) {
      const byId = data.value.labels.find((label) => label.id === importedLabel.id)
      if (byId) {
        idMap.set(importedLabel.id, byId.id)
        reusedLabels += 1
        continue
      }
      const byName = data.value.labels.find((label) => sameName(label.name, importedLabel.name))
      if (byName) {
        idMap.set(importedLabel.id, byName.id)
        reusedLabels += 1
        continue
      }
      const label: LabelDefinition = {
        ...importedLabel,
        id: createId('lbl'),
        createdAt: nowIso(),
        updatedAt: nowIso(),
      }
      data.value.labels.push(label)
      idMap.set(importedLabel.id, label.id)
      addedLabels += 1
    }

    const timestamp = nowIso()
    const project: Project = {
      ...parsed.project,
      id: createId('prj'),
      labels: parsed.project.labels.map((entry) => ({
        ...entry,
        id: createId('ple'),
        labelId: idMap.get(entry.labelId) ?? entry.labelId,
      })),
      createdAt: timestamp,
      updatedAt: timestamp,
    }
    data.value.projects.push(project)
    setActiveProject(project.id)
    return { project, addedLabels, reusedLabels }
  }

  function loadDemo(names?: { weather?: string; robot?: string }): boolean {
    if (data.value.labels.length > 0 || data.value.projects.length > 0) return false
    const demo = createDemoData(names)
    data.value.labels = demo.labels
    data.value.projects = demo.projects
    setActiveProject(demo.projects[0]?.id)
    return true
  }

  function resetAll(): void {
    data.value = emptyData()
    saveNow()
  }

  return {
    data,
    loaded,
    loadError,
    saveState,
    lastSavedAt,
    labels,
    projects,
    activeProjectId,
    getLabel,
    getProject,
    labelUsage,
    setActiveProject,
    load,
    saveNow,
    startAutosave,
    saveLabel,
    deleteLabel,
    duplicateLabel,
    createProject,
    updateProject,
    deleteProject,
    duplicateProject,
    addLabelToProject,
    updateProjectLabel,
    removeProjectLabel,
    moveProjectLabel,
    exportProjectJson,
    importProject,
    loadDemo,
    resetAll,
  }
})
