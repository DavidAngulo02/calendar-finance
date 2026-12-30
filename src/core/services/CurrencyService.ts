import type { CurrencyCode } from '../../types'
import { APP_CONFIG } from '../config/app.config'

/**
 * Tasas de referencia aproximadas (unidades por 1 USD) para operación 100% offline.
 * El usuario puede editarlas manualmente o actualizarlas desde open.er-api.com (público, sin llaves).
 */
export const DEFAULT_FX_RATES: Readonly<Record<CurrencyCode, number>> = Object.freeze({
  USD: 1,
  MXN: 20.1,
  EUR: 0.92,
  COP: 4320,
  ARS: 1030,
  CLP: 970,
  PEN: 3.74,
  GBP: 0.79,
})

const CURRENCY_CODES = Object.keys(APP_CONFIG.currencies) as CurrencyCode[]

export class CurrencyService {
  public resolveRates(custom?: Partial<Record<CurrencyCode, number>>): Record<CurrencyCode, number> {
    const resolved = { ...DEFAULT_FX_RATES }
    if (!custom) return resolved
    for (const code of CURRENCY_CODES) {
      const val = custom[code]
      if (typeof val === 'number' && Number.isFinite(val) && val > 0) {
        resolved[code] = val
      }
    }
    resolved.USD = 1
    return resolved
  }

  /**
   * Convierte un monto entre cualquier par de monedas usando tasas expresadas en unidades por 1 USD.
   */
  public convert(
    amount: number,
    from: CurrencyCode,
    to: CurrencyCode,
    customRates?: Partial<Record<CurrencyCode, number>>
  ): number {
    if (!Number.isFinite(amount) || from === to) return amount
    const rates = this.resolveRates(customRates)
    const fromRate = rates[from]
    const toRate = rates[to]
    if (!fromRate || !toRate) return amount
    const inUsd = amount / fromRate
    return inUsd * toRate
  }

  /**
   * Consulta tasas públicas de cambio sin enviar ningún dato del usuario (sin API key ni cookies).
   */
  public async fetchPublicRates(): Promise<{
    rates: Record<CurrencyCode, number>
    updatedAt: string
  }> {
    const controller = new AbortController()
    const timer = globalThis.setTimeout(() => controller.abort(), 7000)
    try {
      const res = await fetch('https://open.er-api.com/v6/latest/USD', {
        signal: controller.signal,
        credentials: 'omit',
      })
      if (!res.ok) throw new Error('No se pudieron obtener los tipos de cambio.')
      const json = (await res.json()) as {
        result?: string
        rates?: Record<string, number>
      }
      if (!json.rates || typeof json.rates !== 'object') {
        throw new Error('Respuesta de tasas inválida.')
      }
      const next = { ...DEFAULT_FX_RATES }
      for (const code of CURRENCY_CODES) {
        const val = Number(json.rates[code])
        if (Number.isFinite(val) && val > 0) {
          next[code] = Math.round(val * 10000) / 10000
        }
      }
      next.USD = 1
      const updatedAt = new Date().toISOString()
      try {
        localStorage.setItem(
          APP_CONFIG.storageKeys.fxRatesCache,
          JSON.stringify({ rates: next, updatedAt })
        )
      } catch {
        // Ignorar si almacenamiento no está disponible
      }
      return { rates: next, updatedAt }
    } finally {
      globalThis.clearTimeout(timer)
    }
  }

  public getCachedRates(): { rates: Record<CurrencyCode, number>; updatedAt: string } | null {
    try {
      const raw = localStorage.getItem(APP_CONFIG.storageKeys.fxRatesCache)
      if (!raw) return null
      const parsed = JSON.parse(raw) as {
        rates?: Partial<Record<CurrencyCode, number>>
        updatedAt?: string
      }
      if (!parsed.rates || !parsed.updatedAt) return null
      return {
        rates: this.resolveRates(parsed.rates),
        updatedAt: parsed.updatedAt,
      }
    } catch {
      return null
    }
  }
}

export const currencyService = new CurrencyService()
