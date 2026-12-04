import { describe, expect, it } from 'vitest'
import { generateProjectSheets } from '@/lib/svg'
import { makeEntry, makeLabel, makePin, makeProject } from './fixtures'

describe('svg generation', () => {
  it('generates an A4 page with mm units', () => {
    const label = makeLabel({ id: 'l1', width: 12 })
    const project = makeProject({ labels: [makeEntry(label.id)] })
    const result = generateProjectSheets(project, [label])
    expect(result.pageCount).toBe(1)
    expect(result.instanceCount).toBe(1)
    expect(result.pages[0]).toContain('width="210mm" height="297mm"')
    expect(result.pages[0]).toContain('viewBox="0 0 210 297"')
    expect(result.pages[0]).toContain('data-entry-id="')
    expect(result.pages[0]).not.toContain('NaN')
    expect(result.pages[0]).not.toContain('Infinity')
  })

  it('escapes user text', () => {
    const label = makeLabel({
      id: 'l1',
      name: 'A & B <C>',
      pins: [makePin('&'), makePin('<')],
    })
    const project = makeProject({ labels: [makeEntry(label.id)] })
    const svg = generateProjectSheets(project, [label]).pages[0]
    expect(svg).toContain('&amp;')
    expect(svg).toContain('&lt;')
    expect(svg).not.toContain('<C>')
  })

  it('produces multiple pages and a ZIP-friendly list', () => {
    const big = makeLabel({
      id: 'big',
      width: 100,
      gridStep: 2.5,
      pins: Array.from({ length: 40 }, (_, index) => makePin(`P${index}`)),
    })
    const project = makeProject({ labels: [makeEntry(big.id, { count: 5 })] })
    const result = generateProjectSheets(project, [big])
    expect(result.pageCount).toBe(3)
    expect(result.pages).toHaveLength(3)
    expect(result.instanceCount).toBe(5)
  })
})
