import { describe, expect, it } from 'vitest'
import { parsePinText } from '@/lib/pin-text'

describe('pin text parser', () => {
  it('parses one pin per line for a single-column label', () => {
    const result = parsePinText(' VIN \n\nGND\nRST\r\n', 1)
    expect(result.errors).toHaveLength(0)
    expect(result.rows).toEqual([
      { left: 'VIN', right: '' },
      { left: 'GND', right: '' },
      { left: 'RST', right: '' },
    ])
    expect(result.pinCount).toBe(3)
  })

  it('parses rows with left and right pins for a two-column label', () => {
    const result = parsePinText('VIN,TX1\nGND, RX0\nRST,\n,5V', 2)
    expect(result.errors).toHaveLength(0)
    expect(result.rows).toEqual([
      { left: 'VIN', right: 'TX1' },
      { left: 'GND', right: 'RX0' },
      { left: 'RST', right: '' },
      { left: '', right: '5V' },
    ])
    expect(result.pinCount).toBe(6)
  })

  it('supports semicolon and tab separators', () => {
    const result = parsePinText('A;B\nC\tD', 2)
    expect(result.rows).toEqual([
      { left: 'A', right: 'B' },
      { left: 'C', right: 'D' },
    ])
  })

  it('reports rows with more than two values', () => {
    const result = parsePinText('A,B,C', 2)
    expect(result.rows).toHaveLength(0)
    expect(result.errors[0].key).toBe('pinText.errorTooManyColumns')
  })

  it('reports pin text that is too long', () => {
    const result = parsePinText('123456789012345678901', 1)
    expect(result.rows).toHaveLength(0)
    expect(result.errors[0].key).toBe('pinText.errorLineTooLong')
  })
})
