import { FONT_FAMILY } from './constants'

type Measurer = (text: string) => number

const cache = new Map<string, number>()

const NARROW = new Set(['i', 'l', 'j', 't', 'f', 'r', 'I', '1', ' ', '.', ',', ':', ';', '|', '!', "'", '`'])
const WIDE = new Set(['m', 'w', 'M', 'W', '@', '%', '&'])

function fallbackFactor(text: string): number {
  let total = 0
  for (const char of text) {
    if (NARROW.has(char)) total += 0.3
    else if (WIDE.has(char)) total += 0.9
    else if (char === ' ') total += 0.28
    else if (/[A-ZА-ЯЁ0-9]/.test(char)) total += 0.62
    else total += 0.56
  }
  return total
}

let measure: Measurer = fallbackFactor

export function setTextMeasurer(next: Measurer): void {
  measure = next
  cache.clear()
}

export function resetTextMeasurer(): void {
  measure = fallbackFactor
  cache.clear()
}

export function getTextWidthFactor(text: string): number {
  if (!text) return 0
  const cached = cache.get(text)
  if (cached !== undefined) return cached
  const value = measure(text)
  cache.set(text, value)
  return value
}

export function measureTextWidth(text: string, fontSize: number): number {
  return getTextWidthFactor(text) * fontSize
}

let installed = false

export function installCanvasTextMeasurer(): void {
  if (installed || typeof document === 'undefined') return
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  installed = true
  const referenceSize = 100
  ctx.font = `${referenceSize}px ${FONT_FAMILY}`
  setTextMeasurer((text: string) => {
    if (!text) return 0
    return ctx.measureText(text).width / referenceSize
  })
}
