import type {
  LabelDefinition,
  LabelLayout,
  Pin,
  VerticalTextDirection,
} from '@/types/models'
import {
  MIN_FONT_SIZE,
  PADDING,
  PIN_FONT_SIZE,
  ROW_GAP,
  TITLE_FONT_SIZE,
  TITLE_GUTTER,
  VERTICAL_ROW_GAP,
} from './constants'
import { escapeXml, formatNumber, safeColor } from './format'
import { getTextWidthFactor } from './text-measure'

export interface SplitPins {
  left: Pin[]
  right: Pin[]
  rows: number
}

export function splitPins(pins: Pin[], columns: 1 | 2): SplitPins {
  if (columns === 1) {
    return { left: [...pins], right: [], rows: pins.length }
  }
  const half = Math.ceil(pins.length / 2)
  return {
    left: pins.slice(0, half),
    right: pins.slice(half),
    rows: Math.max(half, pins.length - half),
  }
}

export function joinPins(left: Pin[], right: Pin[], columns: 1 | 2): Pin[] {
  return columns === 1 ? [...left] : [...left, ...right]
}

function fitFontSize(
  text: string,
  maxWidth: number,
  maxHeight: number,
  preferred: number,
  rotated: boolean,
): number {
  const factor = getTextWidthFactor(text)
  if (!text || factor <= 0) return preferred
  const byWidth = rotated ? maxWidth : maxWidth / factor
  const byHeight = rotated ? maxHeight / factor : maxHeight
  return Math.max(MIN_FONT_SIZE, Math.min(preferred, byWidth, byHeight))
}

interface TextElementOptions {
  text: string
  color: string
  size: number
  x?: number
  y?: number
  anchor: 'start' | 'middle' | 'end'
  rotateAround?: { x: number; y: number }
  angle?: number
}

function textElement({
  text,
  color,
  size,
  x = 0,
  y = 0,
  anchor,
  rotateAround,
  angle = -90,
}: TextElementOptions): string {
  const common = `font-family="Arial, Helvetica, sans-serif" font-size="${formatNumber(
    size,
  )}" fill="${safeColor(color)}" dominant-baseline="central"`
  if (rotateAround) {
    return `<g transform="translate(${formatNumber(rotateAround.x)} ${formatNumber(
      rotateAround.y,
    )}) rotate(${formatNumber(angle)})"><text x="0" y="0" text-anchor="${anchor}" ${common}>${escapeXml(
      text,
    )}</text></g>`
  }
  return `<text x="${formatNumber(x)}" y="${formatNumber(
    y,
  )}" text-anchor="${anchor}" ${common}>${escapeXml(text)}</text>`
}

export function layoutLabel(
  label: LabelDefinition,
  mirrorX = false,
  mirrorY = false,
): LabelLayout {
  const W = Math.max(0.1, label.width)
  const g = Math.max(0.1, label.gridStep)
  const columns = label.columns
  const rotatedText = label.textOrientation === 'vertical'
  const angle = label.verticalTextDirection === 'down' ? 90 : -90

  const split = splitPins(label.pins, columns)
  let left = split.left
  let right = split.right

  // Horizontal reflection: swap columns for 2-column labels. For a 1-column
  // label it moves the title to the left and aligns the pins to the right.
  if (mirrorX && columns === 2) {
    ;[left, right] = [right, left]
  }

  const rowCount = Math.max(left.length, right.length)
  const rowPairs = Array.from({ length: rowCount }, (_, index) => ({
    left: left[index],
    right: right[index],
  }))
  if (mirrorY) rowPairs.reverse()

  const H = rowCount * g
  const gutter = label.showName ? TITLE_GUTTER : 0
  const pinAreaW = Math.max(0.6, W - gutter - 2 * PADDING)
  const columnW = columns === 2 ? pinAreaW / 2 : pinAreaW
  const cellH = Math.max(0.6, g - (rotatedText ? VERTICAL_ROW_GAP : ROW_GAP))
  const titleOnLeft = columns === 1 && mirrorX
  const pinStartX = titleOnLeft ? gutter + PADDING : PADDING
  const pinEndX = columns === 1 && !titleOnLeft ? W - gutter - PADDING : W - PADDING

  const parts: string[] = []
  parts.push(
    `<rect x="0" y="0" width="${formatNumber(W)}" height="${formatNumber(
      H,
    )}" fill="none" stroke="#000000" stroke-width="0.1" stroke-dasharray="0.6 0.6"/>`,
  )

  let titleFontSize = 0
  if (label.showName && label.name.trim()) {
    const nameFactor = getTextWidthFactor(label.name)
    const byHeight = nameFactor > 0 ? (H - 2 * PADDING) / nameFactor : TITLE_FONT_SIZE
    titleFontSize = Math.max(
      MIN_FONT_SIZE,
      Math.min(TITLE_FONT_SIZE, Math.max(0.6, gutter - 0.3), byHeight),
    )
    const titleX = columns === 2 ? W / 2 : titleOnLeft ? gutter / 2 : W - gutter / 2
    parts.push(
      textElement({
        text: label.name,
        color: '#000000',
        size: titleFontSize,
        anchor: 'middle',
        rotateAround: { x: titleX, y: H / 2 },
        angle,
      }),
    )
  }

  const pinFontSizes: number[] = []

  for (let i = 0; i < rowPairs.length; i += 1) {
    const row = rowPairs[i]
    const cy = (i + 0.5) * g

    if (row.left && row.left.text.trim()) {
      const size = fitFontSize(row.left.text, columnW, cellH, PIN_FONT_SIZE, rotatedText)
      pinFontSizes.push(size)
      if (rotatedText) {
        const cx = columns === 2 ? PADDING + columnW / 2 : pinStartX + columnW / 2
        parts.push(
          textElement({
            text: row.left.text,
            color: row.left.color,
            size,
            anchor: 'middle',
            rotateAround: { x: cx, y: cy },
            angle,
          }),
        )
      } else {
        parts.push(
          textElement({
            text: row.left.text,
            color: row.left.color,
            size,
            x: columns === 2 ? PADDING : mirrorX ? pinEndX : pinStartX,
            y: cy,
            anchor: columns === 2 || !mirrorX ? 'start' : 'end',
          }),
        )
      }
    }

    if (row.right && row.right.text.trim()) {
      const size = fitFontSize(row.right.text, columnW, cellH, PIN_FONT_SIZE, rotatedText)
      pinFontSizes.push(size)
      if (rotatedText) {
        parts.push(
          textElement({
            text: row.right.text,
            color: row.right.color,
            size,
            anchor: 'middle',
            rotateAround: { x: W - PADDING - columnW / 2, y: cy },
            angle,
          }),
        )
      } else {
        parts.push(
          textElement({
            text: row.right.text,
            color: row.right.color,
            size,
            x: W - PADDING,
            y: cy,
            anchor: 'end',
          }),
        )
      }
    }
  }

  return {
    width: W,
    height: H,
    inner: `<g class="label" data-label="${escapeXml(label.name)}">${parts.join('')}</g>`,
    titleFontSize,
    pinFontSizes,
    minPinFontSize: pinFontSizes.length ? Math.min(...pinFontSizes) : PIN_FONT_SIZE,
  }
}

export function renderLabelPreviewSvg(label: LabelDefinition): string {
  const layout = layoutLabel(label)
  const pad = 2
  const w = layout.width + pad * 2
  const h = layout.height + pad * 2
  const gridStep = Math.max(0.1, label.gridStep)
  const gridLines: string[] = []
  for (let x = 0; x <= layout.width + 0.001; x += gridStep) {
    gridLines.push(
      `<line x1="${formatNumber(x)}" y1="0" x2="${formatNumber(x)}" y2="${formatNumber(
        layout.height,
      )}"/>`,
    )
  }
  for (let y = 0; y <= layout.height + 0.001; y += gridStep) {
    gridLines.push(
      `<line x1="0" y1="${formatNumber(y)}" x2="${formatNumber(layout.width)}" y2="${formatNumber(
        y,
      )}"/>`,
    )
  }
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${formatNumber(w)}mm" height="${formatNumber(
    h,
  )}mm" viewBox="0 0 ${formatNumber(w)} ${formatNumber(
    h,
  )}" version="1.1" shape-rendering="geometricPrecision">
  <title>${escapeXml(label.name)}</title>
  <rect x="0" y="0" width="${formatNumber(w)}" height="${formatNumber(h)}" fill="#ffffff"/>
  <g transform="translate(${formatNumber(pad)} ${formatNumber(
    pad,
  )})" stroke="#b9d4ff" stroke-width="0.05" opacity="0.85">${gridLines.join('')}</g>
  <g transform="translate(${formatNumber(pad)} ${formatNumber(pad)})">${layout.inner}</g>
</svg>
`
}

export function directionAngle(direction: VerticalTextDirection): number {
  return direction === 'down' ? 90 : -90
}
