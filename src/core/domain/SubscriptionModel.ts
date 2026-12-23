import type {
  BillingCycle,
  CurrencyCode,
  EntryKind,
  IconType,
  SubscriptionEntry,
} from '../../types'
import { APP_CONFIG } from '../config/app.config'

/**
 * Entidad de dominio POO para suscripciones y gastos recurrentes.
 * Centraliza reglas de negocio, validación, toggles y equivalente mensual.
 */
export class SubscriptionModel implements SubscriptionEntry {
  public readonly id: string
  public readonly title: string
  public readonly amount: number
  public readonly currency: CurrencyCode
  public readonly kind: EntryKind
  public readonly iconType: IconType
  public readonly iconKey: string
  public readonly color: string
  public readonly cycle: BillingCycle
  public readonly startDate: string
  public readonly reminderDaysBefore: number
  public readonly category: string
  public readonly notes: string
  public readonly paymentMethod?: string
  public readonly paidDates: string[]
  public readonly active: boolean
  public readonly createdAt: string
  public readonly updatedAt: string

  constructor(data: SubscriptionEntry) {
    if (!data.title?.trim()) throw new Error('El nombre del pago es obligatorio.')
    if (!Number.isFinite(data.amount) || data.amount <= 0) {
      throw new Error('El monto debe ser un número mayor a 0.')
    }

    this.id = data.id || crypto.randomUUID()
    this.title = data.title.trim()
    this.amount = Math.round(data.amount * 100) / 100
    this.currency = data.currency || APP_CONFIG.defaultSettings.currency
    this.kind = data.kind
    this.iconType = data.iconType
    this.iconKey = data.iconKey
    this.color = data.color
    this.cycle = data.cycle
    this.startDate = data.startDate
    this.reminderDaysBefore = Math.max(0, data.reminderDaysBefore ?? 0)
    this.category = data.category
    this.notes = data.notes?.trim() ?? ''
    this.paymentMethod = data.paymentMethod?.trim() || undefined
    this.paidDates = Array.isArray(data.paidDates) ? [...data.paidDates] : []
    this.active = Boolean(data.active)
    const now = new Date().toISOString()
    this.createdAt = data.createdAt || now
    this.updatedAt = data.updatedAt || now
  }

  public isPaidOn(dateStr: string): boolean {
    return this.paidDates.includes(dateStr)
  }

  public togglePaid(dateStr: string): SubscriptionModel {
    const nextPaid = this.isPaidOn(dateStr)
      ? this.paidDates.filter((d) => d !== dateStr)
      : [...this.paidDates, dateStr]
    return new SubscriptionModel({
      ...this.toJSON(),
      paidDates: nextPaid,
      updatedAt: new Date().toISOString(),
    })
  }

  public toggleActive(): SubscriptionModel {
    return new SubscriptionModel({
      ...this.toJSON(),
      active: !this.active,
      updatedAt: new Date().toISOString(),
    })
  }

  public monthlyEquivalent(): number {
    switch (this.cycle) {
      case 'weekly':
        return (this.amount * 52) / 12
      case 'monthly':
        return this.amount
      case 'quarterly':
        return this.amount / 3
      case 'yearly':
        return this.amount / 12
      case 'once':
        return 0
    }
  }

  public toJSON(): SubscriptionEntry {
    return {
      id: this.id,
      title: this.title,
      amount: this.amount,
      currency: this.currency,
      kind: this.kind,
      iconType: this.iconType,
      iconKey: this.iconKey,
      color: this.color,
      cycle: this.cycle,
      startDate: this.startDate,
      reminderDaysBefore: this.reminderDaysBefore,
      category: this.category,
      notes: this.notes,
      paymentMethod: this.paymentMethod,
      paidDates: [...this.paidDates],
      active: this.active,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
    }
  }
}
