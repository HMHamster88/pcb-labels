import { strToU8, zipSync } from 'fflate'
import { safeFileName } from './format'

export function downloadBlob(filename: string, blob: Blob): void {
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function downloadText(
  filename: string,
  text: string,
  mime = 'application/json',
): void {
  downloadBlob(filename, new Blob([text], { type: `${mime};charset=utf-8` }))
}

export function downloadProjectJson(projectName: string, json: string): void {
  downloadText(`${safeFileName(projectName)}.json`, json)
}

export function downloadProjectSheets(projectName: string, pages: string[]): void {
  const base = safeFileName(projectName)
  if (pages.length === 1) {
    downloadText(`${base}.svg`, pages[0], 'image/svg+xml')
    return
  }
  const files: Record<string, Uint8Array> = {}
  pages.forEach((svg, index) => {
    files[`${base}-page-${index + 1}.svg`] = strToU8(svg)
  })
  const zipped = zipSync(files, { level: 6 })
  downloadBlob(`${base}-svg.zip`, new Blob([zipped], { type: 'application/zip' }))
}
