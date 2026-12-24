import type { LifestyleBudget, LifestyleProfile, SubscriptionEntry } from '../../types'
import { SubscriptionModel } from '../domain/SubscriptionModel'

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
}

export const savingsPlannerService = new SavingsPlannerService()
