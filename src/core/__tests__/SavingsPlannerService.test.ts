import { describe, expect, it } from 'vitest'
import { RecurrenceEngine } from '../domain/RecurrenceEngine'
import { SavingsPlannerService } from '../services/SavingsPlannerService'
import type { SubscriptionEntry } from '../../types'

function makeIncome(startDate = '2026-01-15', amount = 6500): SubscriptionEntry {
  const now = '2026-01-01T00:00:00.000Z'
  return {
    id: 'inc1',
    title: 'Salario',
    amount,
    currency: 'MXN',
    kind: 'income',
    iconType: 'emoji',
    iconKey: '💼',
    color: '#10B981',
    cycle: 'biweekly',
    startDate,
    reminderDaysBefore: 0,
    category: 'Salario',
    notes: '',
    paidDates: [],
    active: true,
    createdAt: now,
    updatedAt: now,
  }
}

describe('SavingsPlannerService', () => {
  const planner = new SavingsPlannerService()
  const recurrence = new RecurrenceEngine()

  it('returns not_started when viewing a month strictly before savingsStartDate', () => {
    const occs = recurrence.getMonthOccurrences([makeIncome()], 2026, 10)
    const status = planner.computeMonthSavingsGoal(4000, '2026-12-31', 2026, 10, occs)
    expect(status.status).toBe('not_started')
    expect(status.effectiveGoal).toBe(0)
  })

  it('prorates partial month savings goal by remaining income occurrences (day 31 start -> 1/2)', () => {
    const occs = recurrence.getMonthOccurrences([makeIncome()], 2026, 11) // Dec 15 & Dec 31
    const status = planner.computeMonthSavingsGoal(4000, '2026-12-31', 2026, 11, occs)
    expect(status.status).toBe('partial')
    expect(status.includedCount).toBe(1)
    expect(status.totalCount).toBe(2)
    expect(status.effectiveGoal).toBe(2000)
  })

  it('returns full active goal in months after savingsStartDate', () => {
    const occs = recurrence.getMonthOccurrences([makeIncome()], 2027, 0)
    const status = planner.computeMonthSavingsGoal(4000, '2026-12-31', 2027, 0, occs)
    expect(status.status).toBe('active')
    expect(status.effectiveGoal).toBe(4000)
  })

  it('computes safe monthly savings after fixed outflows and lifestyle budget', () => {
    const plan = planner.compute([], 13000, 2574, {
      profile: 'custom',
      groceries: 3250,
      transport: 1000,
      social: 1800,
      treats: 1000,
    })
    expect(plan.lifestyleTotal).toBe(7050)
    expect(plan.safeMonthlySavings).toBe(3376)
    expect(plan.status).toBe('healthy')
  })

  it('flags over status when fixed + lifestyle exceed monthly income', () => {
    const plan = planner.compute([], 5000, 3000, {
      profile: 'custom',
      groceries: 2000,
      transport: 500,
      social: 500,
      treats: 200,
    })
    expect(plan.safeMonthlySavings).toBe(-1200)
    expect(plan.status).toBe('over')
  })
})
