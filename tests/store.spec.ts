import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useAppStore } from '@/stores/app'
import type { LabelInput } from '@/types/models'
import { makePin } from './fixtures'

function labelInput(name = 'Arduino Nano'): LabelInput {
  return {
    name,
    columns: 2,
    width: 12,
    gridStep: 2.54,
    textOrientation: 'horizontal',
    verticalTextDirection: 'up',
    showName: true,
    pins: [makePin('A'), makePin('B')],
  }
}

describe('app store', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('creates a label and rejects a duplicate name', () => {
    const store = useAppStore()
    const first = store.saveLabel(labelInput())
    expect(first.ok).toBe(true)
    const second = store.saveLabel(labelInput())
    expect(second.ok).toBe(false)
    if (!second.ok) {
      expect(second.issues[0].key).toBe('validation.nameUnique')
    }
  })

  it('blocks deleting a used label unless forced, then removes project entries', () => {
    const store = useAppStore()
    const saved = store.saveLabel(labelInput())
    if (!saved.ok) throw new Error('label not saved')
    const project = store.createProject('Test project')
    store.addLabelToProject(project.id, saved.label.id)

    const blocked = store.deleteLabel(saved.label.id)
    expect(blocked.ok).toBe(false)
    if (!blocked.ok) expect(blocked.projects).toHaveLength(1)

    const forced = store.deleteLabel(saved.label.id, true)
    expect(forced.ok).toBe(true)
    expect(store.getProject(project.id)?.labels).toHaveLength(0)
  })

  it('imports a project and reuses an existing label by id', () => {
    const store = useAppStore()
    const saved = store.saveLabel(labelInput())
    if (!saved.ok) throw new Error('label not saved')
    const project = store.createProject('Exported project')
    store.addLabelToProject(project.id, saved.label.id)
    const json = store.exportProjectJson(project.id)
    expect(json).toBeTruthy()

    const result = store.importProject(json as string)
    expect(result.addedLabels).toBe(0)
    expect(result.reusedLabels).toBe(1)
    expect(store.projects).toHaveLength(2)
    expect(store.labels).toHaveLength(1)
    expect(store.getProject(result.project.id)?.labels[0].labelId).toBe(saved.label.id)
  })

  it('allows mirroring a one-column label', () => {
    const store = useAppStore()
    const saved = store.saveLabel({ ...labelInput('One column'), columns: 1 })
    if (!saved.ok) throw new Error('label not saved')
    const project = store.createProject('Mirror test')
    const entry = store.addLabelToProject(project.id, saved.label.id)
    if (!entry) throw new Error('entry not created')
    store.updateProjectLabel(project.id, entry.id, { mirrorX: true, mirrorY: true })
    expect(store.getProject(project.id)?.labels[0].mirrorX).toBe(true)
    expect(store.getProject(project.id)?.labels[0].mirrorY).toBe(true)
  })

  it('stores rotation per project entry', () => {
    const store = useAppStore()
    const saved = store.saveLabel(labelInput('Rotated'))
    if (!saved.ok) throw new Error('label not saved')
    const project = store.createProject('Rotation test')
    const entry = store.addLabelToProject(project.id, saved.label.id)
    if (!entry) throw new Error('entry not created')
    store.updateProjectLabel(project.id, entry.id, { rotation: 90 })
    expect(store.getProject(project.id)?.labels[0].rotation).toBe(90)
    store.updateProjectLabel(project.id, entry.id, { rotation: 999 })
    expect(store.getProject(project.id)?.labels[0].rotation).toBe(0)
  })

  it('reuses a label by name when the imported id is different', () => {
    const store = useAppStore()
    const saved = store.saveLabel(labelInput('Arduino Nano'))
    if (!saved.ok) throw new Error('label not saved')
    const project = store.createProject('Exported project')
    store.addLabelToProject(project.id, saved.label.id)
    const raw = JSON.parse(store.exportProjectJson(project.id) as string)
    raw.labels[0].id = 'imported-id'
    raw.project.labels[0].labelId = 'imported-id'
    const result = store.importProject(JSON.stringify(raw))
    expect(result.addedLabels).toBe(0)
    expect(result.reusedLabels).toBe(1)
    expect(store.getProject(result.project.id)?.labels[0].labelId).toBe(saved.label.id)
  })

  it('keeps a per-label grid step', () => {
    const store = useAppStore()
    const saved = store.saveLabel({ ...labelInput('Servo'), gridStep: 2 })
    expect(saved.ok).toBe(true)
    if (saved.ok) expect(store.getLabel(saved.label.id)?.gridStep).toBe(2)
  })
})
