import type { CurrencyCode, SubscriptionEntry, VaultSettings } from '../../types'
import { APP_CONFIG } from '../config/app.config'
import { recurrenceEngine } from '../domain/RecurrenceEngine'
import { currencyService } from './CurrencyService'

export interface WidgetSnapshot {
  app: string
  updatedAt: string
  currency: CurrencyCode
  monthLabel: string
  monthIncome: number
  monthTotal: number
  monthRemaining: number
  nextDueTitle: string
  nextDueDate: string
  nextDueAmount: number
  savingsGoalsCount: number
  quickAddUrl: string
}

/**
 * Construye un resumen compacto en JSON para widgets externos (Scriptable iOS, KWGT Android)
 * o futuro puente nativo Capacitor (WidgetKit / Android Glance).
 */
export class WidgetSnapshotService {
  public build(
    entries: SubscriptionEntry[],
    settings: Partial<VaultSettings>,
    referenceDate = new Date()
  ): WidgetSnapshot {
    const currency = settings.currency ?? 'MXN'
    const rates = settings.exchangeRates
    const occs = recurrenceEngine.getMonthOccurrences(
      entries,
      referenceDate.getFullYear(),
      referenceDate.getMonth()
    )

    let monthIncome = 0
    let monthTotal = 0
    let monthRemaining = 0

    for (const occ of occs) {
      const converted = currencyService.convert(
        recurrenceEngine.getOccurrenceAmount(occ),
        occ.entry.currency,
        currency,
        rates
      )
      if (occ.entry.kind === 'income') {
        monthIncome += converted
      } else {
        monthTotal += converted
        if (!occ.isPaid) monthRemaining += converted
      }
    }

    const todayStr = recurrenceEngine.toDateStr(referenceDate)
    const nextPending = occs
      .filter((o) => o.entry.kind !== 'income' && !o.isPaid && o.dateStr >= todayStr)
      .sort((a, b) => a.dateStr.localeCompare(b.dateStr))[0]

    const origin =
      typeof window !== 'undefined' ? window.location.origin : 'https://calendar-finance-liart.vercel.app'

    return {
      app: APP_CONFIG.appName,
      updatedAt: new Date().toISOString(),
      currency,
      monthLabel: APP_CONFIG.monthsEs[referenceDate.getMonth()] ?? '',
      monthIncome: Math.round(monthIncome * 100) / 100,
      monthTotal: Math.round(monthTotal * 100) / 100,
      monthRemaining: Math.round(monthRemaining * 100) / 100,
      nextDueTitle: nextPending ? nextPending.entry.title : 'Sin pendientes',
      nextDueDate: nextPending ? nextPending.dateStr : '',
      nextDueAmount: nextPending
        ? Math.round(
            currencyService.convert(
              recurrenceEngine.getOccurrenceAmount(nextPending),
              nextPending.entry.currency,
              currency,
              rates
            ) * 100
          ) / 100
        : 0,
      savingsGoalsCount: settings.savingsGoals?.length ?? 0,
      quickAddUrl: `${origin}/?action=quick-add`,
    }
  }
}

export const widgetSnapshotService = new WidgetSnapshotService()
