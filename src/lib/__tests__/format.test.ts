import { describe, expect, it } from 'vitest'
import { parseDecimalInput, sumLifestyleBudget, toLocalDateStr } from '../format'

describe('format helpers', () => {
  it('parses decimal input with commas, whitespace, and currency artifacts', () => {
    expect(parseDecimalInput('1,250.5')).toBe(1250.5)
    expect(parseDecimalInput('1.250,50')).toBe(1250.5)
    expect(parseDecimalInput('380')).toBe(380)
    expect(parseDecimalInput('  450,75  ')).toBe(450.75)
    expect(parseDecimalInput('')).toBeNull()
    expect(parseDecimalInput('abc')).toBeNull()
  })

  it('sums lifestyle budget clamping negative inputs to zero', () => {
    expect(sumLifestyleBudget(undefined)).toBe(0)
    expect(
      sumLifestyleBudget({
        profile: 'custom',
        groceries: 3000,
        transport: -200,
        social: 1500,
        treats: 500,
      })
    ).toBe(5000)
  })

  it('formats local dates cleanly as YYYY-MM-DD', () => {
    expect(toLocalDateStr(new Date(2026, 11, 29))).toBe('2026-12-29')
    expect(toLocalDateStr(new Date(2026, 0, 5))).toBe('2026-01-05')
  })
})
