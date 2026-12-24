// Re-exportación centralizada hacia los motores POO de src/core (single source of truth)
import { APP_CONFIG, recurrenceEngine } from '../core'

export const MONTHS_ES = [...APP_CONFIG.monthsEs]
export const MONTHS_SHORT_ES = [...APP_CONFIG.monthsShortEs]
export const WEEKDAYS_SHORT_ES_MON = [...APP_CONFIG.weekdaysMonEs]
export const WEEKDAYS_SHORT_ES_SUN = [...APP_CONFIG.weekdaysSunEs]
export const CYCLE_LABELS = APP_CONFIG.cycleLabels
export const CURRENCY_CONFIG = APP_CONFIG.currencies

export const formatMoney = recurrenceEngine.formatMoney.bind(recurrenceEngine)
export const toDateStr = recurrenceEngine.toDateStr.bind(recurrenceEngine)
export const parseDateStr = recurrenceEngine.parseDateStr.bind(recurrenceEngine)
export const getDaysInMonth = recurrenceEngine.getDaysInMonth.bind(recurrenceEngine)
export const isSameDay = recurrenceEngine.isSameDay.bind(recurrenceEngine)
export const getTodayMidnight = recurrenceEngine.getTodayMidnight.bind(recurrenceEngine)
export const getEntryOccurrencesInMonth = recurrenceEngine.getEntryOccurrencesInMonth.bind(recurrenceEngine)
export const getMonthOccurrences = recurrenceEngine.getMonthOccurrences.bind(recurrenceEngine)
export const getNextOccurrence = recurrenceEngine.getNextOccurrence.bind(recurrenceEngine)
export const getOccurrenceAmount = recurrenceEngine.getOccurrenceAmount.bind(recurrenceEngine)
export const formatRelativeDateEs = recurrenceEngine.formatRelativeDate.bind(recurrenceEngine)
export const buildCalendarGrid = recurrenceEngine.buildCalendarGrid.bind(recurrenceEngine)
