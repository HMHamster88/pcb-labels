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

  it('round-trips label rotation', () => {
    const label = makeLabel({ id: 'rot' })
    const project = makeProject({
      labels: [makeEntry(label.id, { rotation: 270 })],
    })
    const parsed = parseProjectImport(createProjectExport(project, [label]))
    expect(parsed.project.labels[0].rotation).toBe(270)
  })

  it('imports legacy v1 mirrored entries as mirrorX/mirrorY', () => {
    const two = makeLabel({ id: 'two', columns: 2 })
    const one = makeLabel({ id: 'one', columns: 1 })
    const project = makeProject({
      labels: [
        makeEntry(two.id, { mirrorX: true, mirrorY: false }),
        makeEntry(one.id, { mirrorX: false, mirrorY: true }),
      ],
    })
    const raw = JSON.parse(createProjectExport(project, [two, one]))
    raw.version = 1
    raw.project.labels[0] = {
      id: 'e1',
      labelId: two.id,
      count: 1,
      mirrored: true,
    }
    raw.project.labels[1] = {
      id: 'e2',
      labelId: one.id,
      count: 1,
      mirrored: true,
    }

    const parsed = parseProjectImport(JSON.stringify(raw))
    expect(parsed.project.labels[0].mirrorX).toBe(true)
    expect(parsed.project.labels[0].mirrorY).toBe(false)
    expect(parsed.project.labels[1].mirrorX).toBe(false)
    expect(parsed.project.labels[1].mirrorY).toBe(true)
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
