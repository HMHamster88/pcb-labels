import { describe, expect, it } from 'vitest'
import { layoutLabel, renderLabelPreviewSvg, splitPins } from '@/lib/geometry'
import { makeLabel, makePin } from './fixtures'

describe('geometry', () => {
  it('splits pins into two columns and computes height from the label grid step', () => {
    const pins = Array.from({ length: 30 }, (_, index) => makePin(`P${index + 1}`))
    const label = makeLabel({ columns: 2, gridStep: 2.54, pins })
    const split = splitPins(pins, 2)
    expect(split.left).toHaveLength(15)
    expect(split.right).toHaveLength(15)
    const layout = layoutLabel(label)
    expect(layout.height).toBeCloseTo(38.1, 5)
    expect(layout.width).toBe(12)
  })

  it('uses the per-label grid step for height', () => {
    const pins = Array.from({ length: 20 }, (_, index) => makePin(`P${index + 1}`))
    const label = makeLabel({ columns: 1, gridStep: 2, pins })
    expect(layoutLabel(label).height).toBeCloseTo(40, 5)
  })

  it('mirrors columns without changing row order', () => {
    const label = makeLabel({
      columns: 2,
      pins: [makePin('LEFT'), makePin('RIGHT')],
    })
    const normal = layoutLabel(label).inner
    const mirrored = layoutLabel(label, true, false).inner
    expect(normal.indexOf('>LEFT</text>')).toBeLessThan(normal.indexOf('>RIGHT</text>'))
    expect(mirrored.indexOf('>RIGHT</text>')).toBeLessThan(mirrored.indexOf('>LEFT</text>'))
  })

  it('reverses pin order for a vertically mirrored one-column label', () => {
    const label = makeLabel({
      columns: 1,
      showName: false,
      pins: [makePin('A'), makePin('B'), makePin('C'), makePin('D')],
    })
    const texts = (svg: string) =>
      [...svg.matchAll(/>([^<]+)<\/text>/g)].map((match) => match[1])
    expect(texts(layoutLabel(label).inner)).toEqual(['A', 'B', 'C', 'D'])
    expect(texts(layoutLabel(label, false, true).inner)).toEqual(['D', 'C', 'B', 'A'])
  })

  it('moves title left and aligns pins right for a horizontally mirrored one-column label', () => {
    const label = makeLabel({
      columns: 1,
      width: 9,
      showName: true,
      pins: [makePin('A'), makePin('B')],
    })
    const normal = layoutLabel(label).inner
    const mirrored = layoutLabel(label, true, false).inner
    expect(normal).toContain('translate(7.9')
    expect(normal).toContain('x="0.5"')
    expect(mirrored).toContain('translate(1.1')
    expect(mirrored).toContain('x="8.5"')
    expect(mirrored).toContain('text-anchor="end"')
  })

  it('reverses rows while preserving left/right pairs for two columns', () => {
    const label = makeLabel({
      columns: 2,
      showName: false,
      pins: [makePin('A'), makePin('B'), makePin('C'), makePin('D'), makePin('E')],
    })
    const texts = (svg: string) =>
      [...svg.matchAll(/>([^<]+)<\/text>/g)].map((match) => match[1])
    expect(texts(layoutLabel(label, false, true).inner)).toEqual([
      'C',
      'B',
      'E',
      'A',
      'D',
    ])
  })

  it('auto-sizes each pin and rotates only vertical text', () => {
    const label = makeLabel({
      columns: 1,
      width: 9,
      textOrientation: 'vertical',
      pins: [makePin('5V'), makePin('TX'), makePin('RX'), makePin('GND')],
    })
    const layout = layoutLabel(label)
    expect(layout.height).toBeCloseTo(10.16, 5)
    expect(layout.minPinFontSize).toBeLessThan(1.5)
    expect(layout.inner).toContain('rotate(-90)')
    expect(layout.inner).toContain('width="9" height="10.16"')
  })

  it('supports both vertical text directions', () => {
    const label = makeLabel({ textOrientation: 'vertical', verticalTextDirection: 'down' })
    expect(layoutLabel(label).inner).toContain('rotate(90)')
    const up = makeLabel({ textOrientation: 'vertical', verticalTextDirection: 'up' })
    expect(layoutLabel(up).inner).toContain('rotate(-90)')
  })

  it('renders a standalone preview with the label grid', () => {
    const svg = renderLabelPreviewSvg(makeLabel({ width: 9, gridStep: 2, pins: [makePin('A')] }))
    expect(svg).toContain('<svg')
    expect(svg).toContain('width="13mm"')
    expect(svg).toContain('stroke="#b9d4ff"')
  })
})
