import type { CurrencyCode, SubscriptionEntry } from '../../types'
import { APP_CONFIG } from '../config/app.config'
import { RecurrenceEngine, recurrenceEngine } from '../domain/RecurrenceEngine'
import { SubscriptionModel } from '../domain/SubscriptionModel'
import { currencyService } from './CurrencyService'

export interface StatsComputeOptions {
  baseCurrency?: CurrencyCode
  exchangeRates?: Partial<Record<CurrencyCode, number>>
}

export interface MonthFlowPoint {
  label: string
  income: number
  outflows: number
  net: number
  total: number
  isCurrent: boolean
}

export interface CumulativePoint {
  label: string
  net: number
  cumulative: number
  isCurrent: boolean
}

export interface DuplicateGroup {
  key: string
  label: string
  entries: SubscriptionEntry[]
}

export interface MonthComparison {
  currLabel: string
  prevLabel: string
  currIncome: number
  prevIncome: number
  currOutflows: number
  prevOutflows: number
  currNet: number
  prevNet: number
  outflowDelta: number
  outflowDeltaPct: number | null
  netDelta: number
}

export interface StatsSnapshot {
  hasIncome: boolean
  monthlySubs: number
  monthlyExpenses: number
  monthlyTotal: number // Egresos mensuales equivalentes (suscripciones + gastos)
  annualTotal: number // Egresos anuales proyectados
  monthlyIncome: number // Ingresos mensuales equivalentes
  annualIncome: number // Ingresos anuales proyectados
  monthlyBalance: number // Ingresos - Egresos (mensual)
  annualBalance: number // Proyección de ganancia/ahorro neto anual
  savingsRatePct: number // % de ingreso que queda libre
  subsSharePct: number // % de suscripciones dentro de los egresos
  categories: Array<{ name: string; value: number; pct: number }>
  currMonthCategorySpend: Record<string, number> // gasto real del mes actual por categoría
  incomeCategories: Array<{ name: string; value: number; pct: number }>
  next6Months: MonthFlowPoint[]
  next12MonthsCumulative: CumulativePoint[]
  projected12MonthNet: number
  maxMonthTotal: number
  topEntries: Array<{ entry: SubscriptionEntry; monthly: number }>
  topIncomes: Array<{ entry: SubscriptionEntry; monthly: number }>
  comparison: MonthComparison
  duplicates: DuplicateGroup[]
  convertedFromCount: number // cantidad de movimientos activos convertidos desde otra moneda
}

/**
 * Servicio POO de métricas, comparativas, detección de duplicados y proyección financiera
 * (calculado 100% en RAM tras descifrar, con soporte multimoneda opcional).
 */
export class StatsService {
  constructor(private readonly calendar: RecurrenceEngine = recurrenceEngine) {}

  public compute(
    entries: SubscriptionEntry[],
    referenceDate = new Date(),
    options?: StatsComputeOptions
  ): StatsSnapshot {
    const models = entries.filter((e) => e.active).map((e) => new SubscriptionModel(e))
    const outflowModels = models.filter((m) => m.kind !== 'income')
    const incomeModels = models.filter((m) => m.kind === 'income')

    const baseCurrency = options?.baseCurrency
    const fxRates = options?.exchangeRates
    const convertAmount = (amount: number, from: CurrencyCode) =>
      baseCurrency && from !== baseCurrency
        ? currencyService.convert(amount, from, baseCurrency, fxRates)
        : amount

    const convertedFromCount = baseCurrency
      ? models.filter((m) => m.toJSON().currency !== baseCurrency).length
      : 0

    const monthlyEq = (m: SubscriptionModel) =>
      convertAmount(m.monthlyEquivalent(), m.toJSON().currency)

    const monthlySubs = models
      .filter((m) => m.kind === 'subscription')
      .reduce((s, m) => s + monthlyEq(m), 0)
    const monthlyExpenses = models
      .filter((m) => m.kind === 'expense')
      .reduce((s, m) => s + monthlyEq(m), 0)
    const monthlyTotal = monthlySubs + monthlyExpenses

    const monthlyIncome = incomeModels.reduce((s, m) => s + monthlyEq(m), 0)
    const monthlyBalance = monthlyIncome - monthlyTotal
    const savingsRatePct =
      monthlyIncome > 0 ? Math.max(-999, Math.min(100, (monthlyBalance / monthlyIncome) * 100)) : 0

    // Categorías de egresos
    const catMap = new Map<string, number>()
    for (const m of outflowModels) {
      const eq = monthlyEq(m)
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
      const eq = monthlyEq(m)
      if (eq > 0) incCatMap.set(m.category, (incCatMap.get(m.category) ?? 0) + eq)
    }
    const incomeCategories = Array.from(incCatMap.entries())
      .map(([name, value]) => ({
        name,
        value,
        pct: monthlyIncome > 0 ? (value / monthlyIncome) * 100 : 0,
      }))
      .sort((a, b) => b.value - a.value)

    const activeRaw = models.map((m) => m.toJSON())

    // Helper para sumar un mes respetando montos históricos (paymentHistory) y conversión FX
    const sumMonth = (year: number, monthIndex: number) => {
      const occs = this.calendar.getMonthOccurrences(activeRaw, year, monthIndex)
      let income = 0
      let outflows = 0
      const byCategory: Record<string, number> = {}
      for (const o of occs) {
        const amt = convertAmount(this.calendar.getOccurrenceAmount(o), o.entry.currency)
        if (o.entry.kind === 'income') {
          income += amt
        } else {
          outflows += amt
          byCategory[o.entry.category] = (byCategory[o.entry.category] ?? 0) + amt
        }
      }
      return { income, outflows, net: income - outflows, byCategory }
    }

    // Comparativa Mes actual vs. Mes anterior
    const currYear = referenceDate.getFullYear()
    const currMonth = referenceDate.getMonth()
    const prevDate = new Date(currYear, currMonth - 1, 1)
    const currTotals = sumMonth(currYear, currMonth)
    const prevTotals = sumMonth(prevDate.getFullYear(), prevDate.getMonth())
    const outflowDelta = currTotals.outflows - prevTotals.outflows
    const outflowDeltaPct =
      prevTotals.outflows > 0 ? (outflowDelta / prevTotals.outflows) * 100 : null

    const comparison: MonthComparison = {
      currLabel: APP_CONFIG.monthsEs[currMonth],
      prevLabel: APP_CONFIG.monthsEs[prevDate.getMonth()],
      currIncome: currTotals.income,
      prevIncome: prevTotals.income,
      currOutflows: currTotals.outflows,
      prevOutflows: prevTotals.outflows,
      currNet: currTotals.net,
      prevNet: prevTotals.net,
      outflowDelta,
      outflowDeltaPct,
      netDelta: currTotals.net - prevTotals.net,
    }

    // Flujo real proyectado para los próximos 12 meses
    const next12Flow: MonthFlowPoint[] = Array.from({ length: 12 }).map((_, idx) => {
      const d = new Date(currYear, currMonth + idx, 1)
      const totals = sumMonth(d.getFullYear(), d.getMonth())
      return {
        label: APP_CONFIG.monthsShortEs[d.getMonth()],
        income: totals.income,
        outflows: totals.outflows,
        net: totals.net,
        total: totals.outflows,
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
      .map((m) => ({ entry: m.toJSON(), monthly: monthlyEq(m) }))
      .filter((item) => item.monthly > 0)
      .sort((a, b) => b.monthly - a.monthly)
      .slice(0, 5)

    const topIncomes = incomeModels
      .map((m) => ({ entry: m.toJSON(), monthly: monthlyEq(m) }))
      .filter((item) => item.monthly > 0)
      .sort((a, b) => b.monthly - a.monthly)
      .slice(0, 5)

    const duplicates = this.detectDuplicates(outflowModels.map((m) => m.toJSON()))
    const hasIncome = incomeModels.length > 0 || next12Flow.some((m) => m.income > 0)
    const maxMonthTotal = Math.max(...next6Months.flatMap((m) => [m.income, m.outflows]), 1)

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
      currMonthCategorySpend: currTotals.byCategory,
      incomeCategories,
      next6Months,
      next12MonthsCumulative,
      projected12MonthNet: running,
      maxMonthTotal,
      topEntries,
      topIncomes,
      comparison,
      duplicates,
      convertedFromCount,
    }
  }

  private detectDuplicates(entries: SubscriptionEntry[]): DuplicateGroup[] {
    const groups = new Map<string, SubscriptionEntry[]>()
    for (const entry of entries) {
      const normalizedTitle = entry.title
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/\(copia\)/g, '')
        .replace(/[^a-z0-9]/g, '')
        .trim()
      const key =
        entry.iconType === 'brand' && entry.kind === 'subscription'
          ? `brand:${entry.iconKey}`
          : `title:${entry.kind}:${normalizedTitle}`
      if (!normalizedTitle && entry.iconType !== 'brand') continue
      const list = groups.get(key) ?? []
      list.push(entry)
      groups.set(key, list)
    }

    const result: DuplicateGroup[] = []
    for (const [key, list] of groups.entries()) {
      if (list.length >= 2) {
        result.push({
          key,
          label: list[0].title,
          entries: list,
        })
      }
    }
    return result
  }
}

export const statsService = new StatsService()
