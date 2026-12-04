import { ref } from 'vue'
import { defineStore } from 'pinia'
import type { Project } from '@/types/models'

/**
 * Print selection is intentionally session-only: it is not written to the
 * project or localStorage. On a fresh page load every project entry is selected.
 */
export const usePrintSelectionStore = defineStore('printSelection', () => {
  const selections = ref<Record<string, string[]>>({})
  const known = ref<Record<string, string[]>>({})

  function ensure(projectId: string, entryIds: string[]): void {
    const current = selections.value[projectId]
    const knownIds = known.value[projectId]
    if (!current || !knownIds) {
      selections.value[projectId] = [...entryIds]
      known.value[projectId] = [...entryIds]
      return
    }

    const valid = new Set(entryIds)
    const knownSet = new Set(knownIds)
    const next = current.filter((id) => valid.has(id))
    // Only auto-select genuinely new entries. Entries that were explicitly
    // deselected must stay deselected when the project is reopened.
    for (const id of entryIds) {
      if (!knownSet.has(id) && !next.includes(id)) next.push(id)
    }
    selections.value[projectId] = next
    known.value[projectId] = [...entryIds]
  }

  function getIds(projectId: string): string[] | undefined {
    return selections.value[projectId]
  }

  function isSelected(projectId: string, entryId: string): boolean {
    const current = selections.value[projectId]
    return current ? current.includes(entryId) : true
  }

  function selectedCount(projectId: string, entryIds: string[]): number {
    const current = selections.value[projectId]
    if (!current) return entryIds.length
    const valid = new Set(entryIds)
    return current.filter((id) => valid.has(id)).length
  }

  function toggle(projectId: string, entryId: string, entryIds: string[]): void {
    ensure(projectId, entryIds)
    const current = selections.value[projectId] ?? []
    selections.value[projectId] = current.includes(entryId)
      ? current.filter((id) => id !== entryId)
      : [...current, entryId]
  }

  function selectAll(projectId: string, entryIds: string[]): void {
    selections.value[projectId] = [...entryIds]
  }

  function clear(projectId: string): void {
    selections.value[projectId] = []
  }

  function filterProject(project: Project): Project {
    ensure(project.id, project.labels.map((entry) => entry.id))
    const current = new Set(selections.value[project.id] ?? [])
    return {
      ...project,
      labels: project.labels.filter((entry) => current.has(entry.id)),
    }
  }

  function forget(projectId: string): void {
    delete selections.value[projectId]
    delete known.value[projectId]
  }

  return {
    selections,
    known,
    ensure,
    getIds,
    isSelected,
    selectedCount,
    toggle,
    selectAll,
    clear,
    filterProject,
    forget,
  }
})
