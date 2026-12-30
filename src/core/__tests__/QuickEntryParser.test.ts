import { describe, expect, it } from 'vitest'
import { quickEntryParser } from '../services/QuickEntryParser'
import { statsService } from '../services/StatsService'
import { moneyAdvisorService } from '../services/MoneyAdvisorService'
import type { SubscriptionEntry } from '../../types'

const REF_DATE = new Date(2026, 11, 29) // 2026-12-29

describe('QuickEntryParser', () => {
  it('parses past one-time grocery expense with "ayer" and marks it paid', () => {
    const res = quickEntryParser.parse('ayer gasté 380 en tienda pago único', REF_DATE, 'MXN')
    expect(res.title).toBe('Tienda')
    expect(res.kind).toBe('expense')
    expect(res.amount).toBe(380)
    expect(res.cycle).toBe('once')
    expect(res.startDate).toBe('2026-12-28')
    expect(res.markAsPaid).toBe(true)
    expect(res.category).toBe('Comida & Súper')
    expect(res.iconKey).toBe('🛒')

    const gas = quickEntryParser.parse('hoy compré gasolina $450', REF_DATE, 'MXN')
    expect(gas.title).toBe('Gasolina')
    expect(gas.amount).toBe(450)

    const tacos = quickEntryParser.parse('pagué $180 de tacos, ayer', REF_DATE, 'MXN')
    expect(tacos.title).toBe('Tacos')
    expect(tacos.markAsPaid).toBe(true)
  })

  it('parses income directed straight to savings on day 31', () => {
    const res = quickEntryParser.parse('el 31 me cayó bono de 2,500 directo al ahorro', REF_DATE, 'MXN')
    expect(res.title).toBe('Bono')
    expect(res.kind).toBe('income')
    expect(res.amount).toBe(2500)
    expect(res.startDate).toBe('2026-12-31')
    expect(res.addToSavings).toBe(true)
    expect(res.category).toBe('Bono')
  })

  it('recognizes Mexico & global brands without mistaking day-of-month for amount', () => {
    const res = quickEntryParser.parse('Netflix $219 mensual el 12', REF_DATE, 'MXN')
    expect(res.kind).toBe('subscription')
    expect(res.iconType).toBe('brand')
    expect(res.iconKey).toBe('netflix')
    expect(res.amount).toBe(219)
    expect(res.cycle).toBe('monthly')
    expect(res.startDate).toBe('2026-12-12')
  })

  it('recognizes Mexican utility services and k/mil shorthand amounts', () => {
    const res = quickEntryParser.parse('CFE 1.2k cada mes el día 15', REF_DATE, 'MXN')
    expect(res.iconType).toBe('brand')
    expect(res.iconKey).toBe('cfe')
    expect(res.amount).toBe(1200)
    expect(res.cycle).toBe('monthly')
    expect(res.startDate).toBe('2026-12-15')
  })

  it('builds a coherent local monthly report and balance advice offline', () => {
    const sample: SubscriptionEntry[] = [
      {
        id: 'inc-1',
        title: 'Nómina',
        amount: 20000,
        currency: 'MXN',
        kind: 'income',
        iconType: 'emoji',
        iconKey: '💼',
        color: '#10B981',
        cycle: 'monthly',
        startDate: '2026-12-01',
        reminderDaysBefore: 0,
        category: 'Salario',
        notes: '',
        paidDates: ['2026-12-01'],
        active: true,
        createdAt: '2026-12-01T00:00:00.000Z',
        updatedAt: '2026-12-01T00:00:00.000Z',
      },
      {
        id: 'exp-1',
        title: 'Renta',
        amount: 7000,
        currency: 'MXN',
        kind: 'expense',
        iconType: 'emoji',
        iconKey: '🏠',
        color: '#6366F1',
        cycle: 'monthly',
        startDate: '2026-12-05',
        reminderDaysBefore: 2,
        category: 'Hogar & Servicios',
        notes: '',
        paidDates: [],
        active: true,
        createdAt: '2026-12-01T00:00:00.000Z',
        updatedAt: '2026-12-01T00:00:00.000Z',
      },
    ]
    const stats = statsService.compute(sample, REF_DATE)
    const fmt = (n: number, c: 'MXN' | 'USD' | 'EUR' | 'COP' | 'ARS' | 'CLP' | 'PEN' | 'GBP') =>
      `$${n.toFixed(2)} ${c}`
    const report = quickEntryParser.buildLocalMonthlyReport(stats, undefined, 'MXN', 4000, fmt)
    expect(report.bullets.length).toBeGreaterThanOrEqual(2)
    expect(report.headline).toContain('equilibrado')

    const advice = moneyAdvisorService.compute(10000, 3000, undefined, 2000)
    const tip = quickEntryParser.buildLocalBalanceTip(advice, 'MXN', fmt)
    expect(tip).toContain('7000.00 MXN')
  })
})
