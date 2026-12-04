import { MAX_PIN_TEXT } from './constants'

export interface ParsedPinRow {
  left: string
  right: string
}

export interface PinTextError {
  line: number
  key: string
  params?: Record<string, string | number>
}

export interface PinTextParseResult {
  rows: ParsedPinRow[]
  errors: PinTextError[]
  pinCount: number
}

export function parsePinText(text: string, columns: 1 | 2): PinTextParseResult {
  const normalized = text
    .replace(/^\uFEFF/, '')
    .replace(/\r\n?/g, '\n')
  const rows: ParsedPinRow[] = []
  const errors: PinTextError[] = []
  let pinCount = 0

  normalized.split('\n').forEach((rawLine, index) => {
    const line = rawLine.trim()
    if (!line) return
    const lineNumber = index + 1

    if (columns === 1) {
      if (line.length > MAX_PIN_TEXT) {
        errors.push({
          line: lineNumber,
          key: 'pinText.errorLineTooLong',
          params: { max: MAX_PIN_TEXT },
        })
        return
      }
      rows.push({ left: line, right: '' })
      pinCount += 1
      return
    }

    const parts = line.split(/[,\t;]/).map((part) => part.trim())
    if (parts.length > 2) {
      errors.push({
        line: lineNumber,
        key: 'pinText.errorTooManyColumns',
      })
      return
    }

    const left = parts[0] ?? ''
    const right = parts[1] ?? ''
    if (!left && !right) return
    if (left.length > MAX_PIN_TEXT || right.length > MAX_PIN_TEXT) {
      errors.push({
        line: lineNumber,
        key: 'pinText.errorLineTooLong',
        params: { max: MAX_PIN_TEXT },
      })
      return
    }

    rows.push({ left, right })
    if (left) pinCount += 1
    if (right) pinCount += 1
  })

  return { rows, errors, pinCount }
}
