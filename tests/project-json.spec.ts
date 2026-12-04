import { describe, expect, it } from 'vitest'
import {
  createProjectExport,
  ImportError,
  parseProjectImport,
} from '@/lib/project-json'
import { makeEntry, makeLabel, makeProject } from './fixtures'

describe('project JSON', () => {
  it('exports only used labels and imports them back', () => {
    const used = makeLabel({ id: 'used', name: 'Used label' })
    const unused = makeLabel({ id: 'unused', name: 'Unused label' })
    const project = makeProject({ name: 'Demo', labels: [makeEntry(used.id)] })
    const json = createProjectExport(project, [used, unused])
    const parsed = parseProjectImport(json)
    expect(parsed.project.name).toBe('Demo')
    expect(parsed.labels).toHaveLength(1)
    expect(parsed.labels[0].id).toBe('used')
    expect(parsed.project.labels[0].labelId).toBe('used')
  })

  it('rejects an unknown format', () => {
    expect(() => parseProjectImport('{"format":"other","version":1}')).toThrow(ImportError)
  })

  it('rejects an unknown version', () => {
    const label = makeLabel()
    const project = makeProject({ labels: [makeEntry(label.id)] })
    const raw = JSON.parse(createProjectExport(project, [label]))
    raw.version = 99
    expect(() => parseProjectImport(JSON.stringify(raw))).toThrow(ImportError)
  })

  it('rejects a project that references a missing label', () => {
    const label = makeLabel()
    const project = makeProject({ labels: [makeEntry(label.id)] })
    const raw = JSON.parse(createProjectExport(project, [label]))
    raw.project.labels[0].labelId = 'missing'
    expect(() => parseProjectImport(JSON.stringify(raw))).toThrow(ImportError)
  })
})
