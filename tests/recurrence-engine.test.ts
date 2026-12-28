import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { RecurrenceEngine } from '../src/core/domain/RecurrenceEngine.ts'
import type { SubscriptionEntry } from '../src/types/index.ts'

function makeEntry(overrides: Partial<SubscriptionEntry> = {}): SubscriptionEntry {
  return {
    id: 'test-entry',
    title: 'Prueba',
    amount: 100,
    currency: 'MXN',
    kind: 'expense',
    iconType: 'emoji',
    iconKey: '💸',
    color: '#10B981',
    cycle: 'monthly',
    startDate: '2026-01-01',
    reminderDaysBefore: 2,
    category: 'General',
    notes: '',
    paidDates: [],
    paymentHistory: {},
    active: true,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  }
}

describe('RecurrenceEngine', () => {
  const engine = new RecurrenceEngine()

  it('weekly does not leak previous month dates across spring-forward DST', () => {
    const entry = makeEntry({ cycle: 'weekly', startDate: '2026-03-03' })
    const occs = engine.getEntryOccurrencesInMonth(entry, 2026, 3) // April 2026
    assert.deepEqual(
      occs.map((o) => o.dateStr),
      ['2026-04-07', '2026-04-14', '2026-04-21', '2026-04-28']
    )
  })

  it('fortnightly does not leak previous month dates across spring-forward DST', () => {
    const entry = makeEntry({ cycle: 'fortnightly', startDate: '2026-03-03' })
    const occs = engine.getEntryOccurrencesInMonth(entry, 2026, 3) // April 2026
    assert.deepEqual(
      occs.map((o) => o.dateStr),
      ['2026-04-14', '2026-04-28']
    )
  })

  it('weekly and fortnightly stay exact across fall-back DST', () => {
    const weekly = makeEntry({ cycle: 'weekly', startDate: '2026-10-18' })
    assert.deepEqual(
      engine.getEntryOccurrencesInMonth(weekly, 2026, 10).map((o) => o.dateStr), // November 2026
      ['2026-11-01', '2026-11-08', '2026-11-15', '2026-11-22', '2026-11-29']
    )

    const fortnightly = makeEntry({ cycle: 'fortnightly', startDate: '2026-10-18' })
    assert.deepEqual(
      engine.getEntryOccurrencesInMonth(fortnightly, 2026, 10).map((o) => o.dateStr),
      ['2026-11-01', '2026-11-15', '2026-11-29']
    )
  })

  it('getNextOccurrence includes today even when fromDate has a non-midnight time', () => {
    const entry = makeEntry({ cycle: 'monthly', startDate: '2026-12-28' })
    const afternoon = new Date(2026, 11, 28, 15, 30, 0)
    const next = engine.getNextOccurrence(entry, afternoon)
    assert.ok(next)
    assert.equal(next.dateStr, '2026-12-28')
  })

  it('getNextOccurrence skips already-paid occurrence and handles inactive entries', () => {
    const paid = makeEntry({
      cycle: 'monthly',
      startDate: '2026-12-28',
      paidDates: ['2026-12-28'],
    })
    const next = engine.getNextOccurrence(paid, new Date(2026, 11, 28, 15, 30, 0))
    assert.ok(next)
    assert.equal(next.dateStr, '2027-01-28')

    const inactive = makeEntry({ active: false, startDate: '2026-12-28' })
    assert.equal(engine.getNextOccurrence(inactive, new Date(2026, 11, 28)), null)
  })

  it('formatRelativeDate computes exact calendar-day labels across DST and hours', () => {
    const todayEvening = new Date(2026, 2, 7, 23, 55, 0) // Day before US spring-forward
    const tomorrowMorning = new Date(2026, 2, 8, 0, 5, 0)
    const yesterdayMorning = new Date(2026, 2, 6, 0, 5, 0)
    const inTwoDays = new Date(2026, 2, 9, 0, 5, 0)

    assert.equal(engine.formatRelativeDate(tomorrowMorning, todayEvening), 'Mañana · 8 mar')
    assert.equal(engine.formatRelativeDate(yesterdayMorning, todayEvening), 'Ayer · 6 mar')
    assert.match(engine.formatRelativeDate(inTwoDays, todayEvening), /^En 2 días · /)
    assert.equal(engine.formatRelativeDate(new Date(2026, 2, 7, 0, 0, 0), todayEvening), 'Hoy · 7 mar')
  })

  it('clamps monthly/yearly end-of-month dates and respects biweekly quincenas', () => {
    const monthly31 = makeEntry({ cycle: 'monthly', startDate: '2024-01-31' })
    assert.deepEqual(
      engine.getEntryOccurrencesInMonth(monthly31, 2024, 1).map((o) => o.dateStr), // Leap Feb 2024
      ['2024-02-29']
    )
    assert.deepEqual(
      engine.getEntryOccurrencesInMonth(monthly31, 2026, 1).map((o) => o.dateStr), // Non-leap Feb 2026
      ['2026-02-28']
    )

    const quincena15 = makeEntry({ cycle: 'biweekly', startDate: '2026-01-15' })
    assert.deepEqual(
      engine.getEntryOccurrencesInMonth(quincena15, 2026, 1).map((o) => o.dateStr),
      ['2026-02-15', '2026-02-28']
    )
    assert.deepEqual(
      engine.getEntryOccurrencesInMonth(quincena15, 2026, 2).map((o) => o.dateStr),
      ['2026-03-15', '2026-03-31']
    )
  })

  it('getOccurrenceAmount prefers positive finite paymentHistory override', () => {
    const entry = makeEntry({
      amount: 500,
      startDate: '2026-12-15',
      paymentHistory: {
        '2026-12-15': 625.5,
      },
    })
    const [occ] = engine.getEntryOccurrencesInMonth(entry, 2026, 11)
    assert.equal(engine.getOccurrenceAmount(occ), 625.5)

    const zeroOverride = makeEntry({
      amount: 500,
      startDate: '2026-12-15',
      paymentHistory: {
        '2026-12-15': 0,
      },
    })
    const [occZero] = engine.getEntryOccurrencesInMonth(zeroOverride, 2026, 11)
    assert.equal(engine.getOccurrenceAmount(occZero), 500)
  })
})
