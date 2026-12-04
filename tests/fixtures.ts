import type { LabelDefinition, Pin, Project, ProjectLabelEntry } from '@/types/models'
import { DEFAULT_GAP, DEFAULT_GRID_STEP, DEFAULT_MARGIN } from '@/lib/constants'

let counter = 0

export function makePin(text: string, color = '#000000'): Pin {
  counter += 1
  return { id: `pin_${counter}`, text, color }
}

export function makeLabel(overrides: Partial<LabelDefinition> = {}): LabelDefinition {
  counter += 1
  return {
    id: `lbl_${counter}`,
    name: `Label ${counter}`,
    columns: 1,
    width: 12,
    gridStep: DEFAULT_GRID_STEP,
    textOrientation: 'horizontal',
    verticalTextDirection: 'up',
    showName: true,
    pins: [makePin('A'), makePin('B'), makePin('C'), makePin('D')],
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  }
}

export function makeEntry(labelId: string, overrides: Partial<ProjectLabelEntry> = {}): ProjectLabelEntry {
  counter += 1
  return {
    id: `ple_${counter}`,
    labelId,
    count: 1,
    mirrorX: false,
    mirrorY: false,
    rotation: 0,
    ...overrides,
  }
}

export function makeProject(overrides: Partial<Project> = {}): Project {
  counter += 1
  return {
    id: `prj_${counter}`,
    name: `Project ${counter}`,
    page: { size: 'A4', margin: DEFAULT_MARGIN, gap: DEFAULT_GAP },
    labels: [],
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  }
}
