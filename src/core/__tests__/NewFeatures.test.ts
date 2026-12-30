import { describe, expect, it } from 'vitest'
import { currencyService } from '../services/CurrencyService'
import { csvImportService } from '../services/CsvImportService'
import { savingsPlannerService } from '../services/SavingsPlannerService'
import { statsService } from '../services/StatsService'
import { widgetSnapshotService } from '../services/WidgetSnapshotService'
import type { SubscriptionEntry } from '../../types'

const REF_DATE = new Date(2026, 11, 29)

const BASE_ENTRIES: SubscriptionEntry[] = [
  {
    id: 'e-1',
    title: 'Netflix',
    amount: 219,
    currency: 'MXN',
    kind: 'subscription',
    iconType: 'brand',
    iconKey: 'netflix',
    color: '#E50914',
    cycle: 'monthly',
    startDate: '2026-12-12',
    reminderDaysBefore: 2,
    category: 'Streaming',
    notes: '',
    paidDates: [],
    active: true,
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:00:00.000Z',
  },
  {
    id: 'e-2',
    title: 'ChatGPT Plus',
    amount: 20,
    currency: 'USD',
    kind: 'subscription',
    iconType: 'brand',
    iconKey: 'openai',
    color: '#10A37F',
    cycle: 'monthly',
    startDate: '2026-12-15',
    reminderDaysBefore: 2,
    category: 'IA & Productividad',
    notes: '',
    paidDates: [],
    active: true,
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:00:00.000Z',
  },
]

describe('CurrencyService & StatsService FX', () => {
  it('converts USD and EUR into MXN using custom rates', () => {
    const rates = { USD: 1, MXN: 20, EUR: 0.8 }
    expect(currencyService.convert(10, 'USD', 'MXN', rates)).toBeCloseTo(200, 2)
    expect(currencyService.convert(8, 'EUR', 'MXN', rates)).toBeCloseTo(200, 2)
    expect(currencyService.convert(150, 'MXN', 'MXN', rates)).toBe(150)
  })

  it('converts foreign entries when computing StatsService snapshot', () => {
    const stats = statsService.compute(BASE_ENTRIES, REF_DATE, {
      baseCurrency: 'MXN',
      exchangeRates: { USD: 1, MXN: 20 },
    })
    expect(stats.convertedFromCount).toBe(1)
    expect(stats.monthlySubs).toBeCloseTo(619, 2) // 219 MXN + 20 * 20 MXN
  })
})

describe('CsvImportService', () => {
  it('parses bank statement CSV with Cargo/Abono and flags duplicates', () => {
    const csv = [
      'Fecha;Concepto;Cargo;Abono',
      '12/12/2026;Netflix;$219.00;',
      '28/12/2026;OXXO Reforma;85.50;',
      '15/12/2026;Nomina Quincenal;;12,500.00',
    ].join('\n')

    const result = csvImportService.parse(csv, BASE_ENTRIES, 'MXN', REF_DATE)
    expect(result.delimiter).toBe(';')
    expect(result.candidates).toHaveLength(3)
    expect(result.duplicateCount).toBe(1)
    expect(result.candidates[0].isDuplicate).toBe(true)
    expect(result.candidates[1].kind).toBe('expense')
    expect(result.candidates[1].amount).toBeCloseTo(85.5, 2)
    expect(result.candidates[2].kind).toBe('income')
    expect(result.candidates[2].amount).toBe(12500)
  })
})

describe('Savings goals, category budgets, and widget snapshot', () => {
  it('computes goal progress and suggested monthly deposit', () => {
    const progress = savingsPlannerService.computeGoalProgress(
      {
        id: 'g-1',
        name: 'Viaje',
        targetAmount: 12000,
        currentAmount: 6000,
        emoji: '✈️',
        color: '#0EA5E9',
        deadline: '2027-06-30',
      },
      REF_DATE
    )
    expect(progress.pct).toBe(50)
    expect(progress.remaining).toBe(6000)
    expect(progress.monthsLeft).toBe(6)
    expect(progress.suggestedMonthly).toBe(1000)
  })

  it('classifies category budget envelopes accurately', () => {
    const rows = savingsPlannerService.computeCategoryBudgets(
      { 'Comida & Súper': 4200, Transporte: 1700, Streaming: 219 },
      { 'Comida & Súper': 4000, Transporte: 2000, Streaming: 500 }
    )
    expect(rows.find((r) => r.category === 'Comida & Súper')?.status).toBe('over')
    expect(rows.find((r) => r.category === 'Transporte')?.status).toBe('warning')
    expect(rows.find((r) => r.category === 'Streaming')?.status).toBe('ok')
  })

  it('builds a clean local widget snapshot with FX conversion', () => {
    const snap = widgetSnapshotService.build(
      BASE_ENTRIES,
      { currency: 'MXN', exchangeRates: { USD: 1, MXN: 20 }, savingsGoals: [] },
      new Date(2026, 11, 10)
    )
    expect(snap.monthTotal).toBeCloseTo(619, 2)
    expect(snap.nextDueTitle).toBe('Netflix')
    expect(snap.nextDueDate).toBe('2026-12-12')
  })
})
