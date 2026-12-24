import type { SubscriptionEntry } from '../../types'
import { RecurrenceEngine, recurrenceEngine } from '../domain/RecurrenceEngine'

/**
 * Exportador POO de archivos .ics con alarmas VALARM nativas (Apple Calendar / Google Calendar).
 * Generación 100% client-side (Zero-Knowledge).
 */
export class IcsExportService {
  constructor(private readonly calendar: RecurrenceEngine = recurrenceEngine) {}

  public download(entries: SubscriptionEntry[], monthsAhead = 12): void {
    const now = new Date()
    const stamp = `${now.toISOString().replace(/[-:]/g, '').split('.')[0]}Z`
    const lines: string[] = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Calendar Finance E2EE//Calendario de Suscripciones//ES',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH',
      'X-WR-CALNAME:Calendar Finance — Pagos y Suscripciones',
    ]

    for (let i = 0; i < monthsAhead; i++) {
      const d = new Date(now.getFullYear(), now.getMonth() + i, 1)
      const occs = this.calendar.getMonthOccurrences(entries, d.getFullYear(), d.getMonth())

      for (const occ of occs) {
        const nextDay = new Date(occ.date)
        nextDay.setDate(nextDay.getDate() + 1)
        const prefix = occ.entry.iconType === 'emoji' ? `${occ.entry.iconKey} ` : ''
        const summary = `${prefix}${occ.entry.title} — ${this.calendar.formatMoney(
          occ.entry.amount,
          occ.entry.currency
        )}`
        const desc = [
          `Categoría: ${occ.entry.category}`,
          `Tipo: ${
            occ.entry.kind === 'subscription'
              ? 'Suscripción'
              : occ.entry.kind === 'income'
                ? 'Ingreso'
                : 'Gasto'
          }`,
          occ.entry.paymentMethod ? `Método: ${occ.entry.paymentMethod}` : '',
          occ.entry.notes ? `Notas: ${occ.entry.notes}` : '',
          'Exportado localmente desde Calendar Finance (Zero-Knowledge E2EE).',
        ]
          .filter(Boolean)
          .join('\n')

        lines.push(
          'BEGIN:VEVENT',
          `UID:${occ.entry.id}-${occ.dateStr}@calendar-finance.local`,
          `DTSTAMP:${stamp}`,
          `DTSTART;VALUE=DATE:${this.formatIcsDate(occ.date)}`,
          `DTEND;VALUE=DATE:${this.formatIcsDate(nextDay)}`,
          `SUMMARY:${this.escape(summary)}`,
          `DESCRIPTION:${this.escape(desc)}`,
          'STATUS:CONFIRMED',
          'TRANSP:TRANSPARENT'
        )

        if (occ.entry.reminderDaysBefore >= 0) {
          const triggerDays = Math.max(0, occ.entry.reminderDaysBefore)
          lines.push(
            'BEGIN:VALARM',
            'ACTION:DISPLAY',
            `DESCRIPTION:${this.escape(
              occ.entry.kind === 'income'
                ? `Recordatorio de ingreso: ${summary}`
                : `Recordatorio de pago: ${summary}`
            )}`,
            triggerDays === 0 ? 'TRIGGER:-PT0M' : `TRIGGER:-P${triggerDays}DT9H0M0S`,
            'END:VALARM'
          )
        }
        lines.push('END:VEVENT')
      }
    }

    lines.push('END:VCALENDAR')

    const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `calendar-finance-recordatorios-${this.calendar.toDateStr(now)}.ics`
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
  }

  private escape(str: string): string {
    return str.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n')
  }

  private formatIcsDate(d: Date): string {
    return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(
      d.getDate()
    ).padStart(2, '0')}`
  }
}

export const icsExportService = new IcsExportService()
