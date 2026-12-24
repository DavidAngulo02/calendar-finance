import type { SubscriptionEntry } from '../../types'
import { APP_CONFIG } from '../config/app.config'
import { RecurrenceEngine, recurrenceEngine } from '../domain/RecurrenceEngine'
import { SubscriptionModel } from '../domain/SubscriptionModel'

export interface MonthFlowPoint {
  label: string
  income: number
  outflows: number
  net: number
  /** Compatibilidad / alias con total de egresos */
  total: number
  isCurrent: boolean
}

export interface CumulativePoint {
  label: string
  net: number
  cumulative: number
  isCurrent: boolean
}

export interface StatsSnapshot {
  hasIncome: boolean
  monthlySubs: number
  monthlyExpenses: number
  monthlyTotal: number // Egresos mensuales (suscripciones + gastos)
  annualTotal: number // Egresos anuales proyectados
  monthlyIncome: number // Ingresos mensuales equivalentes
  annualIncome: number // Ingresos anuales proyectados
  monthlyBalance: number // Ingresos - Egresos (mensual)
  annualBalance: number // Proyección de ganancia/ahorro neto anual
  savingsRatePct: number // % de ingreso que queda libre
  subsSharePct: number // % de suscripciones dentro de los egresos
  categories: Array<{ name: string; value: number; pct: number }>
  incomeCategories: Array<{ name: string; value: number; pct: number }>
  next6Months: MonthFlowPoint[]
  next12MonthsCumulative: CumulativePoint[]
  projected12MonthNet: number
  maxMonthTotal: number
  topEntries: Array<{ entry: SubscriptionEntry; monthly: number }>
  topIncomes: Array<{ entry: SubscriptionEntry; monthly: number }>
}

/**
 * Servicio POO de métricas y proyección financiera (calculado 100% en RAM tras descifrar).
 * Separa ingresos de egresos (suscripciones + gastos) para calcular balance neto y proyección anual.
 */
export class StatsService {
  constructor(private readonly calendar: RecurrenceEngine = recurrenceEngine) {}

  public compute(entries: SubscriptionEntry[], referenceDate = new Date()): StatsSnapshot {
    const models = entries.filter((e) => e.active).map((e) => new SubscriptionModel(e))
    const outflowModels = models.filter((m) => m.kind !== 'income')
    const incomeModels = models.filter((m) => m.kind === 'income')

    const monthlySubs = models
      .filter((m) => m.kind === 'subscription')
      .reduce((s, m) => s + m.monthlyEquivalent(), 0)
    const monthlyExpenses = models
      .filter((m) => m.kind === 'expense')
      .reduce((s, m) => s + m.monthlyEquivalent(), 0)
    const monthlyTotal = monthlySubs + monthlyExpenses

    const monthlyIncome = incomeModels.reduce((s, m) => s + m.monthlyEquivalent(), 0)
    const monthlyBalance = monthlyIncome - monthlyTotal
    const savingsRatePct =
      monthlyIncome > 0 ? Math.max(-999, Math.min(100, (monthlyBalance / monthlyIncome) * 100)) : 0

    // Categorías de egresos
    const catMap = new Map<string, number>()
    for (const m of outflowModels) {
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

    // Categorías de ingresos
    const incCatMap = new Map<string, number>()
    for (const m of incomeModels) {
      const eq = m.monthlyEquivalent()
      if (eq > 0) incCatMap.set(m.category, (incCatMap.get(m.category) ?? 0) + eq)
    }
    const incomeCategories = Array.from(incCatMap.entries())
      .map(([name, value]) => ({
        name,
        value,
        pct: monthlyIncome > 0 ? (value / monthlyIncome) * 100 : 0,
      }))
      .sort((a, b) => b.value - a.value)

    // Flujo real proyectado para los próximos 12 meses (incluye pagos únicos y anuales en el mes que caen)
    const activeRaw = models.map((m) => m.toJSON())
    const next12Flow: MonthFlowPoint[] = Array.from({ length: 12 }).map((_, idx) => {
      const d = new Date(referenceDate.getFullYear(), referenceDate.getMonth() + idx, 1)
      const occs = this.calendar.getMonthOccurrences(activeRaw, d.getFullYear(), d.getMonth())
      let income = 0
      let outflows = 0
      for (const o of occs) {
        if (o.entry.kind === 'income') income += o.entry.amount
        else outflows += o.entry.amount
      }
      return {
        label: APP_CONFIG.monthsShortEs[d.getMonth()],
        income,
        outflows,
        net: income - outflows,
        total: outflows,
        isCurrent: idx === 0,
      }
    })

    const next6Months = next12Flow.slice(0, 6)
    let running = 0
    const next12MonthsCumulative: CumulativePoint[] = next12Flow.map((pt) => {
      running += pt.net
      return {
        label: pt.label,
        net: pt.net,
        cumulative: running,
        isCurrent: pt.isCurrent,
      }
    })

    const topEntries = outflowModels
      .map((m) => ({ entry: m.toJSON(), monthly: m.monthlyEquivalent() }))
      .filter((item) => item.monthly > 0)
      .sort((a, b) => b.monthly - a.monthly)
      .slice(0, 5)

    const topIncomes = incomeModels
      .map((m) => ({ entry: m.toJSON(), monthly: m.monthlyEquivalent() }))
      .filter((item) => item.monthly > 0)
      .sort((a, b) => b.monthly - a.monthly)
      .slice(0, 5)

    const hasIncome = incomeModels.length > 0 || next12Flow.some((m) => m.income > 0)
    const maxMonthTotal = Math.max(
      ...next6Months.flatMap((m) => [m.income, m.outflows]),
      1
    )

    return {
      hasIncome,
      monthlySubs,
      monthlyExpenses,
      monthlyTotal,
      annualTotal: monthlyTotal * 12,
      monthlyIncome,
      annualIncome: monthlyIncome * 12,
      monthlyBalance,
      annualBalance: monthlyBalance * 12,
      savingsRatePct,
      subsSharePct: monthlyTotal > 0 ? (monthlySubs / monthlyTotal) * 100 : 50,
      categories,
      incomeCategories,
      next6Months,
      next12MonthsCumulative,
      projected12MonthNet: running,
      maxMonthTotal,
      topEntries,
      topIncomes,
    }
  }
}

export const statsService = new StatsService()
