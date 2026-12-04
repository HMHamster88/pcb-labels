import { describe, expect, it } from 'vitest'
import { packProject } from '@/lib/packing'
import { makeEntry, makeLabel, makePin, makeProject } from './fixtures'

describe('packing', () => {
  it('returns one empty page for an empty project', () => {
    const pages = packProject(makeProject(), new Map())
    expect(pages).toHaveLength(1)
    expect(pages[0].placements).toHaveLength(0)
  })

  it('packs labels in project order and uses per-label heights', () => {
    const first = makeLabel({ id: 'a', width: 12, gridStep: 2.54, pins: [makePin('A'), makePin('B'), makePin('C'), makePin('D')] })
    const second = makeLabel({ id: 'b', width: 9, gridStep: 2, pins: [makePin('E'), makePin('F'), makePin('G'), makePin('H')] })
    const project = makeProject({
      labels: [makeEntry(first.id), makeEntry(second.id)],
    })
    const pages = packProject(project, new Map([[first.id, first], [second.id, second]]))
    expect(pages).toHaveLength(1)
    expect(pages[0].placements).toHaveLength(2)
    expect(pages[0].placements[0].height).toBeCloseTo(10.16, 5)
    expect(pages[0].placements[1].height).toBeCloseTo(8, 5)
    expect(pages[0].placements[1].x).toBeGreaterThan(pages[0].placements[0].x)
  })

  it('uses the rotated bounding box for a 90° label', () => {
    const label = makeLabel({
      id: 'rot',
      width: 12,
      gridStep: 2.54,
      pins: [makePin('A'), makePin('B'), makePin('C'), makePin('D')],
    })
    const project = makeProject({
      labels: [makeEntry(label.id, { rotation: 90 })],
    })
    const pages = packProject(project, new Map([[label.id, label]]))
    const placement = pages[0].placements[0]
    expect(placement.rotation).toBe(90)
    expect(placement.width).toBeCloseTo(10.16, 5)
    expect(placement.height).toBeCloseTo(12, 5)
  })

  it('places labels edge to edge when the gap is zero', () => {
    const label = makeLabel({ id: 'tight', width: 12, gridStep: 2.54 })
    const project = makeProject({
      page: { size: 'A4', margin: 10, gap: 0 },
      labels: [makeEntry(label.id, { count: 2 })],
    })
    const pages = packProject(project, new Map([[label.id, label]]))
    expect(pages[0].placements[1].x).toBeCloseTo(
      pages[0].placements[0].x + label.width,
      5,
    )
  })

  it('wraps rows and pages when labels do not fit', () => {
    const big = makeLabel({
      id: 'big',
      width: 100,
      gridStep: 2.5,
      pins: Array.from({ length: 40 }, (_, index) => makePin(`P${index}`)),
    })
    const project = makeProject({
      labels: [makeEntry(big.id, { count: 5 })],
    })
    const pages = packProject(project, new Map([[big.id, big]]))
    expect(pages).toHaveLength(3)
    expect(pages[0].placements).toHaveLength(2)
    expect(pages[1].placements).toHaveLength(2)
    expect(pages[2].placements).toHaveLength(1)
  })
})
