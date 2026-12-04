import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { usePrintSelectionStore } from '@/stores/printSelection'
import { makeEntry, makeLabel, makeProject } from './fixtures'

describe('print selection store', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('selects all entries by default', () => {
    const store = usePrintSelectionStore()
    const ids = ['a', 'b', 'c']
    store.ensure('p1', ids)
    expect(store.selectedCount('p1', ids)).toBe(3)
    expect(store.isSelected('p1', 'b')).toBe(true)
  })

  it('toggles, clears and selects all', () => {
    const store = usePrintSelectionStore()
    const ids = ['a', 'b', 'c']
    store.ensure('p1', ids)
    store.toggle('p1', 'b', ids)
    expect(store.selectedCount('p1', ids)).toBe(2)
    expect(store.isSelected('p1', 'b')).toBe(false)
    store.clear('p1')
    expect(store.selectedCount('p1', ids)).toBe(0)
    store.selectAll('p1', ids)
    expect(store.selectedCount('p1', ids)).toBe(3)
  })

  it('keeps the selection when navigating and selects newly added entries', () => {
    const store = usePrintSelectionStore()
    store.ensure('p1', ['a', 'b'])
    store.toggle('p1', 'a', ['a', 'b'])
    expect(store.selectedCount('p1', ['a', 'b'])).toBe(1)
    store.ensure('p1', ['a', 'b', 'c'])
    expect(store.selectedCount('p1', ['a', 'b', 'c'])).toBe(2)
    expect(store.isSelected('p1', 'c')).toBe(true)
    store.ensure('p1', ['b', 'c'])
    expect(store.selectedCount('p1', ['b', 'c'])).toBe(2)
  })

  it('filters a project by selected entries', () => {
    const store = usePrintSelectionStore()
    const label = makeLabel({ id: 'lbl' })
    const project = makeProject({
      id: 'p1',
      labels: [makeEntry(label.id), makeEntry(label.id)],
    })
    store.ensure('p1', project.labels.map((entry) => entry.id))
    store.toggle('p1', project.labels[0].id, project.labels.map((entry) => entry.id))
    const filtered = store.filterProject(project)
    expect(filtered.labels).toHaveLength(1)
    expect(filtered.labels[0].id).toBe(project.labels[1].id)
    expect(project.labels).toHaveLength(2)
  })
})
