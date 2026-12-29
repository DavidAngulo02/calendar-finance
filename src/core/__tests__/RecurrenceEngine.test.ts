import { describe, expect, it } from 'vitest'
import { RecurrenceEngine } from '../domain/RecurrenceEngine'
import type { SubscriptionEntry } from '../../types'

function makeEntry(overrides: Partial<SubscriptionEntry> = {}): SubscriptionEntry {
  const now = '2026-01-01T00:00:00.000Z'
  return {
    id: 'e1',
    title: 'Nómina',
    amount: 6500,
    currency: 'MXN',
    kind: 'income',
    iconType: 'emoji',
    iconKey: '💼',
    color: '#10B981',
    cycle: 'biweekly',
    startDate: '2026-01-15',
    reminderDaysBefore: 0,
    category: 'Salario',
    notes: '',
    paidDates: [],
    active: true,
    createdAt: now,
    updatedAt: now,
    ...overrides,
  }
}

describe('RecurrenceEngine', () => {
  const engine = new RecurrenceEngine()

  it('calculates biweekly occurrences on 15 and end of month including day 31 and Feb 28', () => {
    const entry = makeEntry({ cycle: 'biweekly', startDate: '2026-01-15' })

    const jan = engine.getEntryOccurrencesInMonth(entry, 2026, 0)
    expect(jan.map((o) => o.dateStr)).toEqual(['2026-01-15', '2026-01-31'])

    const feb = engine.getEntryOccurrencesInMonth(entry, 2026, 1)
    expect(feb.map((o) => o.dateStr)).toEqual(['2026-02-15', '2026-02-28'])

    const apr = engine.getEntryOccurrencesInMonth(entry, 2026, 3)
    expect(apr.map((o) => o.dateStr)).toEqual(['2026-04-15', '2026-04-30'])
  })

  it('clamps monthly day 31 to shorter months without skipping', () => {
    const entry = makeEntry({ kind: 'expense', cycle: 'monthly', startDate: '2026-01-31' })

    const feb = engine.getEntryOccurrencesInMonth(entry, 2026, 1)
    expect(feb.map((o) => o.dateStr)).toEqual(['2026-02-28'])

    const mar = engine.getEntryOccurrencesInMonth(entry, 2026, 2)
    expect(mar.map((o) => o.dateStr)).toEqual(['2026-03-31'])
  })

  it('handles one-time entries strictly in their anchor month and respects paidDates', () => {
    const entry = makeEntry({
      kind: 'expense',
      title: 'Tienda',
      amount: 380,
      cycle: 'once',
      startDate: '2026-12-24',
      paidDates: ['2026-12-24'],
    })

    const dec = engine.getEntryOccurrencesInMonth(entry, 2026, 11)
    expect(dec).toHaveLength(1)
    expect(dec[0].isPaid).toBe(true)

    const janNext = engine.getEntryOccurrencesInMonth(entry, 2027, 0)
    expect(janNext).toHaveLength(0)
  })

  it('prefers per-date real amount override from paymentHistory over base amount', () => {
    const entry = makeEntry({
      amount: 6500,
      paymentHistory: { '2026-12-31': 6933.33 },
    })
    const dec = engine.getEntryOccurrencesInMonth(entry, 2026, 11)
    expect(engine.getOccurrenceAmount(dec[0])).toBe(6500)
    expect(engine.getOccurrenceAmount(dec[1])).toBe(6933.33)
  })

  it('ignores inactive entries', () => {
    const entry = makeEntry({ active: false })
    expect(engine.getEntryOccurrencesInMonth(entry, 2026, 11)).toEqual([])
  })
})
