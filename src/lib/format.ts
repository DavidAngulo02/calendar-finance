import type { LifestyleBudget } from '../types'

/**
 * Formatea una fecha local como YYYY-MM-DD sin desfase UTC.
 */
export function toLocalDateStr(date: Date = new Date()): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

/**
 * Parsea de forma segura un input numérico decimal (acepta coma o punto y separadores de miles).
 * Devuelve null si está vacío o no es un número finito válido (>= 0).
 */
export function parseDecimalInput(raw: string): number | null {
  let cleaned = raw.replace(/[^0-9.,]/g, '').trim()
  if (!cleaned) return null
  const lastComma = cleaned.lastIndexOf(',')
  const lastDot = cleaned.lastIndexOf('.')
  if (lastComma !== -1 && lastDot !== -1) {
    if (lastDot > lastComma) {
      cleaned = cleaned.replace(/,/g, '')
    } else {
      cleaned = cleaned.replace(/\./g, '').replace(/,/g, '.')
    }
  } else if (lastComma !== -1) {
    cleaned = cleaned.replace(/,/g, '.')
  }
  const num = Number.parseFloat(cleaned)
  if (!Number.isFinite(num) || num < 0) return null
  return Math.round(num * 100) / 100
}

/**
 * Suma mensual total del presupuesto de estilo de vida (despensa, transporte, salidas, antojos).
 */
export function sumLifestyleBudget(budget?: LifestyleBudget | null): number {
  if (!budget) return 0
  return (
    Math.max(0, budget.groceries || 0) +
    Math.max(0, budget.transport || 0) +
    Math.max(0, budget.social || 0) +
    Math.max(0, budget.treats || 0)
  )
}
