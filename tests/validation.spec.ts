import { describe, expect, it } from 'vitest'
import { validateLabelInput, validateProjectInput } from '@/lib/validation'
import { makeLabel, makePin, makeProject } from './fixtures'

const input = (overrides = {}) => ({
  name: 'Test',
  columns: 1 as const,
  width: 12,
  gridStep: 2.54,
  textOrientation: 'horizontal' as const,
  verticalTextDirection: 'up' as const,
  nameSide: 'right' as const,
  showName: true,
  pins: [makePin('A')],
  ...overrides,
})

describe('validation', () => {
  it('accepts a valid label', () => {
    expect(validateLabelInput(input(), [])).toHaveLength(0)
  })

  it('requires a unique name', () => {
    const existing = makeLabel({ name: 'Test' })
    const issues = validateLabelInput(input(), [existing])
    expect(issues.some((issue) => issue.key === 'validation.nameUnique')).toBe(true)
  })

  it('checks width, grid step and pins', () => {
    const issues = validateLabelInput(input({ width: 1, gridStep: 20, pins: [] }), [])
    const keys = issues.map((issue) => issue.key)
    expect(keys).toContain('validation.widthRange')
    expect(keys).toContain('validation.gridStepRange')
    expect(keys).toContain('validation.pinsRequired')
  })

  it('validates project name and page settings', () => {
    const project = makeProject({ name: '', page: { size: 'A4', margin: 99, gap: -1 } })
    const keys = validateProjectInput(project).map((issue) => issue.key)
    expect(keys).toContain('validation.projectNameRequired')
    expect(keys).toContain('validation.marginRange')
    expect(keys).toContain('validation.gapRange')
  })
})
