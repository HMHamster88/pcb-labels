import type { LabelDefinition, Project, SheetPage, PlacedLabel } from '@/types/models'
import { PAGE_HEIGHT, PAGE_WIDTH } from './constants'
import { clamp, normalizeRotation } from './format'
import { layoutLabel } from './geometry'

interface Instance {
  entryId: string
  label: LabelDefinition
  mirrorX: boolean
  mirrorY: boolean
  rotation: ReturnType<typeof normalizeRotation>
  width: number
  height: number
  inner: string
}

export function packProject(
  project: Project,
  labels: Map<string, LabelDefinition>,
): SheetPage[] {
  const margin = clamp(Number(project.page.margin) || 0, 0, 50)
  const gap = clamp(Number(project.page.gap) || 0, 0, 50)

  const instances: Instance[] = []
  for (const entry of project.labels) {
    const label = labels.get(entry.labelId)
    if (!label) continue
    const count = clamp(Math.floor(Number(entry.count) || 0), 0, 999)
    for (let i = 0; i < count; i += 1) {
      const layout = layoutLabel(label, entry.mirrorX, entry.mirrorY)
      const rotation = normalizeRotation(entry.rotation)
      const rotated = rotation === 90 || rotation === 270
      instances.push({
        entryId: entry.id,
        label,
        mirrorX: entry.mirrorX,
        mirrorY: entry.mirrorY,
        rotation,
        width: rotated ? layout.height : layout.width,
        height: rotated ? layout.width : layout.height,
        inner: layout.inner,
      })
    }
  }

  if (instances.length === 0) {
    return [{ index: 0, placements: [] }]
  }

  const pages: SheetPage[] = []
  let placements: PlacedLabel[] = []
  let cursorX = margin
  let cursorY = margin
  let rowHeight = 0

  const finishPage = () => {
    pages.push({ index: pages.length, placements })
    placements = []
    cursorX = margin
    cursorY = margin
    rowHeight = 0
  }

  for (const instance of instances) {
    if (cursorX > margin && cursorX + instance.width > PAGE_WIDTH - margin) {
      cursorX = margin
      cursorY += rowHeight + gap
      rowHeight = 0
    }
    if (cursorY > margin && cursorY + instance.height > PAGE_HEIGHT - margin) {
      finishPage()
    }
    placements.push({
      entryId: instance.entryId,
      label: instance.label,
      mirrorX: instance.mirrorX,
      mirrorY: instance.mirrorY,
      rotation: instance.rotation,
      x: cursorX,
      y: cursorY,
      width: instance.width,
      height: instance.height,
      inner: instance.inner,
    })
    cursorX += instance.width + gap
    rowHeight = Math.max(rowHeight, instance.height)
  }

  if (placements.length > 0) {
    pages.push({ index: pages.length, placements })
  }

  return pages.length > 0 ? pages : [{ index: 0, placements: [] }]
}
