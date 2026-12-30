import { describe, expect, it } from 'vitest'
import { MoneyAdvisorService } from '../services/MoneyAdvisorService'

describe('MoneyAdvisorService', () => {
  const advisor = new MoneyAdvisorService()

  it('detects shortfall cleanly without generating invalid allocation slices', () => {
    const res = advisor.compute(1000, 1450)
    expect(res.isShort).toBe(true)
    expect(res.shortBy).toBe(450)
    expect(res.strategies).toHaveLength(0)
  })

  it('handles exact zero remainder', () => {
    const res = advisor.compute(2500, 2500)
    expect(res.isShort).toBe(false)
    expect(res.remaining).toBe(0)
    expect(res.strategies).toHaveLength(0)
  })

  it('computes 3 base strategies and 1 personalized lifestyle strategy when lifestyleBudget exists', () => {
    const res = advisor.compute(
      12000,
      2000,
      { profile: 'balanced', groceries: 3000, transport: 1000, social: 1500, treats: 500 },
      3000
    )
    expect(res.remaining).toBe(10000)
    expect(res.strategies).toHaveLength(4)
    expect(res.strategies[0].id).toBe('lifestyle')
    expect(res.strategies[0].savingsAmount).toBe(4000)

    const balanced = res.strategies.find((s) => s.id === 'balanced')!
    expect(balanced.savingsAmount).toBe(3000)
    expect(balanced.slices.reduce((acc, s) => acc + s.amount, 0)).toBe(10000)
  })

  it('keeps slice sums exact to the cent for base strategies on repeating decimal amounts', () => {
    for (const remaining of [10.03, 1.03, 0.01, 0.02, 0.03, 100.01]) {
      const res = advisor.compute(remaining, 0)
      for (const strategy of res.strategies) {
        const sum = Math.round(strategy.slices.reduce((acc, s) => acc + s.amount, 0) * 100) / 100
        expect(sum).toBe(remaining)
        for (const slice of strategy.slices) {
          expect(slice.amount).toBeGreaterThanOrEqual(0)
        }
      }
    }
  })

  it('keeps lifestyle strategy slices exact and percentages summing to 100%', () => {
    // coversLifestyle = false with odd cent split (50.01 + 50.01 would drift to 100.02)
    const tight = advisor.compute(100.01, 0, {
      profile: 'custom',
      groceries: 100,
      transport: 0,
      social: 100,
      treats: 0,
    })
    const tightLifestyle = tight.strategies.find((s) => s.id === 'lifestyle')!
    expect(Math.round(tightLifestyle.slices.reduce((acc, s) => acc + s.amount, 0) * 100) / 100).toBe(100.01)
    expect(tightLifestyle.slices.reduce((acc, s) => acc + s.pct, 0)).toBe(100)

    // coversLifestyle = true with small savings remainder (496 + 496 + 8 = 1000 -> pct 50 + 49 + 1)
    const smallSave = advisor.compute(1000, 0, {
      profile: 'custom',
      groceries: 496,
      transport: 0,
      social: 496,
      treats: 0,
    })
    const smallSaveLifestyle = smallSave.strategies.find((s) => s.id === 'lifestyle')!
    expect(smallSaveLifestyle.savingsAmount).toBe(8)
    expect(smallSaveLifestyle.slices.reduce((acc, s) => acc + s.pct, 0)).toBe(100)
    expect(smallSaveLifestyle.slices.find((s) => s.label === 'Ahorro libre')?.pct).toBe(1)
    expect(Math.round(smallSaveLifestyle.slices.reduce((acc, s) => acc + s.amount, 0) * 100) / 100).toBe(1000)
  })
})
