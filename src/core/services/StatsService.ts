import type { SubscriptionEntry } from '../../types'
import { APP_CONFIG } from '../config/app.config'
import { RecurrenceEngine, recurrenceEngine } from '../domain/RecurrenceEngine'
import { SubscriptionModel } from '../domain/SubscriptionModel'

export interface StatsSnapshot {
  monthlySubs: number
  monthlyExpenses: number
  monthlyTotal: number
  annualTotal: number
  subsSharePct: number
  categories: Array<{ name: string; value: number; pct: number }>
  next6Months: Array<{ label: string; total: number; isCurrent: boolean }>
  maxMonthTotal: number
  topEntries: Array<{ entry: SubscriptionEntry; monthly: number }>
}

/**
 * Servicio POO de métricas y proyección financiera (calculado 100% en RAM tras descifrar).
 */
export class StatsService {
  constructor(private readonly calendar: RecurrenceEngine = recurrenceEngine) {}

  public compute(entries: SubscriptionEntry[], referenceDate = new Date()): StatsSnapshot {
    const models = entries.filter((e) => e.active).map((e) => new SubscriptionModel(e))
    const monthlySubs = models
      .filter((m) => m.kind === 'subscription')
      .reduce((s, m) => s + m.monthlyEquivalent(), 0)
    const monthlyExpenses = models
      .filter((m) => m.kind === 'expense')
      .reduce((s, m) => s + m.monthlyEquivalent(), 0)
    const monthlyTotal = monthlySubs + monthlyExpenses

    const catMap = new Map<string, number>()
    for (const m of models) {
      const eq = m.monthlyEquivalent()
      if (eq > 0) catMap.set(m.category, (catMap.get(m.category) ?? 0) + eq)
    }

    const categories = Array.from(catMap.entries())
      .map(([name, value]) => ({
        name,
        value,
        pct: monthlyTotal > 0 ? (value / monthlyTotal) * 100 : 0,
      }))
      .sort((a, b) => b.value - a.value)

    const activeRaw = models.map((m) => m.toJSON())
    const next6Months = Array.from({ length: 6 }).map((_, idx) => {
      const d = new Date(referenceDate.getFullYear(), referenceDate.getMonth() + idx, 1)
      const total = this.calendar
        .getMonthOccurrences(activeRaw, d.getFullYear(), d.getMonth())
        .reduce((sum, o) => sum + o.entry.amount, 0)
      return {
        label: APP_CONFIG.monthsShortEs[d.getMonth()],
        total,
        isCurrent: idx === 0,
      }
    })

    const topEntries = models
      .map((m) => ({ entry: m.toJSON(), monthly: m.monthlyEquivalent() }))
      .sort((a, b) => b.monthly - a.monthly)
      .slice(0, 5)

    return {
      monthlySubs,
      monthlyExpenses,
      monthlyTotal,
      annualTotal: monthlyTotal * 12,
      subsSharePct: monthlyTotal > 0 ? (monthlySubs / monthlyTotal) * 100 : 50,
      categories,
      next6Months,
      maxMonthTotal: Math.max(...next6Months.map((m) => m.total), 1),
      topEntries,
    }
  }
}

export const statsService = new StatsService()
