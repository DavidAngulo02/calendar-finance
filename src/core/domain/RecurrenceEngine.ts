import type { CurrencyCode, OccurrenceItem, SubscriptionEntry } from '../../types'
import { APP_CONFIG } from '../config/app.config.ts'

export interface CalendarCell {
  date: Date
  dateStr: string
  day: number
  isCurrentMonth: boolean
  isToday: boolean
}

/**
 * Motor POO de calendario, recurrencias y formateo monetario/temporal en español.
 */
export class RecurrenceEngine {
  public formatMoney(amount: number, currency: CurrencyCode = 'MXN'): string {
    const cfg = APP_CONFIG.currencies[currency] ?? APP_CONFIG.currencies.MXN
    const hasDecimals = currency !== 'CLP' && currency !== 'COP'
    return new Intl.NumberFormat(cfg.locale, {
      style: 'currency',
      currency,
      minimumFractionDigits: hasDecimals ? 2 : 0,
      maximumFractionDigits: hasDecimals ? 2 : 0,
    }).format(amount)
  }

  public toDateStr(d: Date): string {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
      d.getDate()
    ).padStart(2, '0')}`
  }

  public parseDateStr(str: string): Date {
    const [y, m, d] = str.split('-').map(Number)
    return new Date(y, (m || 1) - 1, d || 1)
  }

  public getDaysInMonth(year: number, monthIndex: number): number {
    return new Date(year, monthIndex + 1, 0).getDate()
  }

  public isSameDay(a: Date, b: Date): boolean {
    return (
      a.getFullYear() === b.getFullYear() &&
      a.getMonth() === b.getMonth() &&
      a.getDate() === b.getDate()
    )
  }

  public getTodayMidnight(): Date {
    const now = new Date()
    return new Date(now.getFullYear(), now.getMonth(), now.getDate())
  }

  private calendarDayDiff(from: Date, to: Date): number {
    const fromUtc = Date.UTC(from.getFullYear(), from.getMonth(), from.getDate())
    const toUtc = Date.UTC(to.getFullYear(), to.getMonth(), to.getDate())
    return Math.round((toUtc - fromUtc) / 86_400_000)
  }

  public getEntryOccurrencesInMonth(
    entry: SubscriptionEntry,
    year: number,
    monthIndex: number
  ): OccurrenceItem[] {
    if (!entry.active) return []

    const anchor = this.parseDateStr(entry.startDate)
    const anchorMidnight = new Date(anchor.getFullYear(), anchor.getMonth(), anchor.getDate())
    const daysInMonth = this.getDaysInMonth(year, monthIndex)
    const monthStart = new Date(year, monthIndex, 1)
    const monthEnd = new Date(year, monthIndex, daysInMonth)
    const today = this.getTodayMidnight()
    const matches: Date[] = []

    switch (entry.cycle) {
      case 'once':
        if (anchor.getFullYear() === year && anchor.getMonth() === monthIndex) {
          matches.push(anchorMidnight)
        }
        break
      case 'monthly': {
        const monthsDiff = (year - anchor.getFullYear()) * 12 + (monthIndex - anchor.getMonth())
        if (monthsDiff >= 0) {
          matches.push(new Date(year, monthIndex, Math.min(anchor.getDate(), daysInMonth)))
        }
        break
      }
      case 'quarterly': {
        const monthsDiff = (year - anchor.getFullYear()) * 12 + (monthIndex - anchor.getMonth())
        if (monthsDiff >= 0 && monthsDiff % 3 === 0) {
          matches.push(new Date(year, monthIndex, Math.min(anchor.getDate(), daysInMonth)))
        }
        break
      }
      case 'yearly':
        if (year >= anchor.getFullYear() && monthIndex === anchor.getMonth()) {
          matches.push(new Date(year, monthIndex, Math.min(anchor.getDate(), daysInMonth)))
        }
        break
      case 'biweekly': {
        const monthsDiff = (year - anchor.getFullYear()) * 12 + (monthIndex - anchor.getMonth())
        if (monthsDiff >= 0) {
          const anchorDay = anchor.getDate()
          const candidateDays =
            anchorDay === 1
              ? [1, 15]
              : anchorDay === 15
                ? [15, daysInMonth]
                : anchorDay <= 15
                  ? [Math.min(anchorDay, daysInMonth), Math.min(anchorDay + 15, daysInMonth)]
                  : [Math.max(1, anchorDay - 15), Math.min(anchorDay, daysInMonth)]
          const uniqueDays = Array.from(new Set(candidateDays)).sort((a, b) => a - b)
          for (const d of uniqueDays) {
            const candidate = new Date(year, monthIndex, d)
            if (candidate >= anchorMidnight) matches.push(candidate)
          }
        }
        break
      }
      case 'fortnightly':
        if (anchorMidnight <= monthEnd) {
          const cur = new Date(anchorMidnight)
          if (cur < monthStart) {
            const diffDays = this.calendarDayDiff(cur, monthStart)
            cur.setDate(cur.getDate() + Math.ceil(diffDays / 14) * 14)
          }
          while (cur <= monthEnd) {
            matches.push(new Date(cur))
            cur.setDate(cur.getDate() + 14)
          }
        }
        break
      case 'weekly':
        if (anchorMidnight <= monthEnd) {
          const cur = new Date(anchorMidnight)
          if (cur < monthStart) {
            const diffDays = this.calendarDayDiff(cur, monthStart)
            cur.setDate(cur.getDate() + Math.ceil(diffDays / 7) * 7)
          }
          while (cur <= monthEnd) {
            matches.push(new Date(cur))
            cur.setDate(cur.getDate() + 7)
          }
        }
        break
    }

    return matches.map((date) => {
      const dateStr = this.toDateStr(date)
      return {
        entry,
        dateStr,
        date,
        dayOfMonth: date.getDate(),
        isPaid: entry.paidDates?.includes(dateStr) ?? false,
        isPast: date < today,
        isToday: this.isSameDay(date, today),
      }
    })
  }

  public getOccurrenceAmount(occ: OccurrenceItem): number {
    const hist = occ.entry.paymentHistory?.[occ.dateStr]
    if (typeof hist === 'number' && Number.isFinite(hist) && hist > 0) {
      return hist
    }
    return occ.entry.amount
  }

  public getMonthOccurrences(
    entries: SubscriptionEntry[],
    year: number,
    monthIndex: number
  ): OccurrenceItem[] {
    const all: OccurrenceItem[] = []
    for (const entry of entries) {
      all.push(...this.getEntryOccurrencesInMonth(entry, year, monthIndex))
    }
    return all.sort(
      (a, b) => a.date.getTime() - b.date.getTime() || b.entry.amount - a.entry.amount
    )
  }

  public getNextOccurrence(
    entry: SubscriptionEntry,
    fromDate = this.getTodayMidnight()
  ): OccurrenceItem | null {
    if (!entry.active) return null
    const fromMidnight = new Date(fromDate.getFullYear(), fromDate.getMonth(), fromDate.getDate())
    for (let offset = 0; offset < 14; offset++) {
      const d = new Date(fromMidnight.getFullYear(), fromMidnight.getMonth() + offset, 1)
      const occs = this.getEntryOccurrencesInMonth(entry, d.getFullYear(), d.getMonth())
      const upcoming = occs.find((o) => o.date >= fromMidnight && !o.isPaid)
      if (upcoming) return upcoming
    }
    return null
  }

  public formatRelativeDate(date: Date, today = this.getTodayMidnight()): string {
    const diffDays = this.calendarDayDiff(today, date)
    const shortStr = `${APP_CONFIG.dayNamesShortEs[date.getDay()]}, ${date.getDate()} ${
      APP_CONFIG.monthsShortEs[date.getMonth()]
    }`

    if (diffDays === 0) return `Hoy · ${date.getDate()} ${APP_CONFIG.monthsShortEs[date.getMonth()]}`
    if (diffDays === 1) return `Mañana · ${date.getDate()} ${APP_CONFIG.monthsShortEs[date.getMonth()]}`
    if (diffDays === -1) return `Ayer · ${date.getDate()} ${APP_CONFIG.monthsShortEs[date.getMonth()]}`
    if (diffDays > 1 && diffDays <= 6) return `En ${diffDays} días · ${shortStr}`
    return shortStr
  }

  public buildCalendarGrid(year: number, monthIndex: number, weekStartsOn: 0 | 1 = 1): CalendarCell[] {
    const firstDay = new Date(year, monthIndex, 1)
    const daysInMonth = this.getDaysInMonth(year, monthIndex)
    const prevMonthDays = this.getDaysInMonth(year, monthIndex - 1)
    const today = this.getTodayMidnight()

    let leading = firstDay.getDay() - weekStartsOn
    if (leading < 0) leading += 7

    const totalCells = Math.ceil((leading + daysInMonth) / 7) * 7
    const cells: CalendarCell[] = []

    for (let i = 0; i < totalCells; i++) {
      const dayOffset = i - leading + 1
      let cellDate: Date
      let isCurrentMonth = true

      if (dayOffset <= 0) {
        cellDate = new Date(year, monthIndex - 1, prevMonthDays + dayOffset)
        isCurrentMonth = false
      } else if (dayOffset > daysInMonth) {
        cellDate = new Date(year, monthIndex + 1, dayOffset - daysInMonth)
        isCurrentMonth = false
      } else {
        cellDate = new Date(year, monthIndex, dayOffset)
      }

      cells.push({
        date: cellDate,
        dateStr: this.toDateStr(cellDate),
        day: cellDate.getDate(),
        isCurrentMonth,
        isToday: this.isSameDay(cellDate, today),
      })
    }

    return cells
  }
}

export const recurrenceEngine = new RecurrenceEngine()
