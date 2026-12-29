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
})
