import type { LifestyleBudget } from '../../types'

export type MoneyStrategyId = 'balanced' | 'saver' | 'lifestyle' | 'enjoy'

export interface AllocationSlice {
  label: string
  amount: number
  pct: number
  color: string
}

export interface MoneyStrategy {
  id: MoneyStrategyId
  title: string
  badge?: string
  description: string
  savingsAmount: number
  slices: AllocationSlice[]
}

export interface MoneyAdviceResult {
  totalBalance: number
  reservedTotal: number
  remaining: number
  isShort: boolean
  shortBy: number
  strategies: MoneyStrategy[]
  tip: string
}

function round2(n: number): number {
  return Math.round(n * 100) / 100
}

export class MoneyAdvisorService {
  compute(
    totalBalance: number,
    reservedTotal: number,
    lifestyleBudget?: LifestyleBudget,
    monthlySavingsGoal = 0
  ): MoneyAdviceResult {
    const safeBalance = Math.max(0, Number.isFinite(totalBalance) ? totalBalance : 0)
    const safeReserved = Math.max(0, Number.isFinite(reservedTotal) ? reservedTotal : 0)
    const remaining = round2(safeBalance - safeReserved)
    const isShort = remaining < 0
    const shortBy = isShort ? round2(Math.abs(remaining)) : 0

    if (safeBalance <= 0) {
      return {
        totalBalance: safeBalance,
        reservedTotal: safeReserved,
        remaining,
        isShort: false,
        shortBy: 0,
        strategies: [],
        tip: 'Escribe cuánto dinero tienes hoy para ver cuánto te queda libre después de tus pagos pendientes.',
      }
    }

    if (isShort) {
      return {
        totalBalance: safeBalance,
        reservedTotal: safeReserved,
        remaining,
        isShort: true,
        shortBy,
        strategies: [],
        tip: `Te faltan ${shortBy.toFixed(2)} para cubrir los pagos seleccionados. Desmarca los que no urjan hoy para priorizar vencidos o próximos.`,
      }
    }

    if (remaining === 0) {
      return {
        totalBalance: safeBalance,
        reservedTotal: safeReserved,
        remaining: 0,
        isShort: false,
        shortBy: 0,
        strategies: [],
        tip: 'Tu saldo actual cubre exactamente los pagos seleccionados. No te quedaría margen extra para gastos variables.',
      }
    }

    const lifestyleTotal = lifestyleBudget
      ? Math.max(0, lifestyleBudget.groceries) +
        Math.max(0, lifestyleBudget.transport) +
        Math.max(0, lifestyleBudget.social) +
        Math.max(0, lifestyleBudget.treats)
      : 0

    const balSave = round2(remaining * 0.3)
    const balDaily = round2(remaining * 0.5)
    const balFun = round2(remaining - balSave - balDaily)

    const savSave = round2(remaining * 0.5)
    const savDaily = round2(remaining * 0.3)
    const savEmerg = round2(remaining - savSave - savDaily)

    const enjSave = round2(remaining * 0.2)
    const enjDaily = round2(remaining * 0.55)
    const enjFun = round2(remaining - enjSave - enjDaily)

    const strategies: MoneyStrategy[] = [
      {
        id: 'balanced',
        title: 'Equilibrada',
        badge: 'Recomendada',
        description: 'Buen balance entre ahorrar hoy y tener dinero libre para el día a día.',
        savingsAmount: balSave,
        slices: [
          { label: 'Ahorro', amount: balSave, pct: 30, color: '#10B981' },
          { label: 'Gastos diarios', amount: balDaily, pct: 50, color: '#0EA5E9' },
          { label: 'Gustos / salidas', amount: balFun, pct: 20, color: '#F59E0B' },
        ],
      },
      {
        id: 'saver',
        title: 'Ahorro fuerte',
        badge: 'Más reserva',
        description: 'Prioriza tu fondo de emergencia o una meta grande y gasta solo lo necesario.',
        savingsAmount: savSave,
        slices: [
          { label: 'Ahorro', amount: savSave, pct: 50, color: '#10B981' },
          { label: 'Gastos diarios', amount: savDaily, pct: 30, color: '#0EA5E9' },
          { label: 'Emergencias', amount: savEmerg, pct: 20, color: '#8B5CF6' },
        ],
      },
      {
        id: 'enjoy',
        title: 'Disfrute controlado',
        badge: 'Más flexible',
        description: 'Ideal si ya avanzaste tu ahorro del mes y quieres margen para salir sin culpa.',
        savingsAmount: enjSave,
        slices: [
          { label: 'Ahorro', amount: enjSave, pct: 20, color: '#10B981' },
          { label: 'Gastos diarios', amount: enjDaily, pct: 55, color: '#0EA5E9' },
          { label: 'Antojos / salidas', amount: enjFun, pct: 25, color: '#EC4899' },
        ],
      },
    ]

    // Si el usuario tiene plan de estilo de vida, agregamos la opción personalizada real
    if (lifestyleTotal > 0 && lifestyleBudget) {
      const essentials = Math.max(0, lifestyleBudget.groceries) + Math.max(0, lifestyleBudget.transport)
      const fun = Math.max(0, lifestyleBudget.social) + Math.max(0, lifestyleBudget.treats)
      const coversLifestyle = remaining >= lifestyleTotal
      const targetEss = coversLifestyle ? round2(essentials) : round2(remaining * (essentials / lifestyleTotal))
      const targetFun = coversLifestyle ? round2(fun) : round2(remaining - targetEss)
      const targetSave = coversLifestyle ? Math.max(0, round2(remaining - targetEss - targetFun)) : 0

      let savePct = 0
      let essPct = 0
      let funPct = 0
      if (coversLifestyle && targetSave > 0) {
        savePct = Math.round((targetSave / remaining) * 100)
        essPct = Math.round((targetEss / remaining) * 100)
        funPct = 100 - savePct - essPct
        if (funPct < 0) {
          essPct = Math.max(0, essPct + funPct)
          funPct = 0
        }
      } else {
        essPct = Math.round((targetEss / remaining) * 100)
        funPct = Math.max(0, 100 - essPct)
      }

      strategies.unshift({
        id: 'lifestyle',
        title: 'Según tu estilo de vida',
        badge: 'Personalizada',
        description: coversLifestyle
          ? 'Cubre todo tu plan de despensa, transporte, salidas y antojos; el resto se va directo a ahorro.'
          : 'Tu sobrante no cubre todo tu plan mensual; reparte proporcionalmente entre básicos y gustos.',
        savingsAmount: targetSave,
        slices: [
          ...(targetSave > 0
            ? [{ label: 'Ahorro libre', amount: targetSave, pct: savePct, color: '#10B981' }]
            : []),
          { label: 'Despensa + Transp.', amount: targetEss, pct: essPct, color: '#0EA5E9' },
          { label: 'Salidas + Antojos', amount: targetFun, pct: funPct, color: '#F59E0B' },
        ],
      })
    }

    let tip = 'Puedes marcar como pagados los movimientos que liquides hoy para que tu calendario y tu saldo queden sincronizados.'
    if (monthlySavingsGoal > 0) {
      if (remaining >= monthlySavingsGoal) {
        tip = 'Tu sobrante sí alcanza para cubrir tu meta de ahorro mensual y aún te deja dinero libre para gastos.'
      } else {
        tip = 'Tu sobrante queda debajo de tu meta mensual; aparta un porcentaje hoy (ej. 20–30%) y completa el resto con tu próximo ingreso.'
      }
    }

    return {
      totalBalance: safeBalance,
      reservedTotal: safeReserved,
      remaining,
      isShort: false,
      shortBy: 0,
      strategies,
      tip,
    }
  }
}

export const moneyAdvisorService = new MoneyAdvisorService()
