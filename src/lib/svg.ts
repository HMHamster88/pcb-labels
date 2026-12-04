import type { LabelDefinition, Project, ProjectSheets, SheetPage } from '@/types/models'
import { PAGE_HEIGHT, PAGE_WIDTH } from './constants'
import { escapeXml, formatNumber } from './format'
import { packProject } from './packing'

function renderPage(
  project: Project,
  page: SheetPage,
  pageNumber: number,
  pageCount: number,
): string {
  const content = page.placements
    .map(
      (placement) =>
        `<g transform="translate(${formatNumber(placement.x)} ${formatNumber(
          placement.y,
        )})" data-entry-id="${escapeXml(placement.entryId)}" data-label-id="${escapeXml(
          placement.label.id,
        )}">${placement.inner}</g>`,
    )
    .join('')

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${PAGE_WIDTH}mm" height="${PAGE_HEIGHT}mm" viewBox="0 0 ${PAGE_WIDTH} ${PAGE_HEIGHT}" version="1.1" shape-rendering="geometricPrecision">
  <title>${escapeXml(project.name)} — ${pageNumber}/${pageCount}</title>
  <desc>PCB labels sheet. Units: mm. Page ${pageNumber} of ${pageCount}.</desc>
  <rect x="0" y="0" width="${PAGE_WIDTH}" height="${PAGE_HEIGHT}" fill="#ffffff"/>
  <g id="page-${pageNumber}">${content}</g>
</svg>
`
}

export function generateProjectSheets(
  project: Project,
  labels: LabelDefinition[],
): ProjectSheets {
  const map = new Map(labels.map((label) => [label.id, label]))
  const packed = packProject(project, map)
  const pages = packed.map((page, index) =>
    renderPage(project, page, index + 1, packed.length),
  )
  const instanceCount = packed.reduce((sum, page) => sum + page.placements.length, 0)
  return { pages, pageCount: pages.length, instanceCount }
}
