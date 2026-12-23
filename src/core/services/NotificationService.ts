import type { SubscriptionEntry } from '../../types'
import { APP_CONFIG } from '../config/app.config'
import { RecurrenceEngine, recurrenceEngine } from '../domain/RecurrenceEngine'

/**
 * Servicio POO para recordatorios locales Zero-Knowledge (Web Notifications + Service Worker).
 */
export class NotificationService {
  constructor(private readonly calendar: RecurrenceEngine = recurrenceEngine) {}

  public isSupported(): boolean {
    return typeof window !== 'undefined' && 'Notification' in window
  }

  public getPermission(): NotificationPermission | 'unsupported' {
    return this.isSupported() ? Notification.permission : 'unsupported'
  }

  public async requestPermission(): Promise<NotificationPermission> {
    if (!this.isSupported()) return 'denied'
    if (Notification.permission === 'granted') return 'granted'
    return Notification.requestPermission()
  }

  public async send(title: string, body: string): Promise<boolean> {
    if (!this.isSupported() || Notification.permission !== 'granted') return false
    try {
      if ('serviceWorker' in navigator) {
        const reg = await navigator.serviceWorker.ready
        await reg.showNotification(title, {
          body,
          icon: '/icon-192.png',
          badge: '/icon-192.png',
          tag: `calendar-finance-${Date.now()}`,
        })
        return true
      }
      new Notification(title, { body, icon: '/icon-192.png' })
      return true
    } catch {
      return false
    }
  }

  public async evaluateDueEntries(entries: SubscriptionEntry[]): Promise<number> {
    if (!this.isSupported() || Notification.permission !== 'granted') return 0
    const today = this.calendar.getTodayMidnight()
    const notified = this.loadNotifiedSet()
    let sent = 0

    for (const entry of entries) {
      if (!entry.active) continue
      const next = this.calendar.getNextOccurrence(entry, today)
      if (!next || next.isPaid) continue

      const diffDays = Math.round((next.date.getTime() - today.getTime()) / 86_400_000)
      if (diffDays < 0 || diffDays > entry.reminderDaysBefore) continue

      const key = `${entry.id}:${next.dateStr}`
      if (notified.has(key)) continue

      const when = diffDays === 0 ? 'hoy' : diffDays === 1 ? 'mañana' : `en ${diffDays} días`
      const prefix = entry.iconType === 'emoji' ? `${entry.iconKey} ` : ''
      const ok = await this.send(
        `Pago próximo ${when}: ${prefix}${entry.title}`,
        `${this.calendar.formatMoney(entry.amount, entry.currency)} · Fecha: ${next.dateStr}`
      )
      if (ok) {
        notified.add(key)
        sent++
      }
    }

    localStorage.setItem(
      APP_CONFIG.storageKeys.notifiedOccurrences,
      JSON.stringify(Array.from(notified).slice(-100))
    )
    return sent
  }

  private loadNotifiedSet(): Set<string> {
    try {
      const raw = localStorage.getItem(APP_CONFIG.storageKeys.notifiedOccurrences)
      return new Set<string>(raw ? (JSON.parse(raw) as string[]) : [])
    } catch {
      return new Set<string>()
    }
  }
}

export const notificationService = new NotificationService()
