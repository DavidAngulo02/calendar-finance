import type {
  LifestyleBudget,
  LifestyleProfile,
  OccurrenceItem,
  SavingsGoal,
  SubscriptionEntry,
} from '../../types'
import { APP_CONFIG } from '../config/app.config'
import { SubscriptionModel } from '../domain/SubscriptionModel'

export interface MonthSavingsGoalStatus {
  status: 'disabled' | 'not_started' | 'partial' | 'active'
  effectiveGoal: number
  ratio: number
  includedCount: number
  totalCount: number
  startDateLabel: string
}

export interface ProfilePreset {
  id: Exclude<LifestyleProfile, 'custom'>
  label: string
  description: string
  ratios: {
    groceries: number
    transport: number
    social: number
    treats: number
  }
}

export const LIFESTYLE_PRESETS: readonly ProfilePreset[] = [
  {
    id: 'balanced',
    label: 'Equilibrado',
    description: 'Vida cómoda + ~30% de ahorro sobre lo libre',
    ratios: { groceries: 0.32, transport: 0.14, social: 0.16, treats: 0.08 },
  },
  {
    id: 'comfort',
    label: 'Más holgado',
    description: 'Más margen para salidas y gustos + ~16% ahorro',
    ratios: { groceries: 0.35, transport: 0.16, social: 0.22, treats: 0.11 },
  },
  {
    id: 'saver',
    label: 'Acelerar ahorro',
    description: 'Sin sacrificios fuertes + ~42% ahorro',
    ratios: { groceries: 0.28, transport: 0.12, social: 0.12, treats: 0.06 },
  },
] as const

export interface SavingsPlanResult {
  monthlyIncome: number
  fixedOutflows: number
  freeAfterFixed: number
  budget: LifestyleBudget
  lifestyleTotal: number
  safeMonthlySavings: number
  safeBiweeklySavings: number
  safeWeeklySavings: number
  projectedAnnualSavings: number
  savingsRateOfIncomePct: number
  funWeeklyAllowance: number // Salidas + antojos por semana
  status: 'healthy' | 'tight' | 'over' | 'no_income'
  tip: string
  overlappingCategories: string[]
}

const OVERLAP_KEYWORDS = [
  { key: 'despensa', label: 'Despensa/Súper', words: ['super', 'despensa', 'mercado', 'mandado', 'abarrote'] },
  { key: 'transporte', label: 'Transporte', words: ['transporte', 'gasolina', 'uber', 'didi', 'camion', 'metro', 'pasaje'] },
  { key: 'salidas', label: 'Salidas', words: ['salida', 'restaurante', 'cafe', 'cine', 'antro', 'bar', 'comida'] },
]

function round50(value: number): number {
  if (value <= 0) return 0
  return Math.round(value / 50) * 50
}

/**
 * Servicio POO para calcular un ahorro realista que protege el estilo de vida
 * (despensa, transporte, salidas sociales y antojos) usando 100% cálculos locales en RAM.
 */
export class SavingsPlannerService {
  public suggestBudget(
    freeAfterFixed: number,
    profile: Exclude<LifestyleProfile, 'custom'> = 'balanced'
  ): LifestyleBudget {
    const preset = LIFESTYLE_PRESETS.find((p) => p.id === profile) ?? LIFESTYLE_PRESETS[0]
    const base = Math.max(0, freeAfterFixed)
    return {
      profile,
      groceries: round50(base * preset.ratios.groceries),
      transport: round50(base * preset.ratios.transport),
      social: round50(base * preset.ratios.social),
      treats: round50(base * preset.ratios.treats),
    }
  }

  public detectOverlaps(entries: SubscriptionEntry[]): string[] {
    const activeOutflows = entries.filter((e) => e.active && e.kind !== 'income')
    const found = new Set<string>()
    for (const entry of activeOutflows) {
      const hay = `${entry.title} ${entry.category}`
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
      for (const group of OVERLAP_KEYWORDS) {
        if (group.words.some((w) => hay.includes(w))) {
          found.add(group.label)
        }
      }
    }
    return Array.from(found)
  }

  public compute(
    entries: SubscriptionEntry[],
    monthlyIncome: number,
    fixedOutflows: number,
    savedBudget?: LifestyleBudget
  ): SavingsPlanResult {
    const freeAfterFixed = Math.max(0, monthlyIncome - fixedOutflows)
    const budget = savedBudget ?? this.suggestBudget(freeAfterFixed, 'balanced')
    const lifestyleTotal =
      Math.max(0, budget.groceries) +
      Math.max(0, budget.transport) +
      Math.max(0, budget.social) +
      Math.max(0, budget.treats)

    const safeMonthlySavings = monthlyIncome - fixedOutflows - lifestyleTotal
    const safeBiweeklySavings = safeMonthlySavings / 2
    const safeWeeklySavings = safeMonthlySavings / 4.33
    const projectedAnnualSavings = safeMonthlySavings * 12
    const savingsRateOfIncomePct =
      monthlyIncome > 0 ? (safeMonthlySavings / monthlyIncome) * 100 : 0
    const funWeeklyAllowance = (Math.max(0, budget.social) + Math.max(0, budget.treats)) / 4.33

    const overlappingCategories = this.detectOverlaps(
      entries.map((e) => new SubscriptionModel(e).toJSON())
    )

    let status: SavingsPlanResult['status'] = 'healthy'
    let tip = 'Tu plan cubre tus fijos, tu día a día y tus gustos sin apretarte.'

    if (monthlyIncome <= 0) {
      status = 'no_income'
      tip = 'Agrega al menos un ingreso mensual o quincenal para calcular tu ahorro seguro.'
    } else if (safeMonthlySavings < 0) {
      status = 'over'
      tip = 'Tus fijos + estilo de vida superan tus ingresos. Ajusta salidas o antojos, o elige un perfil más ligero.'
    } else if (savingsRateOfIncomePct < 10) {
      status = 'tight'
      tip = 'Tienes margen justo (<10%). Reducir un poco salidas o antojos te dará un colchón más tranquilo.'
    } else if (savingsRateOfIncomePct >= 25) {
      status = 'healthy'
      tip = 'Excelente equilibrio: ahorras muy bien sin sacrificar despensa, transporte ni gustos.'
    } else {
      status = 'healthy'
      tip = 'Buen ritmo sostenible: puedes mantenerlo mes a mes sin sentir que te limitas.'
    }

    return {
      monthlyIncome,
      fixedOutflows,
      freeAfterFixed,
      budget,
      lifestyleTotal,
      safeMonthlySavings,
      safeBiweeklySavings,
      safeWeeklySavings,
      projectedAnnualSavings,
      savingsRateOfIncomePct,
      funWeeklyAllowance,
      status,
      tip,
      overlappingCategories,
    }
  }

  /**
   * Calcula la meta efectiva de ahorro de un mes específico respetando la fecha de inicio
   * elegida por el usuario (savingsStartDate).
   * - Si el mes está completo antes del inicio → 'not_started' ($0).
   * - Si el inicio cae dentro del mes → prorratea según las quincenas/ingresos desde esa fecha.
   * - Si el inicio es anterior al mes (o no se definió) → 100% ('active').
   */
  public computeMonthSavingsGoal(
    monthlyGoal: number,
    savingsStartDate: string | undefined,
    year: number,
    monthIndex: number,
    monthOccurrences: OccurrenceItem[]
  ): MonthSavingsGoalStatus {
    if (!Number.isFinite(monthlyGoal) || monthlyGoal <= 0) {
      return {
        status: 'disabled',
        effectiveGoal: 0,
        ratio: 0,
        includedCount: 0,
        totalCount: 0,
        startDateLabel: '',
      }
    }

    if (!savingsStartDate || !/^\d{4}-\d{2}-\d{2}$/.test(savingsStartDate)) {
      return {
        status: 'active',
        effectiveGoal: monthlyGoal,
        ratio: 1,
        includedCount: 0,
        totalCount: 0,
        startDateLabel: '',
      }
    }

    const [sy, sm, sd] = savingsStartDate.split('-').map(Number)
    const startMonthIdx = (sm || 1) - 1
    const startLabel = `${sd} ${APP_CONFIG.monthsShortEs[startMonthIdx] ?? ''}`.trim()
    const monthKey = year * 12 + monthIndex
    const startKey = sy * 12 + startMonthIdx

    if (monthKey < startKey) {
      return {
        status: 'not_started',
        effectiveGoal: 0,
        ratio: 0,
        includedCount: 0,
        totalCount: 0,
        startDateLabel: startLabel,
      }
    }

    if (monthKey > startKey) {
      return {
        status: 'active',
        effectiveGoal: monthlyGoal,
        ratio: 1,
        includedCount: 0,
        totalCount: 0,
        startDateLabel: startLabel,
      }
    }

    // Mismo mes que la fecha de inicio: prorratear por ocurrencias de ingreso en ese mes
    const incomeOccs = monthOccurrences.filter((o) => o.entry.kind === 'income')
    if (incomeOccs.length > 0) {
      const includedCount = incomeOccs.filter((o) => o.dateStr >= savingsStartDate).length
      const totalCount = incomeOccs.length
      if (includedCount === 0) {
        return {
          status: 'not_started',
          effectiveGoal: 0,
          ratio: 0,
          includedCount: 0,
          totalCount,
          startDateLabel: startLabel,
        }
      }
      if (includedCount === totalCount) {
        return {
          status: 'active',
          effectiveGoal: monthlyGoal,
          ratio: 1,
          includedCount,
          totalCount,
          startDateLabel: startLabel,
        }
      }
      const ratio = includedCount / totalCount
      return {
        status: 'partial',
        effectiveGoal: Math.round(monthlyGoal * ratio * 100) / 100,
        ratio,
        includedCount,
        totalCount,
        startDateLabel: startLabel,
      }
    }

    // Fallback proporcional por días si no hay ingresos registrados en ese mes
    const daysInMonth = new Date(year, monthIndex + 1, 0).getDate()
    if (sd <= 1) {
      return {
        status: 'active',
        effectiveGoal: monthlyGoal,
        ratio: 1,
        includedCount: 0,
        totalCount: 0,
        startDateLabel: startLabel,
      }
    }
    const remainingDays = Math.max(0, daysInMonth - sd + 1)
    const ratio = remainingDays / daysInMonth
    return {
      status: 'partial',
      effectiveGoal: Math.round(monthlyGoal * ratio * 100) / 100,
      ratio,
      includedCount: 0,
      totalCount: 0,
      startDateLabel: startLabel,
    }
  }

  public computeGoalProgress(
    goal: SavingsGoal,
    referenceDate = new Date()
  ): {
    pct: number
    remaining: number
    reached: boolean
    monthsLeft: number | null
    suggestedMonthly: number | null
  } {
    const target = Math.max(0, goal.targetAmount)
    const current = Math.max(0, goal.currentAmount)
    const remaining = Math.max(0, target - current)
    const pct = target > 0 ? Math.min(100, Math.round((current / target) * 100)) : 0
    const reached = target > 0 && current >= target

    let monthsLeft: number | null = null
    let suggestedMonthly: number | null = null
    if (!reached && goal.deadline && /^\d{4}-\d{2}-\d{2}$/.test(goal.deadline)) {
      const [dy, dm] = goal.deadline.split('-').map(Number)
      const diff = (dy - referenceDate.getFullYear()) * 12 + ((dm - 1) - referenceDate.getMonth())
      monthsLeft = Math.max(1, diff)
      suggestedMonthly = Math.round((remaining / monthsLeft) * 100) / 100
    }

    return { pct, remaining, reached, monthsLeft, suggestedMonthly }
  }

  public computeCategoryBudgets(
    spendByCategory: Record<string, number>,
    categoryBudgets: Record<string, number> | undefined
  ): Array<{
    category: string
    spent: number
    limit: number
    pct: number
    status: 'ok' | 'warning' | 'over'
  }> {
    if (!categoryBudgets) return []
    const rows = Object.entries(categoryBudgets)
      .filter(([, limit]) => typeof limit === 'number' && Number.isFinite(limit) && limit > 0)
      .map(([category, limit]) => {
        const spent = Math.max(0, spendByCategory[category] ?? 0)
        const pct = Math.round((spent / limit) * 100)
        const status: 'ok' | 'warning' | 'over' =
          spent > limit ? 'over' : pct >= 80 ? 'warning' : 'ok'
        return { category, spent, limit, pct, status }
      })
      .sort((a, b) => b.pct - a.pct || b.spent - a.spent)
    return rows
  }
}

export const savingsPlannerService = new SavingsPlannerService()
